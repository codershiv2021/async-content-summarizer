import { Request, Response, NextFunction } from 'express';
import { getJobResult, getJobStatus } from '../services/job.service';

export async function statusController(req: Request, res: Response, next: NextFunction) {
  try {
    const job = await getJobStatus(req.params.id);
    res.json({
      job_id: job.id,
      status: job.status,
      created_at: job.createdAt,
      updated_at: job.updatedAt
    });
  } catch (error) {
    next(error);
  }
}

export async function resultController(req: Request, res: Response, next: NextFunction) {
  try {
    const job = await getJobResult(req.params.id);

    if (job.status !== 'completed') {
      return res.status(job.status === 'failed' ? 400 : 202).json({
        job_id: job.id,
        status: job.status,
        error: job.errorMessage ?? null,
        message: job.status === 'failed' ? 'Job failed' : 'Result not ready yet'
      });
    }

    res.json({
      job_id: job.id,
      original_url: job.inputUrl,
      summary: job.summary,
      cached: job.cached,
      processing_time_ms: job.processingTimeMs
    });
  } catch (error) {
    next(error);
  }
}
