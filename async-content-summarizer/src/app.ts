import express, { NextFunction, Request, Response } from 'express';
import submitRoutes from './routes/submit.routes';
import jobRoutes from './routes/job.routes';
import { HttpError } from './utils/httpError';
import { logger } from './utils/logger';

export function createApp() {
  const app = express();

  app.use(express.json({ limit: '1mb' }));
  app.use(submitRoutes);
  app.use(jobRoutes);

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    logger.error(err);

    if (err instanceof HttpError) {
      return res.status(err.statusCode).json({ error: err.message });
    }

    return res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
