# Claude Blog QA Agent

This folder contains the entire application:

- Next.js frontend
- Next.js API routes
- Claude Agent SDK orchestration
- document parsing
- Playwright page capture and screenshot generation

There is no separate backend service anymore.

## Tech stack

- Next.js 14
- React 18
- TypeScript
- Claude Agent SDK for TypeScript
- Playwright
- Mammoth for `.docx`
- pdfreader for `.pdf`

## Folder structure

```text
web/
|-- app/
|   |-- api/qa/               # route handlers and SSE endpoints
|   |-- layout.tsx
|   `-- page.tsx
|-- components/               # client UI components
|-- lib/
|   |-- api.ts                # browser-side API client
|   `-- server/               # Claude orchestration, parsing, storage, jobs
|-- .env.example
|-- .env.local
|-- package.json
`-- README.md
```

## Required environment variables

Create `web/.env.local` from `.env.example` and set:

```env
ANTHROPIC_API_KEY=your_anthropic_api_key
CLAUDE_MODEL=sonnet
```

Notes:

- `ANTHROPIC_API_KEY` is required
- `CLAUDE_MODEL` is optional; `sonnet` is a reasonable default alias

## First-time setup

From the `web/` folder:

```powershell
npm install
npm run playwright:install
Copy-Item .env.example .env.local
```

Then edit `.env.local` and add your real Anthropic API key.

## Run the app

From the `web/` folder:

```powershell
npm run dev -- --hostname 127.0.0.1 --port 3000
```

Open:

- `http://127.0.0.1:3000`

## Stop the app

If it is running in the current terminal:

```powershell
Ctrl + C
```

If it is running in the background and you want to stop the process by port:

```powershell
$conn = Get-NetTCPConnection -LocalPort 3000 -State Listen
Stop-Process -Id $conn.OwningProcess
```

## Build for production

From the `web/` folder:

```powershell
npm run build
npm run start -- --hostname 127.0.0.1 --port 3000
```

## Supported document types

- `.docx`
- `.pdf`
- `.md`
- `.markdown`
- `.txt`

## Runtime behavior

When a job starts, the app:

1. saves the uploaded file into `web/.qa-jobs/<job-id>/`
2. parses the reference document
3. opens the live page with Playwright
4. captures a full-page screenshot and structured page snapshot
5. asks Claude, via the TypeScript Claude Agent SDK, to perform the QA review
6. asks Claude to write the final markdown report

Generated job artifacts are stored in:

- `web/.qa-jobs/`

Typical artifacts per job:

- uploaded source file
- parsed text artifact
- page JSON snapshot
- page HTML snapshot
- `live-page.png`
- `claude-qa-report.md`
- `claude-qa-issues.json`

## API endpoints

- `POST /api/qa/start` - starts a new QA job
- `GET /api/qa/events/:jobId` - server-sent events progress stream
- `GET /api/qa/report/:jobId` - downloads the Claude-written markdown report
- `GET /api/qa/issues/:jobId` - returns issue JSON
- `GET /api/qa/health` - health status and config visibility

## Common developer workflow

1. Open a terminal in `web/`
2. Ensure `.env.local` contains `ANTHROPIC_API_KEY`
3. Run `npm run dev -- --hostname 127.0.0.1 --port 3000`
4. Open the app in the browser
5. Upload a document and run QA

## Troubleshooting

- If `/api/qa/health` shows `anthropic_configured: false`, the API key was not loaded
- If Playwright fails to launch, rerun `npm run playwright:install`
- If a job fails quickly, open `GET /api/qa/issues/<jobId>` to inspect the backend-visible error
- If port `3000` is already in use, stop the old process or run on another port intentionally
- If the app compiles but jobs fail, confirm your Anthropic key has access to the Claude Agent SDK flow

## Handoff notes

- Server-side orchestration lives in `lib/server/claude-qa.ts`
- In-memory job state lives in `lib/server/jobs.ts`
- Document parsing lives in `lib/server/documents.ts`
- Live page capture lives in `lib/server/page-artifacts.ts`
- Browser-side API wiring lives in `lib/api.ts`
- This app currently uses in-memory job tracking, which is fine for local development but not for horizontally scaled production deployments
