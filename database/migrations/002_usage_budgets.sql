-- Shared provider-call budget: every upstream Gemini request is counted,
-- including each specialist and synthesis call in a Nexus orchestration.
CREATE TABLE IF NOT EXISTS cybershield.provider_usage_daily (
  usage_date DATE PRIMARY KEY,
  calls INTEGER NOT NULL DEFAULT 0 CHECK (calls >= 0)
);

CREATE TABLE IF NOT EXISTS cybershield.provider_usage_users (
  user_id BIGINT NOT NULL REFERENCES cybershield.users(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL,
  calls INTEGER NOT NULL DEFAULT 0 CHECK (calls >= 0),
  PRIMARY KEY (user_id, usage_date)
);

CREATE INDEX IF NOT EXISTS provider_usage_users_date_idx
  ON cybershield.provider_usage_users(usage_date);

-- Retention: a trusted maintenance job may delete rows older than 35 days.
-- DELETE FROM cybershield.provider_usage_daily WHERE usage_date < CURRENT_DATE - 35;
-- DELETE FROM cybershield.provider_usage_users WHERE usage_date < CURRENT_DATE - 35;
