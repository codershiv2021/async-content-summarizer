# Browser Quickstart

## Easiest no-install path

1. Create a GitHub account if needed.
2. Create a new repository in the browser.
3. Upload this entire project.
4. Open the repo in GitHub Codespaces.
5. Create a Railway project.
6. Add PostgreSQL and Redis in Railway.
7. Copy Railway `DATABASE_URL` and `REDIS_URL` into `.env` in Codespaces.
8. In Codespaces terminal run:

```bash
npm install
npm run prisma:generate
npm run prisma:push
npm run dev
```

9. Open another terminal and run:

```bash
npm run dev:worker
```

10. Use the forwarded Codespaces port URL in Hoppscotch or your browser.

## Demo requests in Hoppscotch

### Submit
POST `/submit`

```json
{
  "text": "Artificial intelligence can summarize long documents and improve how quickly users understand important information from articles and reports."
}
```

### Poll status
GET `/status/<job_id>`

### Fetch result
GET `/result/<job_id>`
