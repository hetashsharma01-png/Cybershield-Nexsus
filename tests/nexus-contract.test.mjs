import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';

const server = await readFile(new URL('../server.js', import.meta.url), 'utf8');
const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');

test('server includes the Nexus orchestration route', () => {
  assert.ok(server.includes('runNexusOrchestration'));
  assert.ok(server.includes("body.task === 'orchestrate'"));
});

test('Nexus orchestrator uses fixed roles and two specialists', () => {
  assert.ok(server.includes('Object.prototype.hasOwnProperty.call(roles, role)'));
  assert.ok(server.includes('const roles = chooseAgentTeam(mode, question)'));
  assert.ok(server.includes('Nexus Coordinator'));
});

test('team mode is validated and has a separate limiter', () => {
  assert.ok(server.includes("'auto', 'security', 'code', 'learning', 'project'"));
  assert.ok(server.includes('authService.authorizeTeam(account.userId)'));
  assert.ok(server.includes('authService.consumeProviderCall(userId, GLOBAL_DAILY_CALL_CAP, 60)'));
});

test('frontend exposes the coordinator and calls orchestrate', () => {
  assert.ok(html.includes('id="nexusCoordinator"'));
  assert.ok(app.includes("task:'orchestrate'"));
  assert.ok(app.includes('answer.textContent=data.text'));
});

test('all 13 original CyberShield views remain present', () => {
  for (const view of ['home','password','links','hash','quiz','learn','labs','progress','ai','workspace','tools','login','tests']) {
    assert.ok(html.includes('data-view="' + view + '"'), 'missing view: ' + view);
  }
});

test('frontend does not call the external Piston execution API', () => {
  assert.ok(!html.includes('emkc.org/api/v2/piston/execute'));
});

test('frontend loads its script from a same-origin external asset', () => {
  assert.ok(html.includes('<script src="/app.js" defer></script>'));
  assert.ok(!html.includes('<script>'));
});

test('account backend includes secure verification, password hashing and sessions', async () => {
  const auth = await readFile(new URL('../backend/auth.js', import.meta.url), 'utf8');
  const schema = await readFile(new URL('../database/migrations/001_auth.sql', import.meta.url), 'utf8');
  assert.ok(auth.includes("'/api/auth/send-code'"));
  assert.ok(auth.includes("'/api/auth/verify-code'"));
  assert.ok(auth.includes("'/api/auth/register'"));
  assert.ok(auth.includes("'/api/auth/login'"));
  assert.ok(auth.includes("'/api/auth/logout'"));
  assert.ok(auth.includes('scrypt'));
  assert.ok(auth.includes('Ignore malformed cookies'));
  assert.ok(auth.includes('comparable password-hash operation for unknown emails'));
  assert.ok(auth.includes('HttpOnly'));
  assert.ok(auth.includes("req.headers['x-csrf-token']"));
  assert.ok(auth.includes('RESEND_API_KEY'));
  assert.ok(auth.includes("search_path=cybershield'"));
  assert.ok(!auth.includes('search_path=cybershield,public'));
  assert.ok(auth.includes('FROM cybershield.users'));
  assert.ok(auth.includes('INTO cybershield.auth_sessions'));
  assert.ok(auth.includes('FROM cybershield.email_verifications'));
  assert.ok(auth.includes('INTO cybershield.auth_rate_limits'));
  assert.ok(!/\b(?:INSERT INTO|UPDATE|FROM|JOIN|DELETE FROM) (?:users|auth_sessions|email_verifications|auth_rate_limits)\b/.test(auth));
  assert.ok(auth.includes('async authorizeAi(req)'));
  assert.ok(auth.includes("limit('ai-user:' + session.user_id, 10, 60)"));
  assert.ok(auth.includes("limit('ai-day:' + session.user_id, 20, 86400)"));
  assert.ok(auth.includes('async function consumeProviderCall'));
  assert.ok(auth.includes('provider_usage_daily'));
  assert.ok(auth.includes('provider_usage_users'));
  assert.ok(auth.includes("limit('ai-team:' + userId, 3, 60)"));
  assert.ok(schema.includes('CREATE TABLE IF NOT EXISTS cybershield.users'));
  assert.ok(schema.includes('CREATE TABLE IF NOT EXISTS cybershield.auth_sessions'));
  assert.ok(schema.includes('CREATE TABLE IF NOT EXISTS cybershield.email_verifications'));
  assert.ok(schema.includes('CREATE TABLE IF NOT EXISTS cybershield.auth_rate_limits'));
  const usageSchema = await readFile(new URL('../database/migrations/002_usage_budgets.sql', import.meta.url), 'utf8');
  assert.ok(usageSchema.includes('CREATE TABLE IF NOT EXISTS cybershield.provider_usage_daily'));
  assert.ok(usageSchema.includes('CREATE TABLE IF NOT EXISTS cybershield.provider_usage_users'));
  assert.ok(!/\\b(?:CREATE TABLE|ALTER TABLE|DROP TABLE) (?!IF NOT EXISTS cybershield\\.)/.test(schema));
  assert.ok(!schema.includes('CREATE TABLE IF NOT EXISTS public.'));
  assert.ok(!schema.includes('DROP SCHEMA'));
});

test('account UI supports registration, sign-in and sign-out', () => {
  assert.ok(html.includes('id="accountLogout"'));
  assert.ok(app.includes("'/api/auth/register'"));
  assert.ok(app.includes("'/api/auth/login'"));
  assert.ok(app.includes("'/api/auth/logout'"));
  assert.ok(app.includes("'/api/auth/me'"));
});

test('database migration runner is opt-in, target-pinned and transactional', async () => {
  const runner = await readFile(new URL('../scripts/migrate-cybershield.js', import.meta.url), 'utf8');
  assert.ok(runner.includes("process.env.CYBERSHIELD_MIGRATE !== 'YES'"));
  assert.ok(runner.includes('002_usage_budgets'));
  assert.ok(runner.includes('process.env.CYBERSHIELD_EXPECTED_DATABASE'));
  assert.ok(runner.includes("actualDatabase !== EXPECTED_DATABASE"));
  assert.ok(runner.includes("pg_advisory_xact_lock"));
  assert.ok(runner.includes("CREATE TABLE IF NOT EXISTS cybershield.schema_migrations"));
  assert.ok(runner.includes("await client.query('ROLLBACK')"));
  assert.ok(runner.includes("await client.query('COMMIT')"));
  assert.ok(!runner.includes('process.env.MIGRATION_FILE'));
});

test('migration runner refuses to connect unless explicitly enabled', () => {
  const result = spawnSync(process.execPath, ['scripts/migrate-cybershield.js'], {
    cwd: new URL('..', import.meta.url),
    encoding: 'utf8',
    env: { ...process.env, CYBERSHIELD_MIGRATE: '', DATABASE_URL: '' }
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Refusing to run/);
  assert.doesNotMatch(result.stderr, /ECONNREFUSED|ENOTFOUND|password authentication failed/i);
});


test('frontend script is external and CSP does not permit inline scripts', async () => {
  const security = await readFile(new URL('../backend/security.js', import.meta.url), 'utf8');
  assert.ok(html.includes('<script src="/app.js" defer></script>'));
  assert.ok(!html.includes('<script>'));
  assert.ok(!security.includes("'unsafe-inline' 'wasm-unsafe-eval'"));
  const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');
  assert.ok(app.length > 1000);
});

test('provider budgets are applied to every Gemini call and readiness checks the new schema', () => {
  assert.ok(server.includes('GLOBAL_GEMINI_CALLS_PER_DAY'));
  assert.ok(server.includes('authService.consumeProviderCall(userId, GLOBAL_DAILY_CALL_CAP, 60)'));
  assert.ok(server.includes('return json(res, ready ? 200 : 503'));
});
