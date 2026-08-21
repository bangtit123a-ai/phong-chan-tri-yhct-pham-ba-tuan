-- Durable idempotency/outbox state for functions/api/recruitment.js.
-- PII from the recruitment form is intentionally not stored in this table.

CREATE TABLE IF NOT EXISTS recruitment_submissions (
  application_id TEXT PRIMARY KEY NOT NULL,
  idempotency_key_hash TEXT NOT NULL UNIQUE,
  request_hash TEXT NOT NULL,

  consent_at TEXT NOT NULL,
  consent_client_at TEXT NOT NULL,
  consent_policy_version TEXT NOT NULL,

  notification_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (notification_status IN ('pending', 'sending', 'delivered', 'failed', 'uncertain')),
  notification_attempted_at TEXT,
  notification_delivered_at TEXT,
  notification_error_code TEXT,
  telegram_message_id TEXT,

  created_at TEXT NOT NULL,
  created_at_epoch INTEGER NOT NULL,
  updated_at TEXT NOT NULL,
  retention_delete_after INTEGER NOT NULL,

  CHECK (length(application_id) BETWEEN 10 AND 40),
  CHECK (length(idempotency_key_hash) = 64),
  CHECK (length(request_hash) = 64),
  CHECK (length(consent_policy_version) BETWEEN 4 AND 40)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_recruitment_notification_status
  ON recruitment_submissions(notification_status, created_at_epoch);

CREATE INDEX IF NOT EXISTS idx_recruitment_retention
  ON recruitment_submissions(retention_delete_after);
