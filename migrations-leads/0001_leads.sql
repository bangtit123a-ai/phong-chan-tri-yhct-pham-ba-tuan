-- Lead persistence for functions/api/appointments.js.
-- Apply only to the D1 database bound as LEADS_DB.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS lead_appointments (
  id TEXT PRIMARY KEY NOT NULL,
  idempotency_key_hash TEXT NOT NULL UNIQUE,
  request_hash TEXT NOT NULL,
  dedupe_hash TEXT NOT NULL,

  full_name TEXT NOT NULL,
  phone_normalized TEXT NOT NULL,
  service TEXT NOT NULL,
  requested_date TEXT,
  requested_time TEXT,
  note TEXT,

  source_path TEXT NOT NULL DEFAULT '/',
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  utm_term TEXT,
  utm_content TEXT,
  gclid TEXT,
  fbclid TEXT,

  consent_at TEXT NOT NULL,
  consent_client_at TEXT,
  consent_policy_version TEXT NOT NULL,

  status TEXT NOT NULL DEFAULT 'new'
    CHECK (status IN (
      'new', 'contacted', 'booked', 'qualified', 'attended', 'closed', 'archived'
    )),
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

  CHECK (length(id) BETWEEN 10 AND 40),
  CHECK (length(full_name) BETWEEN 2 AND 100),
  CHECK (length(phone_normalized) BETWEEN 11 AND 13),
  CHECK (length(service) BETWEEN 1 AND 120),
  CHECK (requested_date IS NULL OR length(requested_date) = 10),
  CHECK (requested_time IS NULL OR length(requested_time) <= 80),
  CHECK (note IS NULL OR length(note) <= 1800),
  CHECK (length(source_path) BETWEEN 1 AND 300),
  CHECK (length(consent_policy_version) BETWEEN 4 AND 40)
) STRICT;

CREATE INDEX IF NOT EXISTS idx_lead_appointments_phone_created
  ON lead_appointments(phone_normalized, created_at_epoch DESC);

CREATE INDEX IF NOT EXISTS idx_lead_appointments_dedupe_created
  ON lead_appointments(dedupe_hash, created_at_epoch DESC);

CREATE INDEX IF NOT EXISTS idx_lead_appointments_status_created
  ON lead_appointments(status, created_at_epoch DESC);

CREATE INDEX IF NOT EXISTS idx_lead_appointments_notification_status
  ON lead_appointments(notification_status, created_at_epoch);

CREATE INDEX IF NOT EXISTS idx_lead_appointments_retention
  ON lead_appointments(retention_delete_after);

-- A short-lived concurrency lock prevents two different idempotency keys from
-- producing duplicate appointments/Telegram messages at the same time.
CREATE TABLE IF NOT EXISTS lead_dedupe_locks (
  dedupe_hash TEXT PRIMARY KEY NOT NULL,
  appointment_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  updated_at TEXT NOT NULL
) STRICT;

CREATE INDEX IF NOT EXISTS idx_lead_dedupe_locks_expiry
  ON lead_dedupe_locks(expires_at);

-- Only a keyed HMAC of the address is retained. Raw client IP addresses are
-- never written to D1 by the appointment function.
CREATE TABLE IF NOT EXISTS lead_rate_limits (
  ip_hash TEXT NOT NULL,
  window_started_at INTEGER NOT NULL,
  request_count INTEGER NOT NULL DEFAULT 1 CHECK (request_count >= 1),
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (ip_hash, window_started_at)
) WITHOUT ROWID, STRICT;

CREATE INDEX IF NOT EXISTS idx_lead_rate_limits_expiry
  ON lead_rate_limits(expires_at);
