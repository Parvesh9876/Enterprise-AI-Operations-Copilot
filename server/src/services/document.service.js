import crypto from 'node:crypto';
import { appPool } from '../config/db.js';
import { getEmbeddingConfig } from '../config/embeddings.js';
import { embedTexts, vectorToPgLiteral } from './embedding.service.js';

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 5 MB
const CHUNK_CHAR_SIZE = 1600; // ~400 tokens (approx 4 chars/token)
const CHUNK_CHAR_OVERLAP = 240; // ~60 tokens overlap
const EMBED_BATCH_SIZE = 16;

export function normalizeWhitespace(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Heading- and paragraph-aware chunker (explicitly measured in characters,
 * targeting ~400 tokens / 1600 chars with ~60 tokens / 240 chars overlap).
 */
export function chunkTextWithSections(rawText, pageNumber = null) {
  const normalized = normalizeWhitespace(rawText);
  if (!normalized) return [];

  const blocks = normalized.split(/\n{2,}/);
  const sections = [];
  let currentLabel = null;
  let currentText = '';

  const sectionHeadingRegex = /^(Section\s+\d+[^.\n]{0,80}|#{1,4}\s+.+|\d+\.\s+[A-Z][^\n]{2,80})$/;

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;

    const firstLine = trimmed.split('\n')[0].trim();
    const isHeading = sectionHeadingRegex.test(firstLine);

    if (isHeading && currentText) {
      sections.push({ sectionLabel: currentLabel, text: currentText.trim() });
      currentLabel = firstLine.replace(/^#+\s*/, '').slice(0, 120);
      currentText = trimmed;
    } else if (isHeading && !currentText) {
      currentLabel = firstLine.replace(/^#+\s*/, '').slice(0, 120);
      currentText = trimmed;
    } else {
      currentText = currentText ? `${currentText}\n\n${trimmed}` : trimmed;
    }
  }
  if (currentText) {
    sections.push({ sectionLabel: currentLabel, text: currentText.trim() });
  }

  const chunks = [];
  for (const section of sections) {
    if (section.text.length <= CHUNK_CHAR_SIZE) {
      chunks.push({
        chunkIndex: chunks.length,
        pageNumber,
        sectionLabel: section.sectionLabel,
        content: section.text
      });
    } else {
      let start = 0;
      while (start < section.text.length) {
        const end = Math.min(start + CHUNK_CHAR_SIZE, section.text.length);
        const slice = section.text.slice(start, end).trim();
        if (slice) {
          chunks.push({
            chunkIndex: chunks.length,
            pageNumber,
            sectionLabel: section.sectionLabel,
            content: slice
          });
        }
        if (end >= section.text.length) break;
        start = Math.max(0, end - CHUNK_CHAR_OVERLAP);
      }
    }
  }

  return chunks;
}

async function extractTextFromFile({ buffer, mimeType, originalName }) {
  if (mimeType === 'text/plain' || originalName.toLowerCase().endsWith('.txt')) {
    const text = buffer.toString('utf8');
    if (!normalizeWhitespace(text)) {
      const err = new Error('Uploaded text file is empty.');
      err.statusCode = 422;
      err.code = 'EMPTY_DOCUMENT';
      throw err;
    }
    return { text, pageNumber: null };
  }

  if (mimeType === 'application/pdf' || originalName.toLowerCase().endsWith('.pdf')) {
    let pdfParseModule;
    try {
      pdfParseModule = await import('pdf-parse');
    } catch {
      const err = new Error('PDF parser is unavailable on the server.');
      err.statusCode = 500;
      throw err;
    }
    const pdfParse = pdfParseModule.default || pdfParseModule;
    let parsed;
    try {
      if (typeof pdfParse === 'function') {
        parsed = await pdfParse(buffer);
      } else if (pdfParseModule.PDFParse) {
        const parser = new pdfParseModule.PDFParse({ data: buffer });
        parsed = await parser.getText();
      } else {
        throw new Error('Unsupported pdf-parse export shape.');
      }
    } catch (parseErr) {
      const err = new Error(`Failed to extract text from PDF: ${parseErr.message}`);
      err.statusCode = 422;
      err.code = 'PDF_EXTRACTION_FAILED';
      throw err;
    }
    const text = normalizeWhitespace(parsed?.text || '');
    if (text.length < 10) {
      const err = new Error(
        'PDF contains no extractable text (it may be scanned or image-only). Please upload a text-based PDF or paste the content as a .txt file.'
      );
      err.statusCode = 422;
      err.code = 'SCANNED_OR_EMPTY_PDF';
      throw err;
    }
    return { text, pageNumber: null };
  }

  const err = new Error('Unsupported file type. Only TXT and text-based PDF files are accepted.');
  err.statusCode = 422;
  err.code = 'UNSUPPORTED_FILE_TYPE';
  throw err;
}

export async function ingestDocument({ buffer, mimeType, originalName, title, uploadedBy = 'demo-user' }) {
  if (!buffer || buffer.length === 0) {
    const err = new Error('Uploaded file is empty.');
    err.statusCode = 422;
    err.code = 'EMPTY_FILE';
    throw err;
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    const err = new Error('File exceeds the 5 MB demo upload limit.');
    err.statusCode = 413;
    err.code = 'FILE_TOO_LARGE';
    throw err;
  }

  const contentHash = crypto.createHash('sha256').update(buffer).digest('hex');
  const existing = await appPool.query(
    `SELECT id, title, source_name, content_type, status, chunk_count, embedding_model, created_at
     FROM documents
     WHERE content_hash = $1
     LIMIT 1`,
    [contentHash]
  );

  if (existing.rows.length > 0 && existing.rows[0].status === 'READY') {
    return {
      duplicate: true,
      document: existing.rows[0]
    };
  }

  const normalizedMime =
    mimeType === 'application/pdf' || originalName.toLowerCase().endsWith('.pdf')
      ? 'application/pdf'
      : 'text/plain';

  const { text, pageNumber } = await extractTextFromFile({
    buffer,
    mimeType: normalizedMime,
    originalName
  });
  const chunks = chunkTextWithSections(text, pageNumber);
  if (chunks.length === 0) {
    const err = new Error('No usable text chunks could be created from this document.');
    err.statusCode = 422;
    err.code = 'EMPTY_CHUNKS';
    throw err;
  }

  const { model, dimension } = getEmbeddingConfig();
  const docId = existing.rows[0]?.id || crypto.randomUUID();
  const docTitle = (title || originalName || 'Untitled Document').trim().slice(0, 200);

  if (existing.rows.length > 0) {
    await appPool.query(
      `UPDATE documents SET status = 'PROCESSING', error_message = NULL, updated_at = NOW() WHERE id = $1`,
      [docId]
    );
    await appPool.query(`DELETE FROM document_chunks WHERE document_id = $1`, [docId]);
  } else {
    await appPool.query(
      `INSERT INTO documents (id, title, source_name, content_hash, content_type, status, embedding_model, embedding_dimension, chunk_count, uploaded_by)
       VALUES ($1, $2, $3, $4, $5, 'PROCESSING', $6, $7, 0, $8)`,
      [docId, docTitle, originalName.slice(0, 200), contentHash, normalizedMime, model, dimension, uploadedBy]
    );
  }

  const client = await appPool.connect();
  try {
    await client.query('BEGIN');

    for (let i = 0; i < chunks.length; i += EMBED_BATCH_SIZE) {
      const batch = chunks.slice(i, i + EMBED_BATCH_SIZE);
      const vectors = await embedTexts(batch.map((c) => c.content));

      for (let j = 0; j < batch.length; j += 1) {
        const chunk = batch[j];
        await client.query(
          `INSERT INTO document_chunks (id, document_id, chunk_index, page_number, section_label, content, embedding)
           VALUES ($1, $2, $3, $4, $5, $6, $7::vector)`,
          [
            crypto.randomUUID(),
            docId,
            chunk.chunkIndex,
            chunk.pageNumber,
            chunk.sectionLabel,
            chunk.content,
            vectorToPgLiteral(vectors[j])
          ]
        );
      }
    }

    const updated = await client.query(
      `UPDATE documents
       SET status = 'READY', chunk_count = $2, error_message = NULL, updated_at = NOW()
       WHERE id = $1
       RETURNING id, title, source_name, content_type, status, chunk_count, embedding_model, embedding_dimension, created_at, updated_at`,
      [docId, chunks.length]
    );

    await client.query('COMMIT');
    return {
      duplicate: false,
      document: updated.rows[0]
    };
  } catch (err) {
    await client.query('ROLLBACK');
    await appPool.query(
      `UPDATE documents SET status = 'FAILED', error_message = $2, updated_at = NOW() WHERE id = $1`,
      [docId, String(err.message).slice(0, 500)]
    );
    throw err;
  } finally {
    client.release();
  }
}

export async function listDocuments(uploadedBy = 'demo-user') {
  const res = await appPool.query(
    `SELECT id, title, source_name, content_type, status, chunk_count, embedding_model, embedding_dimension, error_message, created_at, updated_at
     FROM documents
     WHERE uploaded_by = $1
     ORDER BY created_at DESC
     LIMIT 100`,
    [uploadedBy]
  );
  return res.rows;
}

export async function getDocumentById(docId, uploadedBy = 'demo-user') {
  const res = await appPool.query(
    `SELECT id, title, source_name, content_type, status, chunk_count, embedding_model, embedding_dimension, error_message, created_at, updated_at
     FROM documents
     WHERE id = $1 AND uploaded_by = $2
     LIMIT 1`,
    [docId, uploadedBy]
  );
  if (!res.rows.length) return null;

  const chunksRes = await appPool.query(
    `SELECT id, chunk_index, page_number, section_label, content
     FROM document_chunks
     WHERE document_id = $1
     ORDER BY chunk_index ASC`,
    [docId]
  );
  return {
    ...res.rows[0],
    chunks: chunksRes.rows
  };
}

export async function getDocumentChunkById(docId, chunkId, uploadedBy = 'demo-user') {
  const res = await appPool.query(
    `SELECT c.id, c.document_id, c.chunk_index, c.page_number, c.section_label, c.content, d.title AS document_title, d.source_name
     FROM document_chunks c
     JOIN documents d ON d.id = c.document_id
     WHERE c.document_id = $1 AND c.id = $2 AND d.uploaded_by = $3
     LIMIT 1`,
    [docId, chunkId, uploadedBy]
  );
  return res.rows[0] || null;
}

export async function deleteDocument(docId, uploadedBy = 'demo-user') {
  const res = await appPool.query(
    `DELETE FROM documents WHERE id = $1 AND uploaded_by = $2 RETURNING id`,
    [docId, uploadedBy]
  );
  return res.rows.length > 0;
}
