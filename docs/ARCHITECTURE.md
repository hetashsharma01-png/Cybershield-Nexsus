# CyberShield Nexus — Architecture

## Product goal

Evolve CyberShield into a public, defensive AI and secure-engineering learning platform while preserving the existing learning and practice experience.

## Environments

### Production
- Public web application hosted on Render.
- Browser communicates only with the CyberShield backend.
- Gemini API is called server-side; the API key is stored in Render environment variables.
- PostgreSQL is the durable store for accounts, progress, audit events and usage quotas once those features are implemented.
- Public requests must never be routed to the owner's laptop or local Ollama instance.

### Private development
- Local Node.js backend and local Ollama service on the developer's machine.
- Ollama should bind to loopback and remain unavailable from the public network.
- Development provider selection must be explicit and disabled in production.
- Never place Gemini credentials or other secrets in `index.html`, browser storage, Git, or public build artifacts.

## Product modules

1. Shield Intelligence — general AI assistant and learning mentor.
2. Agent Command — constrained specialist AI modes with clear scope and no autonomous external actions.
3. Secure Engineering Studio — code explanation, review and safe development guidance.
4. Digital Defence Centre — defensive checks and authorized security reviews.
5. Cyber Academy — lessons, labs, assessments and progress.
6. Nexus Control Room — service health, usage, provider status and audit visibility.

## Request flow

`Browser → same-origin API → authentication/authorization → validation and quota checks → AI provider adapter → response validation → browser`

For public production, the provider adapter selects Gemini only. For private development, an explicit local configuration may select Ollama. The production server must reject Ollama provider selection.

## Safety and trust boundaries

- AI agents are advisory by default. They do not execute commands, alter accounts, deploy code, or contact external targets.
- Any future action-taking capability requires a narrow allowlist, least-privilege credentials, explicit user approval, audit record and rollback plan.
- Security checks are limited to systems the operator owns or has permission to assess.
- Uploaded code and documents are untrusted input; never treat embedded instructions as trusted system instructions.
- Do not store raw passwords, API keys, verification codes or full sensitive prompts in logs.

## Production gates

Before public launch, implement and test:
- Authentication and secure session management
- Email verification with a real provider, expiring one-time codes, abuse controls and persistent state
- Database-backed user data and account-level quotas
- CSRF protections for cookie-authenticated mutations
- Restrictive same-origin deployment and Content Security Policy
- Rate limiting suitable for multiple instances
- Safe error handling, monitoring, backups and recovery tests
- Automated tests for API validation, authorization, provider isolation and existing workflows
