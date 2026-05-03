# Blog QA Agent

This project now runs as a single Next.js application inside [web](C:\Users\Jagat Singh\Downloads\blog-qa-agent_1\blog-qa-agent\web).

Architecture:

- `web/` - frontend UI and server-side Claude Agent SDK routes
- no separate backend service

Start here:

- [web/README.md](C:\Users\Jagat Singh\Downloads\blog-qa-agent_1\blog-qa-agent\web\README.md)

Local app URL:

- `http://127.0.0.1:3000`

What the app does:

- uploads a reference document
- captures the live page with Playwright
- lets Claude perform the QA review
- saves a Claude-written markdown report for download
