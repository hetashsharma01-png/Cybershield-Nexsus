import test from 'node:test';
import assert from 'node:assert/strict';
import { securityHeaders } from '../backend/security.js';

test('security headers disable framing, plugins and unsafe resource origins', () => {
  const headers = securityHeaders({ production: false });
  assert.match(headers['Content-Security-Policy'], /default-src 'self'/);
  assert.match(headers['Content-Security-Policy'], /object-src 'none'/);
  assert.match(headers['Content-Security-Policy'], /frame-ancestors 'none'/);
  assert.equal(headers['X-Frame-Options'], 'DENY');
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['Permissions-Policy'], 'camera=(), microphone=(), geolocation=(), payment=(), usb=()');
  assert.equal(headers['Strict-Transport-Security'], undefined);
});

test('production security headers enable HSTS', () => {
  const headers = securityHeaders({ production: true });
  assert.equal(headers['Strict-Transport-Security'], 'max-age=31536000; includeSubDomains');
});

test('security header extras can set response-specific cache policy', () => {
  const headers = securityHeaders({ extra: { 'Cache-Control': 'no-store' } });
  assert.equal(headers['Cache-Control'], 'no-store');
});
