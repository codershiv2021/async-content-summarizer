import axios from 'axios';
import * as cheerio from 'cheerio';
import { env } from '../config/env';
import { normalizeText, truncate } from '../utils/normalize';
import { HttpError } from '../utils/httpError';

export async function fetchUrlContent(url: string): Promise<string> {
  try {
    const response = await axios.get<string>(url, {
      timeout: env.FETCH_TIMEOUT_MS,
      headers: {
        'User-Agent': 'AsyncContentSummarizer/1.0 (+take-home-assignment)'
      }
    });

    const html = response.data;
    const $ = cheerio.load(html);
    $('script, style, noscript, iframe, svg').remove();

    const articleText = $('article').text();
    const bodyText = $('body').text();
    const rawText = articleText || bodyText;
    const normalized = truncate(normalizeText(rawText), env.MAX_INPUT_CHARS);

    if (!normalized || normalized.length < 50) {
      throw new HttpError(422, 'Fetched URL but could not extract enough readable content');
    }

    return normalized;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(422, 'Failed to fetch URL content');
  }
}
