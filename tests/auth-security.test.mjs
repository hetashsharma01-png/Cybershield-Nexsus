import test from 'node:test';
import assert from 'node:assert/strict';
import { createAuthService } from '../backend/auth.js';

function mockRequest({ method = 'POST', origin, host = 'cybershield.test', path = '/api/auth/login' } = {}) {
  const headers = { host, 'x-forwarded-proto': 'https' };
  if (origin !== undefined) headers.origin = origin;
  return {
    method,
    headers,
    socket: { remoteAddress: '127.0.0.1' },
    async *[Symbol.asyncIterator]() {}
  };
}

function mockResponse() {
  return {
    status: 0,
    headers: {},
    body: '',
    writeHead(status, headers = {}) { this.status = status; Object.assign(this.headers, headers); },
    setHeader(name, value) { this.headers[name] = value; },
    getHeader(name) { return this.headers[name]; },
    end(body = '') { this.body = String(body); }
  };
}

test('auth rejects a cross-origin login before touching database configuration', async () => {
  const service = createAuthService();
  const req = mockRequest({ origin: 'https://attacker.example' });
  const res = mockResponse();
  await service.handle(req, res, new URL('https://cybershield.test/api/auth/login'));
  assert.equal(res.status, 403);
  assert.match(JSON.parse(res.body).error, /origin/i);
});

test('auth rejects state-changing requests without an Origin header', async () => {
  const service = createAuthService();
  const req = mockRequest();
  const res = mockResponse();
  await service.handle(req, res, new URL('https://cybershield.test/api/auth/register'));
  assert.equal(res.status, 403);
  assert.match(JSON.parse(res.body).error, /origin/i);
});

test('AI authorization rejects cross-origin requests before checking database configuration', async () => {
  const service = createAuthService();
  await assert.rejects(
    service.authorizeAi(mockRequest({ origin: 'https://attacker.example', path: '/api/gemini' })),
    error => error.status === 403 && /origin/i.test(error.message)
  );
});

test('auth rejects non-JSON account mutations before database configuration is required', async () => {
  const service = createAuthService();
  const req = mockRequest({ origin: 'https://cybershield.test' });
  req.headers['content-type'] = 'text/plain';
  const res = mockResponse();
  await service.handle(req, res, new URL('https://cybershield.test/api/auth/login'));
  assert.equal(res.status, 415);
  assert.ok(JSON.parse(res.body).error.includes('application/json'));
});

test('auth rejects malformed JSON with a controlled client error', async () => {
  const service = createAuthService();
  const req = mockRequest({ origin: 'https://cybershield.test' });
  req.headers['content-type'] = 'application/json';
  req[Symbol.asyncIterator] = async function* () { yield Buffer.from('{broken'); };
  const res = mockResponse();
  await service.handle(req, res, new URL('https://cybershield.test/api/auth/login'));
  assert.equal(res.status, 503);
});
