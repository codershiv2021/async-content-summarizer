import { env } from '../config/env';
import { redisConnection } from '../config/redis';

export type CachedSummary = {
  summary: string;
  originalUrl: string | null;
  processingTimeMs: number;
};

function getCacheKey(contentHash: string): string {
  return `summary:${contentHash}`;
}

export async function getCachedSummary(contentHash: string): Promise<CachedSummary | null> {
  const raw = await redisConnection.get(getCacheKey(contentHash));
  if (!raw) return null;
  return JSON.parse(raw) as CachedSummary;
}

export async function setCachedSummary(contentHash: string, value: CachedSummary): Promise<void> {
  await redisConnection.set(
    getCacheKey(contentHash),
    JSON.stringify(value),
    'EX',
    env.CACHE_TTL_SECONDS
  );
}
