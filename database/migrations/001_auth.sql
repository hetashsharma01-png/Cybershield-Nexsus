-- CyberShield-owned namespace; existing public tables are not modified.
CREATE SCHEMA IF NOT EXISTS cybershield;

CREATE TABLE IF NOT EXISTS cybershield.users (
  id BIGSERIAL PRIMARY KEY,
  email VARCHAR(254) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  email_verified_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cybershield.auth_sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES cybershield.users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  csrf_hash VARCHAR(64) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS auth_sessions_user_id_idx ON cybershield.auth_sessions(user_id);
CREATE INDEX IF NOT EXISTS auth_sessions_expires_at_idx ON cybershield.auth_sessions(expires_at);

CREATE TABLE IF NOT EXISTS cybershield.email_verifications (
  email VARCHAR(254) PRIMARY KEY,
  code_hash VARCHAR(64) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0 AND attempts <= 5),
  verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS email_verifications_expires_at_idx ON cybershield.email_verifications(expires_at);

CREATE TABLE IF NOT EXISTS cybershield.auth_rate_limits (
  bucket_key VARCHAR(64) PRIMARY KEY,
  window_started_at TIMESTAMPTZ NOT NULL,
  request_count INTEGER NOT NULL CHECK (request_count >= 0)
);

-- Optional cleanup statements for a trusted scheduled maintenance job:
-- DELETE FROM cybershield.auth_sessions WHERE expires_at < now();
-- DELETE FROM cybershield.email_verifications WHERE expires_at < now() - interval '1 day';
-- DELETE FROM cybershield.auth_rate_limits WHERE window_started_at < now() - interval '2 days';
