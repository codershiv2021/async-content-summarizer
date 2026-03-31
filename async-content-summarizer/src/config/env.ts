import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  OPENAI_API_KEY: z.string().optional().default(''),
  OPENAI_MODEL: z.string().default('gpt-4o-mini'),
  FETCH_TIMEOUT_MS: z.coerce.number().default(8000),
  LLM_TIMEOUT_MS: z.coerce.number().default(15000),
  CACHE_TTL_SECONDS: z.coerce.number().default(86400),
  MAX_INPUT_CHARS: z.coerce.number().default(12000)
});

export const env = envSchema.parse(process.env);
