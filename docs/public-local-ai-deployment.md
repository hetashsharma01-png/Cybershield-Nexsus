# Public CyberShield + locally hosted Ollama: secure deployment plan

## Goal

Serve the CyberShield website publicly while keeping the Ollama model on the owner's Dell laptop. Public visitors must never connect directly to port 11434 or to the laptop's LAN address.

## Request path

1. Visitor browser -> public static CyberShield site over HTTPS.
2. Browser -> public API service over HTTPS. The API validates request size, origin, abuse controls, and a Cloudflare Turnstile token (and account/session authorization when real accounts are enabled).
3. API -> Cloudflare Access-protected hostname through an outbound Cloudflare Tunnel.
4. Tunnel -> local inference gateway bound only to 127.0.0.1:8787.
5. Local gateway -> Ollama bound only to 127.0.0.1:11434.
6. Response returns through the same path.

The browser must never receive Cloudflare service-token credentials, the local gateway token, Gemini keys, or other server secrets.

## Components

- Frontend: GitHub Pages or another HTTPS static host. Static hosting serves the HTML only; it cannot implement /api routes or secure secrets.
- Public API: a small Node.js service on Render (or another managed backend host). It handles Turnstile verification, rate limits, request validation, quotas, and audit events.
- Private transport: Cloudflare Tunnel running as an outbound connector on the Dell. Protect its hostname with a Cloudflare Access Service Auth policy. Do not use a Quick Tunnel for production.
- Local inference gateway: a small service on the Dell, listening on 127.0.0.1:8787, requiring a long random bearer token, limiting models and request sizes, and forwarding only chat requests to Ollama.
- Model runtime: Ollama listening on 127.0.0.1:11434 only.

## Required secrets (create values yourself; never commit them)

Public API environment:
- ALLOWED_ORIGINS: exact HTTPS origin(s) of the published CyberShield site.
- TURNSTILE_SECRET_KEY: Cloudflare Turnstile secret key.
- LOCAL_AI_URL: the Cloudflare Access-protected inference hostname, e.g. https://ai-gateway.example.com/v1/chat.
- CLOUDFLARE_ACCESS_CLIENT_ID and CLOUDFLARE_ACCESS_CLIENT_SECRET: Cloudflare Access service-token credentials.
- LOCAL_AI_GATEWAY_TOKEN: a long random secret shared only by the API and local gateway.

Dell environment:
- LOCAL_AI_GATEWAY_TOKEN: same shared secret.
- OLLAMA_URL: http://127.0.0.1:11434.
- ALLOWED_MODELS: explicit model allowlist, initially qwen3.5:4b only if installed.

Do not paste secrets into chat, GitHub, the HTML file, or screenshots. Enter them directly into the relevant provider's secret/environment-variable settings. Rotate any secret that is accidentally exposed.

## Cloudflare setup

1. Add a domain to Cloudflare and enable HTTPS.
2. Create a named Cloudflare Tunnel on the Dell and install/run its connector as a service.
3. Add a hostname such as ai-gateway.example.com routed to http://127.0.0.1:8787.
4. Create a Cloudflare Access application for that hostname.
5. Add a Service Auth policy that permits only the Render API's service token.
6. Create a Cloudflare Access service token. Store its ID and secret only in the Render API environment.
7. Do not create a public bypass policy. Do not expose router port forwarding or bind Ollama to 0.0.0.0.

The exact domain and Cloudflare account are prerequisites. A free temporary Quick Tunnel URL is not a stable production endpoint.

## Dell local gateway requirements

- Bind the HTTP listener to 127.0.0.1, never 0.0.0.0.
- Require Authorization: Bearer <LOCAL_AI_GATEWAY_TOKEN> and compare secrets safely.
- Accept only POST /v1/chat.
- Reject malformed JSON, unknown fields where practical, oversized bodies, unsupported roles, excessive message counts, and messages over the configured length.
- Allow only explicitly configured model names.
- Call only http://127.0.0.1:11434/api/chat; never accept an Ollama URL from the request.
- Set a request timeout and a maximum output-token budget.
- Do not expose Ollama model-management endpoints, shell access, file access, or arbitrary URL fetching.
- Return generic errors to visitors; keep redacted operational logs locally.
- Apply a local concurrency cap so public traffic cannot overwhelm the laptop.

## Public API requirements

- Verify Turnstile server-side for each new anonymous session or request according to the chosen challenge policy.
- Enforce per-IP and per-session rate limits, daily quotas, body-size limits, concurrency limits, and timeouts.
- Validate the request schema on the server; do not trust model, role, user ID, or quota values supplied by the browser.
- Send Cloudflare Access service-token headers and the local gateway bearer token only from server-side code.
- Do not relay arbitrary URLs or arbitrary Ollama endpoints.
- Use HTTPS, secure headers, restrictive CORS, and structured redacted logs.
- For real accounts, use a maintained authentication provider and enforce authorization on every API request. The existing static login UI alone is not authentication.
- Keep Gemini API calls on the backend with server-side secrets.
- Do not send code from Code Studio to a shell on the laptop. Code execution requires a separate disposable sandbox with strict CPU, memory, time, filesystem, and network restrictions.

## Frontend integration

- Replace direct browser calls to http://127.0.0.1:11434 for the public deployment with POST requests to the public API.
- Add Cloudflare Turnstile to the public AI chat flow and send its short-lived token to the API.
- Keep an optional local-only mode for the owner's own browser if desired, but label it clearly and do not expose it as the public default.
- Never put service-token or gateway-token values in JavaScript.
- Display clear states: service unavailable (laptop offline), queue full, rate limit reached, and model not installed.

## Availability and operational limits

The local model is available only while the Dell is powered on, connected to the internet, Ollama is running, and the tunnel connector is healthy. Sleep, shutdown, network loss, or tunnel failure makes local AI unavailable. Do not promise 24/7 availability. Add a maintenance/offline state and a health check that reveals no secrets or model internals.

## Rollout gates

1. Create the Cloudflare domain, tunnel, Access service policy, and Turnstile widget.
2. Deploy the public API with secrets entered directly in the host dashboard.
3. Install the local gateway and tunnel connector on the Dell; verify both bind to loopback.
4. Wire the frontend to the API URL and Turnstile site key (the site key is public; the secret key is not).
5. Test unauthorized requests, invalid tokens, origin restrictions, rate limits, oversized bodies, malformed input, offline laptop, tunnel outage, and concurrent load.
6. Review the real login implementation, data storage, and code-execution design before enabling public accounts or code execution.
7. Only then enable the public AI feature for visitors.

## Security statement

No website can be guaranteed impossible to hack. This design reduces exposure by keeping Ollama private, placing a validated API in front of it, requiring service-to-service authentication across the tunnel, and applying layered abuse controls. It still requires patching, monitoring, backups, and ongoing security testing.
