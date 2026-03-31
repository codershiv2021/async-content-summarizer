import { Router, Request, Response } from 'express';
import { resultController, statusController } from '../controllers/job.controller';

const router = Router();

router.get('/status/:id', statusController);
router.get('/result/:id', resultController);
router.get('/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

export default router;
