# CyberShield Nexus — Implementation Plan

## Stage 0 — Baseline audit
- [x] Identify the existing frontend views and backend routes.
- [x] Record known mismatches.
- [x] Create an isolated feature branch.
- [x] Preserve the 13 original frontend views.

## Stage 1 — Foundation
- [x] Add a safe agent endpoint with fixed specialist roles.
- [x] Add Nexus Coordinator orchestration.
- [x] Add automated contract checks and GitHub Actions workflow.
- [ ] Complete full UI and API regression tests.
- [ ] Add a development-only Ollama adapter and provider isolation tests.

## Stage 2 — Identity and data
- [x] Add PostgreSQL account/session/verification/rate-limit schema.
- [x] Add email one-time-code delivery through Resend server API.
- [x] Add password registration and sign-in with Node scrypt hashes.
- [x] Add opaque server-side sessions with HttpOnly cookies.
- [x] Add CSRF token checks for sign-out.
- [x] Add database-backed verification and sign-in rate limits.
- [ ] Provision PostgreSQL and apply migration in the deployment environment.
- [ ] Configure and verify a Resend sender domain and secrets.
- [ ] Add session rotation/revocation on password changes and account recovery.
- [ ] Add authenticated account-level AI quotas and authorization middleware.
- [ ] Add account recovery and email-change workflows.
- [ ] Add database-backed progress storage after privacy review.

## Stage 3 — Nexus modules
- [ ] Secure Engineering Studio improvements.
- [ ] Defensive Digital Defence Centre.
- [ ] Cyber Academy improvements.
- [ ] Nexus Control Room monitoring.

## Stage 4 — Hardening and launch
- [ ] Security review and dependency checks.
- [ ] Regression tests across desktop, tablet and mobile.
- [ ] Backup and recovery exercise.
- [ ] Review proxy/origin, cookies, CSP and CSRF configuration in the real deployment.
- [ ] Manual approval before production deployment.

## Deployment configuration required
Set these as server-side secrets/environment values; never put them in the browser or Git:
- \`DATABASE_URL\`: Render PostgreSQL internal connection URL.
- \`SESSION_SECRET\`: at least 32 random bytes encoded as a long secret.
- \`RESEND_API_KEY\`: Resend API key with send-only permission.
- \`EMAIL_FROM\`: verified sender identity, for example \`CyberShield <no-reply@your-verified-domain>\`.
- \`ALLOWED_ORIGINS\`: exact public site origin(s), comma-separated.
- Existing \`GEMINI_API_KEY\` remains server-side.

The code is on the development branch only. No database has been provisioned, no email sender has been verified, and no production deployment has been performed. The account feature must not be described as live until those steps and end-to-end tests pass.
