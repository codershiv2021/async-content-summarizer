import { Queue } from 'bullmq';
import { redisConnection } from '../config/redis';

export const SUMMARIZATION_QUEUE = 'summarization-jobs';

export type SummarizationQueuePayload = {
  jobId: string;
};

export const summarizationQueue = new Queue<SummarizationQueuePayload>(SUMMARIZATION_QUEUE, {
  connection: redisConnection,
  defaultJobOptions: {
    attempts: 2,
    removeOnComplete: 100,
    removeOnFail: 100,
    backoff: {
      type: 'exponential',
      delay: 2000
    }
  }
});
