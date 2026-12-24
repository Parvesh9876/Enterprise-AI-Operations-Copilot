import { appPool } from '../config/db.js';
import { embedQuery, vectorToPgLiteral } from './embedding.service.js';
import { buildDocumentCitation } from './citation.service.js';

const DEFAULT_TOP_K = 4;
const MIN_SIMILARITY = 0.15;

/**
 * Filters authorized READY documents BEFORE cosine similarity search in pgvector.
 */
export async function searchKnowledgeBase({ question, topK = DEFAULT_TOP_K, ownerId = 'demo-user' }) {
  const boundedK = Math.min(Math.max(Number(topK) || DEFAULT_TOP_K, 1), 10);

  // 1. Resolve authorized READY document IDs BEFORE vector search
  const allowedDocsRes = await appPool.query(
    `SELECT id FROM documents WHERE status = 'READY' AND uploaded_by = $1`,
    [ownerId]
  );
  const allowedIds = allowedDocsRes.rows.map((r) => r.id);

  if (allowedIds.length === 0) {
    return {
      sufficientEvidence: false,
      reason: 'NO_DOCUMENTS_READY',
      message: 'No policy documents have been ingested yet. Upload TXT or text-based PDF documents in the Knowledge Base.',
      results: [],
      citations: []
    };
  }

  // 2. Embed query with the exact same model used for document indexing
  const queryVec = await embedQuery(question);
  const vecLiteral = vectorToPgLiteral(queryVec);

  // 3. Parameterized pgvector cosine similarity search
  const res = await appPool.query(
    `SELECT
       c.id,
       c.document_id,
       c.chunk_index,
       c.page_number,
       c.section_label,
       c.content,
       d.title AS document_title,
       d.source_name,
       1 - (c.embedding <=> $1::vector) AS similarity
     FROM document_chunks c
     JOIN documents d ON d.id = c.document_id
     WHERE d.status = 'READY'
       AND d.id = ANY($2::uuid[])
     ORDER BY c.embedding <=> $1::vector
     LIMIT $3`,
    [vecLiteral, allowedIds, boundedK]
  );

  const relevant = res.rows.filter((r) => Number(r.similarity) >= MIN_SIMILARITY);
  const citations = relevant.map(buildDocumentCitation);

  return {
    sufficientEvidence: relevant.length > 0,
    reason: relevant.length > 0 ? 'MATCHES_FOUND' : 'LOW_SIMILARITY',
    message:
      relevant.length > 0
        ? `Retrieved ${relevant.length} relevant passage(s) from ${new Set(relevant.map((r) => r.document_id)).size} document(s).`
        : 'I do not have enough evidence in the uploaded company documents to answer this question.',
    results: relevant.map((r) => ({
      evidenceId: r.id,
      documentId: r.document_id,
      documentTitle: r.document_title,
      section: r.section_label,
      page: r.page_number,
      similarity: Number(Number(r.similarity).toFixed(4)),
      content: r.content
    })),
    citations
  };
}
