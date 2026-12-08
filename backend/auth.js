import { Pool } from 'pg';
import {
  createHash, createHmac, randomBytes, randomInt, scrypt as scryptCallback,
  timingSafeEqual
} from 'node:crypto';
import { promisify } from 'node:util';

const scrypt = promisify(scryptCallback);
const DATABASE_URL = process.env.DATABASE_URL || '';
const SESSION_SECRET = process.env.SESSION_SECRET || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const EMAIL_FROM = process.env.EMAIL_FROM || '';
const SECURE_COOKIE = process.env.NODE_ENV === 'production';
const SESSION_COOKIE = SECURE_COOKIE ? '__Host-cs_session' : 'cs_session';
const CSRF_COOKIE = SECURE_COOKIE ? '__Host-cs_csrf' : 'cs_csrf';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
let rateLimitOps = 0;
// The CyberShield schema is isolated from every other project sharing this PostgreSQL instance.
const pool = DATABASE_URL ? new Pool({ connectionString: DATABASE_URL, options: '-c search_path=cybershield', max: 5, idleTimeoutMillis: 30000, connectionTimeoutMillis: 5000 }) : null;

function digest(value) { return createHash('sha256').update(value).digest('hex'); }
function keyedDigest(value) { return createHmac('sha256', SESSION_SECRET).update(value).digest('hex'); }
function codeDigest(email, code) { return keyedDigest(email + ':' + code); }
function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !/^[a-f0-9]{64}$/i.test(a) || !/^[a-f0-9]{64}$/i.test(b)) return false;
  return timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
}
function cookieOptions(httpOnly = true) {
  return 'Path=/; SameSite=Strict; Max-Age=' + Math.floor(SESSION_TTL_MS / 1000) +
    (SECURE_COOKIE ? '; Secure' : '') + (httpOnly ? '; HttpOnly' : '');
}
function appendCookies(res, values) {
  const existing = res.getHeader('Set-Cookie');
  res.setHeader('Set-Cookie', [...(Array.isArray(existing) ? existing : existing ? [existing] : []), ...values]);
}
function setSessionCookies(res, session, csrf) {
  appendCookies(res, [SESSION_COOKIE + '=' + session + '; ' + cookieOptions(true), CSRF_COOKIE + '=' + csrf + '; ' + cookieOptions(false)]);
}
function clearSessionCookies(res) {
  const flags = 'Path=/; SameSite=Strict; Max-Age=0' + (SECURE_COOKIE ? '; Secure' : '');
  appendCookies(res, [SESSION_COOKIE + '=; ' + flags + '; HttpOnly', CSRF_COOKIE + '=; ' + flags]);
}
function cookies(req) {
  const out = {};
  for (const part of String(req.headers.cookie || '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0) {
      const key = part.slice(0, i).trim();
      try { out[key] = decodeURIComponent(part.slice(i + 1).trim()); }
      catch { /* Ignore malformed cookies instead of failing the entire request. */ }
    }
  }
  return out;
}
function sendJson(res, status, body) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' });
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  let size = 0; const chunks = [];
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8 * 1024) throw Object.assign(new Error('Request is too large.'), { status: 413 });
    chunks.push(chunk);
  }
  let body;
  try { body = JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Request must be valid JSON.'), { status: 400 }); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw Object.assign(new Error('Invalid request.'), { status: 400 });
  return body;
}
function normalizedEmail(value) {
  if (typeof value !== 'string') throw Object.assign(new Error('Enter a valid email address.'), { status: 400 });
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw Object.assign(new Error('Enter a valid email address.'), { status: 400 });
  return email;
}
function requirePassword(value) {
  if (typeof value !== 'string' || value.length < 12 || value.length > 128) throw Object.assign(new Error('Use a password between 12 and 128 characters.'), { status: 400 });
  return value;
}
function requireConfig() {
  if (!pool || SESSION_SECRET.length < 32) throw Object.assign(new Error('Account services are not configured on this server.'), { status: 503 });
}
function requireEmailConfig() {
  if (!RESEND_API_KEY || !EMAIL_FROM) throw Object.assign(new Error('Email delivery is not configured on this server.'), { status: 503 });
}
function checkOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) {
    if (req.method !== 'GET' && req.method !== 'HEAD') throw Object.assign(new Error('A valid same-site request origin is required.'), { status: 403 });
    return;
  }
  const allowed = (process.env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean);
  const host = req.headers.host;
  const proto = String(req.headers['x-forwarded-proto'] || 'https').split(',')[0].trim();
  const expected = host ? proto + '://' + host : '';
  const originAllowed = allowed.length ? allowed.includes(origin) : origin === expected;
  if (!originAllowed) throw Object.assign(new Error('Request origin is not allowed.'), { status: 403 });
}
async function limit(key, maximum, seconds) {
  const bucketKey = keyedDigest(key);
  const result = await pool.query(
    'INSERT INTO cybershield.auth_rate_limits (bucket_key, window_started_at, request_count) VALUES ($1, now(), 1) ' +
    'ON CONFLICT (bucket_key) DO UPDATE SET request_count = CASE WHEN auth_rate_limits.window_started_at <= now() - make_interval(secs => $2::double precision) THEN 1 ELSE auth_rate_limits.request_count + 1 END, ' +
    'window_started_at = CASE WHEN auth_rate_limits.window_started_at <= now() - make_interval(secs => $2::double precision) THEN now() ELSE auth_rate_limits.window_started_at END RETURNING request_count',
    [bucketKey, seconds]
  );
  if (++rateLimitOps % 500 === 0) await pool.query("DELETE FROM cybershield.auth_rate_limits WHERE window_started_at < now() - interval '2 days'");
  return Number(result.rows[0].request_count) <= maximum;
}
async function consumeProviderCall(userId, globalMaximum, userMaximum) {
  requireConfig();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('INSERT INTO cybershield.provider_usage_daily (usage_date, calls) VALUES (CURRENT_DATE, 0) ON CONFLICT (usage_date) DO NOTHING');
    await client.query('INSERT INTO cybershield.provider_usage_users (user_id, usage_date, calls) VALUES ($1, CURRENT_DATE, 0) ON CONFLICT (user_id, usage_date) DO NOTHING', [userId]);
    const global = await client.query('SELECT calls FROM cybershield.provider_usage_daily WHERE usage_date = CURRENT_DATE FOR UPDATE');
    const user = await client.query('SELECT calls FROM cybershield.provider_usage_users WHERE user_id = $1 AND usage_date = CURRENT_DATE FOR UPDATE', [userId]);
    if (Number(global.rows[0]?.calls || 0) >= globalMaximum || Number(user.rows[0]?.calls || 0) >= userMaximum) {
      await client.query('ROLLBACK');
      return false;
    }
    await client.query('UPDATE cybershield.provider_usage_daily SET calls = calls + 1 WHERE usage_date = CURRENT_DATE');
    await client.query('UPDATE cybershield.provider_usage_users SET calls = calls + 1 WHERE user_id = $1 AND usage_date = CURRENT_DATE', [userId]);
    await client.query('COMMIT');
    return true;
  } catch (error) {
    try { await client.query('ROLLBACK'); } catch {}
    throw error;
  } finally { client.release(); }
}
async function sendVerificationEmail(email, code) {
  requireEmailConfig();
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: EMAIL_FROM, to: [email], subject: 'Your CyberShield verification code',
      text: 'Your CyberShield verification code is ' + code + '. It expires in 10 minutes. If you did not request this, ignore this email.',
      html: '<p>Your CyberShield verification code is:</p><p style="font-size:28px;font-weight:700;letter-spacing:6px">' + code + '</p><p>It expires in 10 minutes. If you did not request this, ignore this email.</p>'
    }),
    signal: AbortSignal.timeout(12000)
  });
  if (!response.ok) throw Object.assign(new Error('Email delivery is temporarily unavailable. Please try again later.'), { status: 503 });
}
async function createPasswordHash(password) {
  const salt = randomBytes(16).toString('hex');
  const derived = await scrypt(password, salt, 64);
  return 'scrypt$' + salt + '$' + Buffer.from(derived).toString('hex');
}
async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt' || !/^[a-f0-9]{32}$/.test(parts[1]) || !/^[a-f0-9]{128}$/.test(parts[2])) return false;
  const derived = Buffer.from(await scrypt(password, parts[1], 64));
  return timingSafeEqual(derived, Buffer.from(parts[2], 'hex'));
}
async function createSession(userId, res) {
  const sessionToken = randomBytes(32).toString('base64url');
  const csrfToken = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await pool.query('INSERT INTO cybershield.auth_sessions (user_id, token_hash, csrf_hash, expires_at) VALUES ($1, $2, $3, $4)', [userId, digest(sessionToken), digest(csrfToken), expiresAt]);
  setSessionCookies(res, sessionToken, csrfToken);
  return csrfToken;
}
async function getSession(req) {
  const jar = cookies(req); const token = jar[SESSION_COOKIE];
  if (!token || token.length > 100) return null;
  const result = await pool.query('SELECT s.user_id, s.csrf_hash, u.email, u.created_at FROM cybershield.auth_sessions s JOIN cybershield.users u ON u.id = s.user_id WHERE s.token_hash = $1 AND s.expires_at > now()', [digest(token)]);
  if (!result.rowCount) return null;
  return { ...result.rows[0], csrfCookie: jar[CSRF_COOKIE] || '' };
}
async function requireCsrf(req, session) {
  const header = req.headers['x-csrf-token'];
  if (typeof header !== 'string' || !session.csrfCookie || header !== session.csrfCookie || !safeEqualHex(session.csrf_hash, digest(header))) {
    throw Object.assign(new Error('Security token missing or expired. Refresh the page and try again.'), { status: 403 });
  }
}
async function handle(req, res, url) {
  const route = url.pathname;
  if (!route.startsWith('/api/auth/')) return false;
  try {
    checkOrigin(req);
    if (req.method === 'GET' && route === '/api/auth/me') {
      requireConfig();
      const session = await getSession(req);
      if (!session) { clearSessionCookies(res); return sendJson(res, 200, { authenticated: false }); }
      return sendJson(res, 200, { authenticated: true, user: { email: session.email, createdAt: session.created_at }, csrfToken: session.csrfCookie });
    }
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'Method not allowed.' });
    if (!/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '')) return sendJson(res, 415, { error: 'Content-Type must be application/json.' });
    requireConfig();
    const body = await readBody(req);
    const ip = req.socket.remoteAddress || 'unknown';

    if (route === '/api/auth/send-code') {
      const email = normalizedEmail(body.email);
      if (!await limit('send-ip:' + ip, 5, 3600) || !await limit('send-email:' + email, 3, 3600)) return sendJson(res, 429, { error: 'Too many verification requests. Try again later.' });
      const code = String(randomInt(100000, 1000000));
      await sendVerificationEmail(email, code);
      await pool.query('INSERT INTO cybershield.email_verifications (email, code_hash, expires_at, attempts, verified_at, created_at) VALUES ($1, $2, now() + make_interval(mins => 10), 0, NULL, now()) ON CONFLICT (email) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at, attempts = 0, verified_at = NULL, created_at = now()', [email, codeDigest(email, code)]);
      return sendJson(res, 200, { sent: true, message: 'If the address can receive mail, a verification code has been sent.' });
    }

    if (route === '/api/auth/verify-code') {
      const email = normalizedEmail(body.email); const code = typeof body.code === 'string' ? body.code.trim() : '';
      if (!/^\d{6}$/.test(code)) return sendJson(res, 400, { verified: false, error: 'Enter the six-digit code.' });
      if (!await limit('verify-ip:' + ip, 15, 600) || !await limit('verify-email:' + email, 8, 600)) return sendJson(res, 429, { verified: false, error: 'Too many attempts. Request a new code later.' });
      const expectedCodeHash = codeDigest(email, code);
      const verified = await pool.query(
        'UPDATE cybershield.email_verifications SET attempts = attempts + 1, verified_at = now(), code_hash = $3 ' +
        'WHERE email = $1 AND code_hash = $2 AND attempts < 5 AND expires_at > now() AND verified_at IS NULL RETURNING email',
        [email, expectedCodeHash, keyedDigest('verified:' + email)]
      );
      if (!verified.rowCount) {
        await pool.query(
          'UPDATE cybershield.email_verifications SET attempts = attempts + 1 WHERE email = $1 AND attempts < 5 AND expires_at > now() AND verified_at IS NULL',
          [email]
        );
        return sendJson(res, 400, { verified: false, error: 'Code is invalid or expired. Request a new one.' });
      }
      return sendJson(res, 200, { verified: true });
    }

    if (route === '/api/auth/register') {
      const email = normalizedEmail(body.email); const password = requirePassword(body.password);
      if (!await limit('register-ip:' + ip, 5, 3600)) return sendJson(res, 429, { error: 'Too many account attempts. Try again later.' });
      const verified = await pool.query('SELECT 1 FROM cybershield.email_verifications WHERE email = $1 AND verified_at > now() - make_interval(mins => 30)', [email]);
      if (!verified.rowCount) return sendJson(res, 403, { error: 'Verify control of this email address before creating an account.' });
      const passwordHash = await createPasswordHash(password);
      let user;
      try {
        const result = await pool.query('INSERT INTO cybershield.users (email, password_hash, email_verified_at) VALUES ($1, $2, now()) RETURNING id, email, created_at', [email, passwordHash]);
        user = result.rows[0];
      } catch (error) {
        if (error.code === '23505') return sendJson(res, 409, { error: 'An account already exists for this email. Sign in instead.' });
        throw error;
      }
      await pool.query('UPDATE cybershield.email_verifications SET verified_at = now() - make_interval(mins => 31) WHERE email = $1', [email]);
      const csrfToken = await createSession(user.id, res);
      return sendJson(res, 201, { authenticated: true, user: { email: user.email, createdAt: user.created_at }, csrfToken });
    }

    if (route === '/api/auth/login') {
      const email = normalizedEmail(body.email); const password = requirePassword(body.password);
      if (!await limit('login-ip:' + ip, 10, 900) || !await limit('login-email:' + email, 8, 900)) return sendJson(res, 429, { error: 'Too many sign-in attempts. Try again later.' });
      const result = await pool.query('SELECT id, email, password_hash, created_at FROM cybershield.users WHERE email = $1', [email]);
      const user = result.rows[0];
      // Perform a comparable password-hash operation for unknown emails to reduce account enumeration by timing.
      const valid = user
        ? await verifyPassword(password, user.password_hash)
        : (await scrypt(password, '00000000000000000000000000000000', 64), false);
      if (!valid) return sendJson(res, 401, { error: 'Email or password is incorrect.' });
      const csrfToken = await createSession(user.id, res);
      return sendJson(res, 200, { authenticated: true, user: { email: user.email, createdAt: user.created_at }, csrfToken });
    }

    if (route === '/api/auth/logout') {
      const session = await getSession(req);
      if (!session) { clearSessionCookies(res); return sendJson(res, 200, { authenticated: false }); }
      await requireCsrf(req, session);
      const jar = cookies(req);
      await pool.query('DELETE FROM cybershield.auth_sessions WHERE token_hash = $1', [digest(jar[SESSION_COOKIE])]);
      clearSessionCookies(res);
      return sendJson(res, 200, { authenticated: false });
    }
    return sendJson(res, 404, { error: 'Not found.' });
  } catch (error) {
    return sendJson(res, error.status || 500, { error: error.status ? error.message : 'Account service temporarily unavailable.' });
  }
}
export function createAuthService() {
  return {
    handle,
    async authorizeAi(req) {
      checkOrigin(req);
      requireConfig();
      const session = await getSession(req);
      if (!session) throw Object.assign(new Error('Sign in to use CyberShield AI services.'), { status: 401 });
      if (!await limit('ai-ip:' + (req.socket.remoteAddress || 'unknown'), 30, 60)) {
        throw Object.assign(new Error('Too many AI requests from this network. Wait a minute and try again.'), { status: 429 });
      }
      if (!await limit('ai-user:' + session.user_id, 10, 60)) {
        throw Object.assign(new Error('AI request limit reached for this account. Wait a minute and try again.'), { status: 429 });
      }
      if (!await limit('ai-day:' + session.user_id, 20, 86400)) {
        throw Object.assign(new Error('Daily AI allowance reached for this account. Try again tomorrow.'), { status: 429 });
      }
      return { userId: session.user_id };
    },
    async authorizeTeam(userId) {
      return limit('ai-team:' + userId, 3, 60);
    },
    async consumeProviderCall(userId, globalMaximum, userMaximum) {
      return consumeProviderCall(userId, globalMaximum, userMaximum);
    },
    async health() {
      if (!pool || SESSION_SECRET.length < 32) return { configured: false, database: false };
      try { await pool.query('SELECT 1 FROM cybershield.provider_usage_daily LIMIT 1'); await pool.query('SELECT 1 FROM cybershield.provider_usage_users LIMIT 1'); return { configured: true, database: true }; }
      catch { return { configured: true, database: false }; }
    }
  };
}
