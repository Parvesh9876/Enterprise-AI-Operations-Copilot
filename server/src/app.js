import express from 'express';
import cors from 'cors';
import { checkDbHealth } from './config/db.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { errorHandler } from './middleware/errorHandler.js';
import { dataRouter } from './routes/data.js';
import { mockErpRouter } from './routes/mockErp.js';
import { documentsRouter } from './routes/documents.js';
import { conversationsRouter } from './routes/conversations.js';
import { activityRouter } from './routes/activity.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
      credentials: false
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestIdMiddleware);

  app.get('/api/health', async (req, res) => {
    try {
      const db = await checkDbHealth();
      res.json({
        status: 'ok',
        service: 'enterpriseflow-ai',
        demoMode: process.env.DEMO_MODE === 'true',
        asOfDate: process.env.DEMO_AS_OF_DATE || '2026-12-24',
        db,
        requestId: req.requestId
      });
    } catch {
      res.status(503).json({
        error: {
          code: 'DB_UNAVAILABLE',
          message: 'Database connectivity check failed.',
          requestId: req.requestId
        }
      });
    }
  });

  app.use('/api/data', dataRouter);
  app.use('/api/documents', documentsRouter);
  app.use('/api/conversations', conversationsRouter);
  app.use('/api/activity', activityRouter);
  app.use('/mock-erp', mockErpRouter);

  app.use((req, res) => {
    res.status(404).json({
      error: {
        code: 'NOT_FOUND',
        message: `Route ${req.method} ${req.path} not found.`,
        requestId: req.requestId
      }
    });
  });

  app.use(errorHandler);
  return app;
}
