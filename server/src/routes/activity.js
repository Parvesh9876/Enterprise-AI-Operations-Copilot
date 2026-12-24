import { Router } from 'express';
import { appPool } from '../config/db.js';

export const activityRouter = Router();

activityRouter.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number.parseInt(req.query.limit || '50', 10) || 50, 1), 200);
    const result = await appPool.query(
      `SELECT id, conversation_id, request_id, tool_name, status, sanitized_metadata, duration_ms, created_at
       FROM tool_runs
       ORDER BY created_at DESC
       LIMIT $1`,
      [limit]
    );
    res.json({ runs: result.rows });
  } catch (err) {
    next(err);
  }
});
