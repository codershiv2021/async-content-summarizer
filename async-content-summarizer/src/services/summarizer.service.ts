import OpenAI from 'openai';
import { env } from '../config/env';
import { truncate } from '../utils/normalize';
import { HttpError } from '../utils/httpError';

const client = env.OPENAI_API_KEY ? new OpenAI({ apiKey: env.OPENAI_API_KEY }) : null;

function buildMockSummary(content: string): string {
  const clean = content.replace(/\s+/g, ' ').trim();
  const preview = clean.slice(0, 260);
  const sentences = clean.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const bullets = sentences.slice(0, 3).map((s) => `- ${truncate(s, 120)}`);
  return [
    'Mock summary (used because OPENAI_API_KEY is not set):',
    preview ? `Overview: ${preview}${clean.length > 260 ? '...' : ''}` : 'Overview unavailable.',
    bullets.length ? `Key points:\n${bullets.join('\n')}` : 'Key points unavailable.'
  ].join('\n\n');
}

export async function summarizeContent(content: string): Promise<string> {
  if (!client) {
    return buildMockSummary(content);
  }

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), env.LLM_TIMEOUT_MS);

    const response: any = await client.responses.create({
      model: env.OPENAI_MODEL,
      input: [
        {
          role: 'system',
          content: 'You summarize long-form content into a concise paragraph followed by 3 bullet points. Keep it factual.'
        },
        {
          role: 'user',
          content: `Summarize the following content:\n\n${content}`
        }
      ],
      max_output_tokens: 250
    }, {
      signal: controller.signal
    } as any);

    clearTimeout(timeout);

    const summary = response.output_text?.trim();
    if (!summary) {
      throw new HttpError(502, 'LLM returned an empty summary');
    }

    return summary;
  } catch {
    throw new HttpError(504, 'LLM summarization failed or timed out');
  }
}
