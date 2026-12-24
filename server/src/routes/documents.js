import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  MAX_UPLOAD_BYTES,
  deleteDocument,
  getDocumentById,
  getDocumentChunkById,
  ingestDocument,
  listDocuments
} from '../services/document.service.js';
import { searchKnowledgeBase } from '../services/retrieval.service.js';

export const documentsRouter = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES }
});

const UuidSchema = z.string().uuid();

documentsRouter.post('/', upload.single('file'), async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: {
          code: 'MISSING_FILE',
          message: 'Please attach a TXT or text-based PDF file using the "file" field.',
          requestId: req.requestId
        }
      });
    }

    const result = await ingestDocument({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      originalName: req.file.originalname,
      title: req.body?.title || req.file.originalname,
      uploadedBy: 'demo-user'
    });

    res.status(result.duplicate ? 200 : 201).json({
      duplicate: result.duplicate,
      documentId: result.document.id,
      status: result.document.status,
      chunkCount: result.document.chunk_count,
      document: result.document
    });
  } catch (err) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      err.statusCode = 413;
      err.code = 'FILE_TOO_LARGE';
      err.message = 'File exceeds the 5 MB demo upload limit.';
    }
    next(err);
  }
});

documentsRouter.get('/', async (_req, res, next) => {
  try {
    const documents = await listDocuments('demo-user');
    res.json({ documents });
  } catch (err) {
    next(err);
  }
});

documentsRouter.post('/search', async (req, res, next) => {
  try {
    const parsed = z
      .object({
        question: z.string().min(2).max(500),
        topK: z.number().int().min(1).max(8).default(4)
      })
      .safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.issues.map((i) => i.message).join('; '),
          requestId: req.requestId
        }
      });
    }

    const result = await searchKnowledgeBase({
      question: parsed.data.question,
      topK: parsed.data.topK,
      ownerId: 'demo-user'
    });
    res.json(result);
  } catch (err) {
    next(err);
  }
});

documentsRouter.get('/:id', async (req, res, next) => {
  try {
    const idCheck = UuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_ID',
          message: 'Document ID must be a valid UUID.',
          requestId: req.requestId
        }
      });
    }
    const doc = await getDocumentById(idCheck.data, 'demo-user');
    if (!doc) {
      return res.status(404).json({
        error: {
          code: 'DOCUMENT_NOT_FOUND',
          message: 'Document not found.',
          requestId: req.requestId
        }
      });
    }
    res.json({ document: doc });
  } catch (err) {
    next(err);
  }
});

documentsRouter.get('/:id/chunks/:chunkId', async (req, res, next) => {
  try {
    const docId = UuidSchema.safeParse(req.params.id);
    const chunkId = UuidSchema.safeParse(req.params.chunkId);
    if (!docId.success || !chunkId.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_ID',
          message: 'Document ID and chunk ID must be valid UUIDs.',
          requestId: req.requestId
        }
      });
    }
    const chunk = await getDocumentChunkById(docId.data, chunkId.data, 'demo-user');
    if (!chunk) {
      return res.status(404).json({
        error: {
          code: 'CHUNK_NOT_FOUND',
          message: 'Evidence chunk not found.',
          requestId: req.requestId
        }
      });
    }
    res.json({ chunk });
  } catch (err) {
    next(err);
  }
});

documentsRouter.delete('/:id', async (req, res, next) => {
  try {
    const idCheck = UuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        error: {
          code: 'INVALID_ID',
          message: 'Document ID must be a valid UUID.',
          requestId: req.requestId
        }
      });
    }
    const deleted = await deleteDocument(idCheck.data, 'demo-user');
    if (!deleted) {
      return res.status(404).json({
        error: {
          code: 'DOCUMENT_NOT_FOUND',
          message: 'Document not found.',
          requestId: req.requestId
        }
      });
    }
    res.json({ deleted: true, id: idCheck.data });
  } catch (err) {
    next(err);
  }
});
