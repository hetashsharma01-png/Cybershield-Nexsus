# CyberShield Nexus

CyberShield Nexus is a cybersecurity learning platform with defensive learning tools, guided practice, an AI mentor, account support, and a server-side Gemini integration.

## Project structure
- `index.html` — frontend and original 13 application views
- `server.js` — Node.js API server
- `backend/` — authentication and security middleware
- `database/migrations/` — isolated CyberShield schema
- `scripts/` — opt-in database migration runner
- `tests/` — automated contract and security tests
- `.github/workflows/` — CI checks
- `docs/` — architecture, audit, and deployment notes

## Requirements
- Node.js 20+
- A PostgreSQL database dedicated to CyberShield (Neon is intended for staging)
- Gemini API key for AI features
- Resend sender/API configuration for email verification

## Local setup
1. Install dependencies: `npm install`
2. Configure required environment variables in an untracked local `.env` file or shell.
3. Start the server: `npm start`
4. Run checks: `npm test`

Never commit `.env`, API keys, database URLs, session secrets, or email provider credentials.

## Required server environment
- `GEMINI_API_KEY`
- `DATABASE_URL`
- `SESSION_SECRET` (at least 32 characters)
- `RESEND_API_KEY`
- `EMAIL_FROM`
- `ALLOWED_ORIGINS` (exact public frontend origin, when applicable)

The opt-in migration runner additionally requires:
- `CYBERSHIELD_MIGRATE=YES`
- `CYBERSHIELD_EXPECTED_DATABASE` (exact database name verified from the Neon connection)

Do not run migrations until the Neon target has been independently verified and a backup/rollback plan is ready. The migration only creates objects under the `cybershield` schema.

## Deployment
Render configuration is provided in `render.yaml`. Keep automatic deployment disabled until staging checks are complete. Configure secrets in the hosting provider's environment settings, never in Git.

See `docs/ARCHITECTURE.md`, `docs/BASELINE_AUDIT.md`, `docs/IMPLEMENTATION_PLAN.md`, and `SECURITY.md`.

CyberShield is intended for authorized, defensive cybersecurity education.