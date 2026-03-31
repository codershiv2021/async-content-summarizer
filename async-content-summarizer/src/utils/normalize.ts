export function normalizeText(input: string): string {
  return input.replace(/\s+/g, ' ').trim();
}

export function normalizeUrl(input: string): string {
  const url = new URL(input.trim());
  url.hash = '';
  if ((url.protocol === 'http:' && url.port === '80') || (url.protocol === 'https:' && url.port === '443')) {
    url.port = '';
  }
  return url.toString();
}

export function truncate(input: string, maxChars: number): string {
  if (input.length <= maxChars) return input;
  return input.slice(0, maxChars);
}
