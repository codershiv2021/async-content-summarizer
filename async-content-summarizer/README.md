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

