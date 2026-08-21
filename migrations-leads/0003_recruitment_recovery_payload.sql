-- Persist the normalized recruitment payload so an authenticated operator can
-- recover a submission when Telegram delivery is uncertain or interrupted.
-- Nullable columns keep this additive migration compatible with rows from
-- 0002. The Function hydrates any legacy row before using it for recovery and
-- inserts every field for all new submissions.

ALTER TABLE recruitment_submissions
  ADD COLUMN full_name TEXT
    CHECK (full_name IS NULL OR length(full_name) BETWEEN 2 AND 100);

ALTER TABLE recruitment_submissions
  ADD COLUMN phone_normalized TEXT
    CHECK (phone_normalized IS NULL OR length(phone_normalized) BETWEEN 10 AND 20);

ALTER TABLE recruitment_submissions
  ADD COLUMN email TEXT
    CHECK (email IS NULL OR length(email) <= 160);

ALTER TABLE recruitment_submissions
  ADD COLUMN position TEXT
    CHECK (position IS NULL OR length(position) BETWEEN 2 AND 100);

ALTER TABLE recruitment_submissions
  ADD COLUMN experience TEXT
    CHECK (experience IS NULL OR length(experience) <= 2200);

ALTER TABLE recruitment_submissions
  ADD COLUMN source_path TEXT
    CHECK (source_path IS NULL OR length(source_path) BETWEEN 1 AND 200);
