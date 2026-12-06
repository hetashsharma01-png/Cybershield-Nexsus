# Security policy — CyberShield

## Scope and current deployment model

CyberShield currently contains a browser-side HTML application. A static HTML file cannot provide server-side authentication, safely store API secrets, enforce account permissions, or securely execute arbitrary code. Those controls must be implemented and tested in a separate backend before public production use.

## Reporting a vulnerability

Do not publish exploit details, private data, credentials, or API keys in public issues. Report suspected vulnerabilities privately to the repository owner through GitHub's private vulnerability reporting feature, if enabled.

## Required production controls

- Put authentication, email OTP issuance/verification, session management, Gemini calls, and all privileged operations behind a maintained backend.
- Store API keys only in server-side environment variables or a managed secret store. Never ship secrets in HTML, JavaScript, source maps, or browser storage.
- Enforce authorization on every server request; never trust a user ID, role, price, or permission supplied by the browser.
- Use HTTPS, secure HttpOnly SameSite cookies, CSRF protection for cookie-authenticated mutations, rate limits, OTP expiry and attempt limits, and generic authentication errors.
- Validate request bodies and impose size limits on the server. Encode untrusted data for its output context and avoid inserting user-controlled strings with innerHTML.
- Run user code only in a disposable, resource-limited server-side sandbox with no host secrets, restricted network access, CPU/memory/time limits, and filesystem isolation. A browser iframe is not a production code-execution boundary.
- Configure security response headers at the hosting/CDN layer: Content-Security-Policy (with nonces/hashes where possible), Strict-Transport-Security, X-Content-Type-Options: nosniff, Referrer-Policy, Permissions-Policy, and frame-ancestors via CSP.
- Keep dependencies and GitHub Actions updated, enable secret scanning and code scanning, protect the default branch, require review for production changes, and keep backups.
- Test authentication, authorization, XSS, CSRF, injection, rate limiting, session expiry, and sandbox isolation before release.

## Known limitations to resolve

- GitHub Pages serves static files and does not run the app's /api/... endpoints.
- The browser app's code editor/preview must not be treated as a secure server-side execution environment.
- Local Ollama access is local to each visitor's own device; do not expose the Ollama port to the public internet.
- A static HTML file cannot make a site impossible to hack. Security is layered and requires ongoing maintenance and testing.