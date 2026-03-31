import { JobStatus, InputType } from '@prisma/client';
import { prisma } from '../config/db';
import { getCachedSummary } from './cache.service';
import { summarizationQueue } from '../queues/summarization.queue';
import { sha256 } from '../utils/hash';
import { normalizeText, normalizeUrl } from '../utils/normalize';
import { HttpError } from '../utils/httpError';
import type { SubmitRequest } from '../utils/validation';

export async function submitSummarizationJob(payload: SubmitRequest) {
  const inputType: InputType = payload.url ? 'url' : 'text';
  const normalizedInput = payload.url ? normalizeUrl(payload.url) : normalizeText(payload.text!);
  const contentHash = sha256(normalizedInput);

  const cached = await getCachedSummary(contentHash);
  if (cached) {
    const existingCompleted = await prisma.job.findFirst({
      where: {
        contentHash,
        status: 'completed'
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    if (existingCompleted) {
      return {
        job: existingCompleted,
        fromCache: true
      };
    }

    const cachedJob = await prisma.job.create({
      data: {
        inputType,
        inputUrl: payload.url ?? null,
        inputText: payload.text ?? null,
        normalizedInput,
        contentHash,
        status: 'completed',
        summary: cached.summary,
        cached: true,
        processingTimeMs: cached.processingTimeMs,
        startedAt: new Date(),
        completedAt: new Date()
      }
    });

    return {
      job: cachedJob,
      fromCache: true
    };
  }

  const existingActive = await prisma.job.findFirst({
    where: {
      contentHash,
      status: {
        in: ['queued', 'processing']
      }
    },
    orderBy: {
      createdAt: 'desc'
    }
  });

  if (existingActive) {
    return {
      job: existingActive,
      fromCache: false
    };
  }

  const job = await prisma.job.create({
    data: {
      inputType,
      inputUrl: payload.url ?? null,
      inputText: payload.text ?? null,
      normalizedInput,
      contentHash,
      status: 'queued'
    }
  });

  await summarizationQueue.add('summarize', { jobId: job.id }, { jobId: job.id });

  return {
    job,
    fromCache: false
  };
}

export async function getJobStatus(jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) throw new HttpError(404, 'Job not found');
  return job;
}

export async function getJobResult(jobId: string) {
  const job = await prisma.job.findUnique({ where: { id: jobId } });
  if (!job) throw new HttpError(404, 'Job not found');
  return job;
}

export async function markJobProcessing(jobId: string) {
  return prisma.job.update({
    where: { id: jobId },
    data: {
      status: JobStatus.processing,
      startedAt: new Date(),
      errorMessage: null
    }
  });
}

export async function markJobCompleted(jobId: string, summary: string, processingTimeMs: number) {
  return prisma.job.update({
    where: { id: jobId },
    data: {
      status: JobStatus.completed,
      summary,
      processingTimeMs,
      completedAt: new Date(),
      errorMessage: null
    }
  });
}

export async function markJobFailed(jobId: string, message: string) {
  return prisma.job.update({
    where: { id: jobId },
    data: {
      status: JobStatus.failed,
      errorMessage: message,
      completedAt: new Date()
    }
  });
}
