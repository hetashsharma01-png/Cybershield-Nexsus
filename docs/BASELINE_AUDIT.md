# CyberShield Nexus — Baseline Audit

**Baseline:** `main` branch, `index.html` blob `b6062a4385e66ff2e1021b24cc30407f30c2d35d`  
**Audit date:** 2026-12-06  
**Working branch:** `nexus-foundation`

## Existing frontend inventory

The current single-page frontend is approximately 154 KB and contains these views:

- Home dashboard and security-health/protection-habits panel
- Password lab and password generator
- Link checker
- Hash tool
- Scam quiz
- Learning lessons
- Practice labs
- Progress and defensive playbooks
- AI mentor and general AI chat
- Code Studio
- Project Workbench with editor and HTML preview
- Security tools
- Account / email verification UI
- Tests and assessments

The current bottom navigation exposes Home, Learn, Labs, Code, Progress, AI, Tests and Tools. The baseline should remain intact while new Nexus modules are added incrementally.

## Existing backend inventory

- Node.js 20+ native HTTP server in `server.js`
- `GET /api/health`
- `POST /api/gemini` with task modes: `chat`, `mentor`, `quiz`, `code`
- Gemini API key is read server-side from `GEMINI_API_KEY`
- Request body cap: 24 KiB
- In-memory per-IP rate limit, default 15 requests/minute
- Optional `ALLOWED_ORIGINS` check
- Serves the root `index.html`
- Render configuration currently deploys one Node web service

## Important baseline findings

1. The frontend calls `/api/auth/send-code` and `/api/auth/verify-code`, but these routes are not implemented in the current `server.js`. Email verification must not be represented as working until a real email provider, persistence, expiry, rate limits and verification routes are implemented and tested.
2. Several UI labels say “Ollama” although their current requests go to the Gemini `/api/gemini` endpoint. The public production UI should accurately identify Gemini as its provider. Ollama is reserved for private local development.
3. The Project Workbench contains a direct request to the public Piston execution service. This is a third-party code-processing dependency and should be reviewed, disclosed and isolated before it is considered production-ready.
4. AI endpoints are public and currently have no account-level quota or authenticated-user enforcement. IP rate limiting alone is not sufficient for a public paid-API product.
5. Rate-limit state is in memory and resets when the process restarts. It is not a distributed quota system.
6. Security headers are partially present, but a deliberate Content Security Policy, Permissions Policy, secure cookie/session design and deployment-specific HTTPS policy still need implementation.
7. The current backend is a compact single file. Modularization should happen behind stable API contracts so the existing frontend remains functional.

## Preservation rules

- Do not delete or silently rename existing views, lessons, labs, tools, tests, progress, account UI or project workspace.
- Keep the current `index.html` as the source-of-truth baseline until each migration is verified.
- Add new Nexus capabilities in additive, reversible steps.
- Preserve user-visible workflows and local progress data wherever possible.
- Do not claim account verification, persistent cloud profiles, multi-agent execution or security scans are production-ready until their backend and tests exist.
