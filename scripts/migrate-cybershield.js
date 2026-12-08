import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

// This runner is deliberately opt-in and pinned to the already-approved database.
// It never accepts a database name, schema name, or migration path from CLI input.
const EXPECTED_DATABASE = process.env.CYBERSHIELD_EXPECTED_DATABASE;
const MIGRATIONS = [
  { version: '001_auth', url: new URL('../database/migrations/001_auth.sql', import.meta.url) },
  { version: '002_usage_budgets', url: new URL('../database/migrations/002_usage_budgets.sql', import.meta.url) }
];

if (process.env.CYBERSHIELD_MIGRATE !== 'YES') {
  console.error('Refusing to run: set CYBERSHIELD_MIGRATE=YES only when you intentionally approve this migration.');
  process.exitCode = 1;
} else if (!process.env.DATABASE_URL) {
  console.error('Refusing to run: DATABASE_URL is not configured.');
  process.exitCode = 1;
} else if (!EXPECTED_DATABASE) {
  console.error('Refusing to run: set CYBERSHIELD_EXPECTED_DATABASE to the exact verified database name.');
  process.exitCode = 1;
} else {
  const { Pool } = await import('pg');
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 1,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 1000
  });
  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');
    await client.query("SELECT pg_advisory_xact_lock(hashtext('cybershield:migrations'))");
    const identity = await client.query('SELECT current_database() AS database_name');
    const actualDatabase = identity.rows[0]?.database_name;
    if (actualDatabase !== EXPECTED_DATABASE) {
      throw new Error('Connected database does not match the approved CyberShield database target.');
    }
    await client.query('CREATE SCHEMA IF NOT EXISTS cybershield');
    await client.query(
      'CREATE TABLE IF NOT EXISTS cybershield.schema_migrations (' +
      'version VARCHAR(80) PRIMARY KEY, checksum VARCHAR(64) NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())'
    );
    for (const migration of MIGRATIONS) {
      const sql = await readFile(migration.url, 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');
      const existing = await client.query(
        'SELECT checksum FROM cybershield.schema_migrations WHERE version = $1',
        [migration.version]
      );
      if (existing.rowCount) {
        if (existing.rows[0].checksum !== checksum) {
          throw new Error('The recorded migration checksum differs for ' + migration.version + '; refusing to change an applied migration.');
        }
        console.log(migration.version + ' already applied; no changes needed.');
        continue;
      }
      await client.query(sql);
      await client.query(
        'INSERT INTO cybershield.schema_migrations (version, checksum) VALUES ($1, $2)',
        [migration.version, checksum]
      );
      console.log('Applied ' + migration.version + '.');
    }
    await client.query('COMMIT');
  } catch (error) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch {}
    }
    console.error('CyberShield migration failed; the transaction was rolled back. Error code:', error.code || 'not_available');
    process.exitCode = 1;
  } finally {
    if (client) client.release();
    await pool.end();
  }
}
