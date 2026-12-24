import crypto from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { appPool } from '../config/db.js';
import { CreateConversationSchema, ChatMessageSchema } from '../schemas/chat.schema.js';
import { runAgentTurn } from '../services/agent.service.js';

export const conversationsRouter = Router();
const UuidSchema = z.string().uuid();
const OWNER_ID = 'demo-user';

conversationsRouter.post('/', async (req, res, next) => {
  try {
    const parsed = CreateConversationSchema.safeParse(req.body || {});
    if (!parsed.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: parsed.error.issues.map((i) => i.message).join('; '),
          requestId: req.requestId
        }
      });
    }
    const id = crypto.randomUUID();
    const title = parsed.data.title || 'New conversation';
    const result = await appPool.query(
      `INSERT INTO conversations (id, owner_id, title)
       VALUES ($1, $2, $3)
       RETURNING id, owner_id, title, created_at, updated_at`,
      [id, OWNER_ID, title]
    );
    res.status(201).json({ conversation: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

conversationsRouter.get('/', async (_req, res, next) => {
  try {
    const result = await appPool.query(
      `SELECT id, owner_id, title, created_at, updated_at
       FROM conversations
       WHERE owner_id = $1
       ORDER BY updated_at DESC
       LIMIT 50`,
      [OWNER_ID]
    );
    res.json({ conversations: result.rows });
  } catch (err) {
    next(err);
  }
});

conversationsRouter.get('/:id/messages', async (req, res, next) => {
  try {
    const idCheck = UuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Invalid conversation ID.', requestId: req.requestId }
      });
    }
    const conv = await appPool.query(
      `SELECT id FROM conversations WHERE id = $1 AND owner_id = $2 LIMIT 1`,
      [idCheck.data, OWNER_ID]
    );
    if (!conv.rows.length) {
      return res.status(404).json({
        error: { code: 'CONVERSATION_NOT_FOUND', message: 'Conversation not found.', requestId: req.requestId }
      });
    }
    const messages = await appPool.query(
      `SELECT id, role, content, evidence, created_at
       FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at ASC`,
      [idCheck.data]
    );
    res.json({ messages: messages.rows });
  } catch (err) {
    next(err);
  }
});

conversationsRouter.post('/:id/chat', async (req, res, next) => {
  try {
    const idCheck = UuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Invalid conversation ID.', requestId: req.requestId }
      });
    }
    const bodyCheck = ChatMessageSchema.safeParse(req.body);
    if (!bodyCheck.success) {
      return res.status(400).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: bodyCheck.error.issues.map((i) => i.message).join('; '),
          requestId: req.requestId
        }
      });
    }

    const convId = idCheck.data;
    const convRes = await appPool.query(
      `SELECT id, title FROM conversations WHERE id = $1 AND owner_id = $2 LIMIT 1`,
      [convId, OWNER_ID]
    );
    if (!convRes.rows.length) {
      return res.status(404).json({
        error: { code: 'CONVERSATION_NOT_FOUND', message: 'Conversation not found.', requestId: req.requestId }
      });
    }

    const { message, clientRequestId } = bodyCheck.data;

    // Fetch bounded history (latest 6 turns)
    const historyRes = await appPool.query(
      `SELECT role, content FROM messages
       WHERE conversation_id = $1
       ORDER BY created_at DESC
       LIMIT 6`,
      [convId]
    );
    const history = historyRes.rows.reverse();

    // Persist user message (with optional idempotency key)
    await appPool.query(
      `INSERT INTO messages (id, conversation_id, role, content, evidence, client_request_id)
       VALUES ($1, $2, 'user', $3, '[]'::jsonb, $4)
       ON CONFLICT DO NOTHING`,
      [crypto.randomUUID(), convId, message, clientRequestId || null]
    );

    const agentResult = await runAgentTurn({
      conversationId: convId,
      requestId: req.requestId,
      userMessage: message,
      history,
      ownerId: OWNER_ID
    });

    // Persist assistant message with validated evidence
    await appPool.query(
      `INSERT INTO messages (id, conversation_id, role, content, evidence)
       VALUES ($1, $2, 'assistant', $3, $4::jsonb)`,
      [
        crypto.randomUUID(),
        convId,
        agentResult.answer,
        JSON.stringify({
          citations: agentResult.evidence,
          toolStatuses: agentResult.toolStatuses,
          toolResults: agentResult.toolResults,
          model: agentResult.model
        })
      ]
    );

    const nextTitle =
      convRes.rows[0].title === 'New conversation' ? message.slice(0, 60) : convRes.rows[0].title;
    await appPool.query(
      `UPDATE conversations SET title = $2, updated_at = NOW() WHERE id = $1`,
      [convId, nextTitle]
    );

    res.json(agentResult);
  } catch (err) {
    next(err);
  }
});

conversationsRouter.delete('/:id', async (req, res, next) => {
  try {
    const idCheck = UuidSchema.safeParse(req.params.id);
    if (!idCheck.success) {
      return res.status(400).json({
        error: { code: 'INVALID_ID', message: 'Invalid conversation ID.', requestId: req.requestId }
      });
    }
    const del = await appPool.query(
      `DELETE FROM conversations WHERE id = $1 AND owner_id = $2 RETURNING id`,
      [idCheck.data, OWNER_ID]
    );
    if (!del.rows.length) {
      return res.status(404).json({
        error: { code: 'CONVERSATION_NOT_FOUND', message: 'Conversation not found.', requestId: req.requestId }
      });
    }
    res.json({ deleted: true, id: idCheck.data });
  } catch (err) {
    next(err);
  }
});
