import { Request, Response, NextFunction } from 'express';
import { submitSummarizationJob } from '../services/job.service';
import { submitSchema } from '../utils/validation';
import { HttpError } from '../utils/httpError';

export async function submitController(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = submitSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new HttpError(400, parsed.error.issues[0]?.message ?? 'Invalid request');
    }

    const { job, fromCache } = await submitSummarizationJob(parsed.data);

    res.status(202).json({
      job_id: job.id,
      status: job.status,
      cached: fromCache
    });
  } catch (error) {
    next(error);
  }
}
