# Async Content Summarizer

A take-home assignment project that accepts a URL or raw text, creates an asynchronous job, processes the job in the background, stores the summary in PostgreSQL, caches completed summaries in Redis, and lets the client poll for status and result.

## What this project demonstrates

- Async request handling with a queue
- Durable job status tracking in PostgreSQL
- Worker-based summarization flow
- Redis-backed caching and queueing
- Graceful failure handling
- Browser-only development and demo options

## Tech stack

- Node.js + TypeScript
- Express
- PostgreSQL + Prisma
- Redis + BullMQ
- OpenAI API for summaries, with a mock fallback when no API key is provided
- Axios + Cheerio for URL fetching and content extraction

## API endpoints

### `POST /submit`
Submit content for summarization.

Body:

```json
{
  "url": "https://example.com/article"
}
```

or

```json
{
  "text": "Long content to summarize..."
}
```

Response:

```json
{
  "job_id": "cm8abc123",
  "status": "queued",
  "cached": false
}
```

### `GET /status/:id`
Check the current job status.

### `GET /result/:id`
Get the final result when the job is completed.

### `GET /health`
Basic health endpoint.

## Architecture

```text
Client
  |
  v
Express API  ---> PostgreSQL (jobs table)
  |
  v
BullMQ Queue ---> Redis
  |
  v
Worker ---> URL fetch/extract ---> Summarizer ---> PostgreSQL + Redis cache
```

## How it works

1. Client submits either `url` or `text` to `POST /submit`.
2. API validates the request and normalizes the input.
3. API checks Redis cache for an existing summary by content hash.
4. If no cached summary exists, API creates a `queued` job in PostgreSQL and pushes it to BullMQ.
5. Worker picks up the job, marks it `processing`, fetches content for URL jobs, and generates a summary.
6. Worker stores the result in PostgreSQL, caches it in Redis, and marks the job `completed`.
7. Client polls `GET /status/:id` and then fetches `GET /result/:id`.

## Local setup

### Prerequisites

- Node.js 20+
- PostgreSQL
- Redis

### Steps

1. Clone the repository.
2. Copy `.env.example` to `.env`.
3. Fill in the environment variables.
4. Install dependencies:

```bash
npm install
```

5. Generate Prisma client and apply schema:

```bash
npm run prisma:generate
npm run prisma:push
```

6. Start the API:

```bash
npm run dev
```

7. In another terminal, start the worker:

```bash
npm run dev:worker
```

## Browser-only setup (no local install)

This is the easiest path if you have no local setup.

### Option A: GitHub Codespaces + Railway

1. Create a new GitHub repository in the browser.
2. Upload this project or push it from the GitHub web UI.
3. Open the repo in GitHub Codespaces.
4. In Railway, create a project and add:
   - PostgreSQL
   - Redis
5. Copy `DATABASE_URL` and `REDIS_URL` from Railway into your Codespaces `.env`.
6. In the Codespaces terminal, run:

```bash
npm install
npm run prisma:generate
npm run prisma:push
npm run dev
```

7. Open a second terminal in Codespaces and run:

```bash
npm run dev:worker
```

8. Use the forwarded port URL from Codespaces to test the API.

### Option B: Replit + Railway

1. Create a Node.js repl.
2. Upload the project files.
3. Add environment variables in Replit Secrets.
4. Use Railway for PostgreSQL and Redis.
5. Run the API and worker in separate Replit workflows or tabs.

## Environment variables

See `.env.example`.

- `DATABASE_URL`: PostgreSQL connection string
- `REDIS_URL`: Redis connection string
- `OPENAI_API_KEY`: optional; if omitted, a mock summarizer is used for demo purposes
- `OPENAI_MODEL`: default `gpt-4o-mini`
- `FETCH_TIMEOUT_MS`: URL fetch timeout
- `LLM_TIMEOUT_MS`: summarizer timeout
- `CACHE_TTL_SECONDS`: Redis cache TTL
- `MAX_INPUT_CHARS`: max content passed to summarizer

## Example requests

### Submit text

```bash
curl -X POST http://localhost:3000/submit \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Artificial intelligence systems can help summarize large documents quickly and make long-form content easier to consume for users."
  }'
```

### Submit URL

```bash
curl -X POST http://localhost:3000/submit \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://example.com/article"
  }'
```

### Check status

```bash
curl http://localhost:3000/status/<job_id>
```

### Get result

```bash
curl http://localhost:3000/result/<job_id>
```

## Edge cases handled

- Invalid URL format
- Missing input
- Both `url` and `text` provided
- Text too short
- URL fetch failure or timeout
- Extracted content too short
- LLM timeout/failure
- Unknown job ID
- Duplicate active job submissions
- Cached repeated submissions

## Design decisions

### Why PostgreSQL for status?
Queue state is not the best client-facing source of truth. PostgreSQL stores job history and makes polling reliable.

### Why Redis?
Redis supports both BullMQ queueing and fast summary caching.

### Why a worker process?
The API returns immediately instead of blocking while the summary is generated.

### Why mock fallback?
This lets you demonstrate the entire system even without a paid LLM API key.

## Suggested 5-7 minute walkthrough

1. Show architecture diagram from the README.
2. Show these key files only:
   - `src/controllers/submit.controller.ts`
   - `src/services/job.service.ts`
   - `src/queues/summarization.queue.ts`
   - `src/workers/summarizer.worker.ts`
   - `src/services/summarizer.service.ts`
3. Run live demo:
   - Submit text
   - Poll status
   - Fetch result
   - Submit same text again and show cached result
   - Submit invalid URL and show failed behavior
4. Mention tradeoffs and future improvements.

## Future improvements

- Add authentication and rate limiting
- Add webhooks so clients don't need polling
- Use a stronger content extraction library like Mozilla Readability
- Add tests and Swagger docs
- Add dashboard UI for jobs

## Notes

- If `OPENAI_API_KEY` is empty, the app still works using a mock summarizer.
- For the take-home, this is useful because the async architecture remains fully demonstrable.
