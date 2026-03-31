import { Worker } from 'bullmq';
import { prisma } from '../config/db';
import { redisConnection } from '../config/redis';
import { SUMMARIZATION_QUEUE, SummarizationQueuePayload } from '../queues/summarization.queue';
import { fetchUrlContent } from '../services/content.service';
import { setCachedSummary } from '../services/cache.service';
import { summarizeContent } from '../services/summarizer.service';
import { markJobCompleted, markJobFailed, markJobProcessing } from '../services/job.service';
import { sha256 } from '../utils/hash';
import { logger } from '../utils/logger';
import { normalizeText } from '../utils/normalize';

const worker = new Worker<SummarizationQueuePayload>(
  SUMMARIZATION_QUEUE,
  async (queueJob: any) => {
    const { jobId } = queueJob.data;
    const dbJob = await prisma.job.findUnique({ where: { id: jobId } });

    if (!dbJob) {
      logger.warn({ jobId }, 'Queue job found but database job is missing');
      return;
    }

    const startedAt = Date.now();

    try {
      await markJobProcessing(jobId);

      const sourceContent = dbJob.inputType === 'url'
        ? await fetchUrlContent(dbJob.inputUrl!)
        : normalizeText(dbJob.inputText!);

      const finalContentHash = sha256(sourceContent);
      const summary = await summarizeContent(sourceContent);
      const processingTimeMs = Date.now() - startedAt;

      await prisma.job.update({
        where: { id: jobId },
        data: {
          contentHash: finalContentHash
        }
      });

      await markJobCompleted(jobId, summary, processingTimeMs);
      await setCachedSummary(finalContentHash, {
        summary,
        originalUrl: dbJob.inputUrl ?? null,
        processingTimeMs
      });

      logger.info({ jobId, processingTimeMs }, 'Job completed');
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown worker error';
      await markJobFailed(jobId, message);
      logger.error({ jobId, err: error }, 'Job failed');
      throw error;
    }
  },
  {
    connection: redisConnection,
    concurrency: 5
  }
);

worker.on('failed', (job: any, error: any) => {
  logger.error({ queueJobId: job?.id, err: error }, 'Worker failure event');
});

logger.info('Summarization worker started');
