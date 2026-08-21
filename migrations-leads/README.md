# Lead form storage

This directory belongs to the Cloudflare D1 database bound to the Pages Function
as `LEADS_DB`. It is intentionally separate from the existing article-view
migrations, which target another database.

## Required bindings and secrets

- D1 binding: `LEADS_DB`
- Pages secret: `LEADS_HASH_SECRET` (a random value used as an HMAC key)
- Pages secret: `TURNSTILE_SECRET`
- Existing Pages secrets: `TELEGRAM_BOT_TOKEN`,
  `TELEGRAM_RECRUITMENT_BOT_TOKEN`, and `TELEGRAM_CHAT_ID`

The endpoint fails closed with HTTP 503 when the D1 binding, schema, hash key,
Turnstile secret, or Telegram configuration is missing. Never expose these
values to browser code. Generate `LEADS_HASH_SECRET` with a cryptographically
secure password generator and keep it stable; rotating it changes all future
idempotency/dedupe/IP hashes.

Apply all migrations to the D1 database `phong-chan-tri-leads` before deploying
the Functions. `0001_leads.sql` creates the appointment/rate-limit baseline;
`0002_recruitment_idempotency.sql` adds recruitment idempotency state; and
`0003_recruitment_recovery_payload.sql` adds the recoverable normalized payload.
Migration `0003` is required before deploying the current recruitment endpoint.
The Wrangler D1 entry must use binding `LEADS_DB` and
`migrations_dir = "./migrations-leads"`:

```text
npx wrangler d1 migrations apply LEADS_DB --remote --config wrangler.toml
```

## Request contract

`POST /api/appointments` remains same-origin JSON. In addition to the existing
appointment fields, the browser sends:

- `Idempotency-Key` header and the matching `idempotencyKey` body field (UUID)
- `turnstileToken` from a Turnstile widget configured with action `appointment`
- required `privacyConsentAt` (ISO timestamp no more than 24 hours old, with up
  to five minutes of clock-skew tolerance) and the currently supported
  `privacyPolicyVersion` value `2026-08-21`
- `attribution`, limited to `utm_source`, `utm_medium`, `utm_campaign`,
  `utm_term`, `utm_content`, `gclid`, and `fbclid`

Turnstile is accepted only for the canonical domain, `www`, the production
project Pages hostname, and its project preview subdomains. The result hostname
must also match the hostname serving the API request.

The API rejects missing, stale, future, malformed, or unknown consent policy
metadata with HTTP 422. `privacyConsentAt` is retained for audit but deliberately
excluded from the logical request hash, so a safe retry with the same
idempotency key may supply a fresh timestamp without producing a conflict.

`POST /api/recruitment` uses the same same-origin JSON, matching UUID
`Idempotency-Key` header/body, and consent metadata rules. Its Turnstile widget
must use action `recruitment`. The logical recruitment request comprises the
normalized name, phone, email, position, experience, and policy version; the
client consent timestamp is deliberately excluded so a retry may refresh it.

## Delivery ordering and recovery

The endpoint writes the appointment first, atomically claims its notification
state, then calls Telegram. It returns success only after D1 records Telegram as
delivered. Repeated requests with the same idempotency key, or the same
phone/service/date/time inside 15 minutes, reuse the original appointment and
do not send a second delivered notification.

If Telegram explicitly rejects a message, the row is marked `failed` and a
retry with the same request may safely try again. If the network result is
ambiguous, the row is marked `uncertain`; automatic retries do not resend it,
because Telegram does not offer an idempotency key. Review `uncertain` and
long-lived `sending` rows using authenticated Cloudflare/D1 operational access.
There is deliberately no public admin/listing endpoint.

Recruitment follows the same notification state machine. A matching delivered
request returns its original `applicationId` with `duplicate: true`; a matching
`sending` or `uncertain` request returns HTTP 202 with `pending: true` and does
not send again. A reused key with different logical data returns HTTP 409. An
explicit Telegram rejection is marked `failed`, returns `pending: false`, and
may be retried with the same key. Before Telegram is called, recruitment D1
stores the normalized name, phone, email, position, experience, and source path,
along with keyed HMACs, consent audit fields, and delivery metadata. Delivery
hydrates its message from this stored snapshot rather than a replay payload.
This makes newly created `uncertain` or interrupted rows recoverable through
authenticated D1 operational access without exposing a public listing endpoint.
Rows created while only migration `0002` was active have nullable recovery
columns and can only be hydrated when the same logical request is replayed;
missing applicant data cannot be reconstructed from the stored HMACs alone.

## Retention operations

`retention_delete_after` defaults to 365 days after receipt. After each request
that reaches the configured D1 service, the Function queues the following
cleanup through `context.waitUntil`; failures are caught and written as
structured error logs:

```sql
DELETE FROM lead_appointments
WHERE retention_delete_after <= unixepoch();

DELETE FROM lead_dedupe_locks
WHERE expires_at <= unixepoch();

DELETE FROM lead_rate_limits
WHERE expires_at <= unixepoch();

DELETE FROM recruitment_submissions
WHERE retention_delete_after <= unixepoch();
```

An authenticated scheduled cleanup should still run as a backstop so an
extended period with zero form traffic cannot delay deletion. The rate-limit
table stores only an HMAC of `CF-Connecting-IP`, never the raw IP.

This D1 cleanup does **not** delete the copy delivered to Telegram. Configure an
appropriate Telegram chat auto-delete period or a separately audited retention
procedure so Telegram copies also comply with the published maximum retention
period. Do not treat the D1 cleanup as evidence that Telegram data was removed.

## Local checks

No external test dependency is required:

```text
node --check functions/api/appointments.js
node --check functions/api/recruitment.js
node migrations-leads/appointments.test.mjs
node migrations-leads/recruitment.test.mjs
```
