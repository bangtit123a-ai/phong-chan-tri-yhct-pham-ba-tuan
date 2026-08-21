const MAX_BODY_BYTES = 12 * 1024;
const DEFAULT_SERVICE = 'Khám & Tư Vấn YHCT';
const CURRENT_PRIVACY_POLICY_VERSION = '2026-08-21';
const SUPPORTED_PRIVACY_POLICY_VERSIONS = new Set([CURRENT_PRIVACY_POLICY_VERSION]);
const MAX_CONSENT_AGE_MS = 24 * 60 * 60 * 1000;
const CONSENT_FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const DEDUPE_WINDOW_SECONDS = 15 * 60;
const RATE_LIMIT_WINDOW_SECONDS = 10 * 60;
const RATE_LIMIT_MAX_REQUESTS = 5;
const RATE_LIMIT_RETENTION_SECONDS = 24 * 60 * 60;
const LEAD_RETENTION_SECONDS = 365 * 24 * 60 * 60;
const EXTERNAL_REQUEST_TIMEOUT_MS = 10 * 1000;
const TURNSTILE_ACTION = 'appointment';
const TURNSTILE_HOSTNAMES = new Set([
  'dongyphambatuan.com',
  'www.dongyphambatuan.com',
  'phong-chan-tri-yhct-pham-ba-tuan.pages.dev'
]);
const PAGES_PREVIEW_SUFFIX = '.phong-chan-tri-yhct-pham-ba-tuan.pages.dev';
const ATTRIBUTION_LIMITS = Object.freeze({
  utm_source: 120,
  utm_medium: 120,
  utm_campaign: 200,
  utm_term: 200,
  utm_content: 200,
  gclid: 500,
  fbclid: 500
});
const ALLOWED_FIELDS = new Set([
  'fullname',
  'phone',
  'service',
  'date',
  'time',
  'note',
  'symptoms',
  'privacyConsent',
  'privacyConsentAt',
  'privacyPolicyVersion',
  'idempotencyKey',
  'attribution',
  'turnstileToken',
  'website'
]);
const RESPONSE_HEADERS = {
  'Content-Type': 'application/json; charset=UTF-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer'
};

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

class TelegramDeliveryError extends Error {
  constructor(code, uncertain = false) {
    super(code);
    this.code = code;
    this.uncertain = uncertain;
  }
}

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...RESPONSE_HEADERS, ...extraHeaders }
  });
}

function logError(message, details = {}) {
  console.error(JSON.stringify({ level: 'error', message, ...details }));
}

async function readJsonBody(request) {
  const contentType = request.headers.get('Content-Type') || '';
  const mediaType = contentType.split(';', 1)[0].trim().toLowerCase();
  if (mediaType !== 'application/json') {
    throw new RequestError(415, 'Yêu cầu phải dùng định dạng JSON.');
  }

  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    throw new RequestError(413, 'Dữ liệu gửi lên quá lớn.');
  }
  if (!request.body) throw new RequestError(400, 'Thiếu dữ liệu đặt lịch.');

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bodyText = '';
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel();
      throw new RequestError(413, 'Dữ liệu gửi lên quá lớn.');
    }
    bodyText += decoder.decode(value, { stream: true });
  }
  bodyText += decoder.decode();

  try {
    return JSON.parse(bodyText);
  } catch {
    throw new RequestError(400, 'Dữ liệu đặt lịch không hợp lệ.');
  }
}

function normalizeText(value, fieldName, { required = false, min = 0, max }) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') throw new RequestError(422, `${fieldName} không hợp lệ.`);

  const normalized = value
    .normalize('NFC')
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .trim()
    .replace(/\s+/g, ' ');

  if (required && !normalized) throw new RequestError(422, `Vui lòng nhập ${fieldName}.`);
  if (normalized && normalized.length < min) throw new RequestError(422, `${fieldName} quá ngắn.`);
  if (normalized.length > max) throw new RequestError(422, `${fieldName} quá dài.`);
  return normalized;
}

function normalizePhone(value) {
  const phone = normalizeText(value, 'số điện thoại', {
    required: true,
    min: 9,
    max: 20
  }).replace(/[\s().-]/g, '');

  if (!/^(?:\+?84|0)(?:3|5|7|8|9)\d{8}$/.test(phone)) {
    throw new RequestError(422, 'Số điện thoại không hợp lệ.');
  }
  if (phone.startsWith('0')) return `+84${phone.slice(1)}`;
  if (phone.startsWith('+84')) return phone;
  return `+${phone}`;
}

function normalizeDate(value) {
  const date = normalizeText(value, 'ngày hẹn', { max: 10 });
  if (!date) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new RequestError(422, 'Ngày hẹn không hợp lệ.');
  }

  const parsed = new Date(`${date}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    throw new RequestError(422, 'Ngày hẹn không hợp lệ.');
  }

  const todayParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());
  const todayValues = Object.fromEntries(todayParts.map(({ type, value: part }) => [type, part]));
  const today = `${todayValues.year}-${todayValues.month}-${todayValues.day}`;
  if (date < today) throw new RequestError(422, 'Ngày hẹn không thể là ngày đã qua.');
  return date;
}

function isValidIsoTimestamp(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.(\d{1,3}))?(Z|([+-])(\d{2}):(\d{2}))$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);
  const offsetHour = match[10] === undefined ? 0 : Number(match[10]);
  const offsetMinute = match[11] === undefined ? 0 : Number(match[11]);
  const daysInMonth = month >= 1 && month <= 12
    ? new Date(Date.UTC(year, month, 0)).getUTCDate()
    : 0;

  return day >= 1
    && day <= daysInMonth
    && hour <= 23
    && minute <= 59
    && second <= 59
    && offsetMinute <= 59
    && (offsetHour < 14 || (offsetHour === 14 && offsetMinute === 0))
    && Number.isFinite(Date.parse(value));
}

function normalizeConsent(data, receivedAt) {
  if (data.privacyConsent !== true) {
    throw new RequestError(422, 'Vui lòng xác nhận đồng ý với Chính sách bảo mật.');
  }

  const policyVersion = normalizeText(
    data.privacyPolicyVersion,
    'phiên bản chính sách bảo mật',
    { required: true, min: 4, max: 40 }
  );
  if (
    !/^[A-Za-z0-9._-]+$/.test(policyVersion)
    || !SUPPORTED_PRIVACY_POLICY_VERSIONS.has(policyVersion)
  ) {
    throw new RequestError(422, 'Phiên bản Chính sách bảo mật không được hỗ trợ.');
  }

  const rawClientAt = normalizeText(data.privacyConsentAt, 'thời điểm đồng ý', {
    required: true,
    max: 40
  });
  if (!isValidIsoTimestamp(rawClientAt)) {
    throw new RequestError(422, 'Thời điểm đồng ý không hợp lệ.');
  }

  const parsedClientAt = new Date(rawClientAt);
  const consentAgeMs = receivedAt.getTime() - parsedClientAt.getTime();
  if (
    Number.isNaN(parsedClientAt.getTime())
    || consentAgeMs < -CONSENT_FUTURE_TOLERANCE_MS
    || consentAgeMs > MAX_CONSENT_AGE_MS
  ) {
    throw new RequestError(422, 'Thời điểm đồng ý đã hết hiệu lực hoặc không hợp lệ.');
  }

  return {
    at: receivedAt.toISOString(),
    clientAt: parsedClientAt.toISOString(),
    policyVersion
  };
}

function sanitizeAttributionValue(value, fieldName, max) {
  let normalized;
  try {
    normalized = normalizeText(value, fieldName, { max });
  } catch (error) {
    if (error instanceof RequestError) return '';
    throw error;
  }
  if (!normalized) return '';

  // Campaign/click identifiers are opaque ASCII tokens. Dropping the whole
  // value is safer than partially retaining an email address, phone number or
  // percent-encoded/free-text identifier that may contain health-related PII.
  if (!/^[A-Za-z0-9._~-]+$/.test(normalized) || normalized.includes('@')) return '';
  const compact = normalized.replace(/[._~-]/g, '');
  if (/(?:^|\D)(?:84|0)(?:3|5|7|8|9)\d{8}(?:\D|$)/.test(compact)) return '';
  return normalized;
}

function normalizeAttribution(value) {
  if (value === undefined || value === null) return Object.create(null);
  if (typeof value !== 'object' || Array.isArray(value)) {
    throw new RequestError(422, 'Thông tin nguồn truy cập không hợp lệ.');
  }
  if (Object.keys(value).some(
    (field) => !Object.prototype.hasOwnProperty.call(ATTRIBUTION_LIMITS, field)
  )) {
    throw new RequestError(422, 'Thông tin nguồn truy cập chứa trường không hợp lệ.');
  }

  const attribution = Object.create(null);
  for (const [field, max] of Object.entries(ATTRIBUTION_LIMITS)) {
    attribution[field] = sanitizeAttributionValue(value[field], field, max);
  }
  return attribution;
}

function getRequestSource(request) {
  const requestUrl = new URL(request.url);
  const emptyAttribution = Object.fromEntries(
    Object.keys(ATTRIBUTION_LIMITS).map((field) => [field, ''])
  );
  const referer = request.headers.get('Referer');
  if (!referer) return { sourcePath: '/', attribution: emptyAttribution };

  try {
    const refererUrl = new URL(referer);
    if (refererUrl.origin !== requestUrl.origin) {
      return { sourcePath: '/', attribution: emptyAttribution };
    }
    const attribution = { ...emptyAttribution };
    for (const field of Object.keys(ATTRIBUTION_LIMITS)) {
      attribution[field] = sanitizeAttributionValue(
        refererUrl.searchParams.get(field),
        field,
        ATTRIBUTION_LIMITS[field]
      );
    }
    return { sourcePath: refererUrl.pathname.slice(0, 300) || '/', attribution };
  } catch {
    return { sourcePath: '/', attribution: emptyAttribution };
  }
}

function mergeAttribution(refererAttribution, submittedAttribution) {
  return Object.fromEntries(
    Object.keys(ATTRIBUTION_LIMITS).map((field) => [
      field,
      submittedAttribution[field] || refererAttribution[field] || ''
    ])
  );
}

function normalizeIdempotencyKey(data, request) {
  const headerKey = request.headers.get('Idempotency-Key')?.trim() || '';
  if (data.idempotencyKey !== undefined && typeof data.idempotencyKey !== 'string') {
    throw new RequestError(422, 'Khóa chống gửi trùng không hợp lệ.');
  }
  const bodyKey = data.idempotencyKey?.trim() || '';
  if (headerKey && bodyKey && headerKey !== bodyKey) {
    throw new RequestError(409, 'Khóa chống gửi trùng không khớp.');
  }

  const idempotencyKey = headerKey || bodyKey;
  if (idempotencyKey && !/^[A-Za-z0-9._:-]{16,200}$/.test(idempotencyKey)) {
    throw new RequestError(422, 'Khóa chống gửi trùng không hợp lệ.');
  }
  return idempotencyKey;
}

function normalizeTurnstileToken(value) {
  return normalizeText(value, 'mã xác minh', { required: true, min: 10, max: 2048 });
}

function isAllowedTurnstileHostname(hostname) {
  const normalized = String(hostname || '').toLowerCase().replace(/\.$/, '');
  return TURNSTILE_HOSTNAMES.has(normalized) || normalized.endsWith(PAGES_PREVIEW_SUFFIX);
}

async function verifyTurnstile(env, { token, rawIp, idempotencyKey, requestHostname }) {
  if (!env.TURNSTILE_SECRET) {
    logError('Turnstile secret is not configured');
    throw new RequestError(503, 'Kênh tiếp nhận lịch hẹn đang được cấu hình.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), EXTERNAL_REQUEST_TIMEOUT_MS);
  let response;
  try {
    const form = new URLSearchParams({
      secret: env.TURNSTILE_SECRET,
      response: token,
      idempotency_key: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
        .test(idempotencyKey)
        ? idempotencyKey
        : crypto.randomUUID()
    });
    if (rawIp) form.set('remoteip', rawIp);
    response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: controller.signal
    });
  } catch (error) {
    logError('Turnstile verification is unavailable', {
      errorName: error instanceof Error ? error.name : 'unknown'
    });
    throw new RequestError(503, 'Chưa thể xác minh yêu cầu. Vui lòng thử lại.');
  } finally {
    clearTimeout(timeout);
  }

  const result = await response.json().catch(() => null);
  const verifiedHostname = String(result?.hostname || '').toLowerCase().replace(/\.$/, '');
  const expectedHostname = String(requestHostname || '').toLowerCase().replace(/\.$/, '');
  if (
    !response.ok
    || result?.success !== true
    || result?.action !== TURNSTILE_ACTION
    || !isAllowedTurnstileHostname(verifiedHostname)
    || verifiedHostname !== expectedHostname
  ) {
    throw new RequestError(422, 'Không thể xác minh yêu cầu. Vui lòng thử lại.');
  }
}

function createAppointmentId(now) {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);
  const values = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  const dateCode = `${values.year}${values.month}${values.day}`;
  const randomCode = crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();
  return `PT-${dateCode}-${randomCode}`;
}

async function hmacSha256Hex(secret, value) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function stableJson(value) {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(
      (key) => `${JSON.stringify(key)}:${stableJson(value[key])}`
    ).join(',')}}`;
  }
  return JSON.stringify(value);
}

async function makeRequestHashes(secret, appointment, attribution, consent, rawKey, nowSeconds) {
  const dedupePayload = [
    appointment.phone,
    appointment.service.toLocaleLowerCase('vi'),
    appointment.date,
    appointment.time.toLocaleLowerCase('vi')
  ].join('\u001f');
  const dedupeHash = await hmacSha256Hex(secret, `lead-dedupe:v1:${dedupePayload}`);
  const requestAppointment = {
    fullname: appointment.fullname,
    phone: appointment.phone,
    service: appointment.service,
    date: appointment.date,
    time: appointment.time,
    note: appointment.note
  };
  const requestConsent = {
    policyVersion: consent.policyVersion
  };
  const requestHash = await hmacSha256Hex(secret, `lead-request:v1:${stableJson({
    appointment: requestAppointment,
    attribution,
    consent: requestConsent
  })}`);
  const fallbackBucket = Math.floor(nowSeconds / DEDUPE_WINDOW_SECONDS);
  const effectiveKey = rawKey || `automatic:${dedupeHash}:${fallbackBucket}`;
  const idempotencyHash = await hmacSha256Hex(secret, `lead-idempotency:v1:${effectiveKey}`);
  return { dedupeHash, requestHash, idempotencyHash };
}

async function hashClientIp(secret, rawIp) {
  return hmacSha256Hex(secret, `lead-rate-limit:v1:${rawIp || 'unavailable'}`);
}

async function isLeadStoreReady(db) {
  if (!db || typeof db.prepare !== 'function') return false;
  const row = await db.prepare(`
    SELECT COUNT(*) AS table_count
    FROM sqlite_master
    WHERE type = 'table'
      AND name IN ('lead_appointments', 'lead_dedupe_locks', 'lead_rate_limits')
  `).first();
  return Number(row?.table_count) === 3;
}

async function consumeRateLimit(db, ipHash, nowSeconds) {
  const windowStart = Math.floor(nowSeconds / RATE_LIMIT_WINDOW_SECONDS)
    * RATE_LIMIT_WINDOW_SECONDS;
  const expiresAt = windowStart + RATE_LIMIT_RETENTION_SECONDS;
  const row = await db.prepare(`
    INSERT INTO lead_rate_limits (
      ip_hash, window_started_at, request_count, expires_at, created_at, updated_at
    ) VALUES (?, ?, 1, ?, datetime('now'), datetime('now'))
    ON CONFLICT(ip_hash, window_started_at) DO UPDATE SET
      request_count = lead_rate_limits.request_count + 1,
      expires_at = excluded.expires_at,
      updated_at = datetime('now')
    RETURNING request_count
  `).bind(ipHash, windowStart, expiresAt).first();

  const count = Number(row?.request_count || 0);
  return {
    allowed: count > 0 && count <= RATE_LIMIT_MAX_REQUESTS,
    retryAfter: Math.max(1, windowStart + RATE_LIMIT_WINDOW_SECONDS - nowSeconds)
  };
}

async function cleanupExpiredLeadData(db, nowSeconds) {
  const statements = [
    db.prepare('DELETE FROM lead_rate_limits WHERE expires_at <= ?').bind(nowSeconds),
    db.prepare('DELETE FROM lead_dedupe_locks WHERE expires_at <= ?').bind(nowSeconds),
    db.prepare('DELETE FROM lead_appointments WHERE retention_delete_after <= ?').bind(nowSeconds)
  ];

  if (typeof db.batch === 'function') {
    await db.batch(statements);
    return;
  }
  await Promise.all(statements.map((statement) => statement.run()));
}

function scheduleRetentionCleanup(context, db, nowSeconds) {
  context.waitUntil(
    cleanupExpiredLeadData(db, nowSeconds).catch((error) => {
      logError('Automatic lead retention cleanup failed', {
        errorName: error instanceof Error ? error.name : 'unknown'
      });
    })
  );
}

async function findByIdempotency(db, idempotencyHash) {
  return db.prepare('SELECT * FROM lead_appointments WHERE idempotency_key_hash = ? LIMIT 1')
    .bind(idempotencyHash)
    .first();
}

async function findRecentDuplicate(db, dedupeHash, minimumCreatedAt) {
  return db.prepare(`
    SELECT * FROM lead_appointments
    WHERE dedupe_hash = ? AND created_at_epoch >= ?
    ORDER BY created_at_epoch DESC LIMIT 1
  `).bind(dedupeHash, minimumCreatedAt).first();
}

async function findDedupeLockAppointment(db, dedupeHash) {
  return db.prepare(`
    SELECT d.appointment_id AS reserved_appointment_id, a.*
    FROM lead_dedupe_locks AS d
    LEFT JOIN lead_appointments AS a ON a.id = d.appointment_id
    WHERE d.dedupe_hash = ? LIMIT 1
  `).bind(dedupeHash).first();
}

async function reserveAndInsertAppointment(db, record, nowSeconds) {
  const lock = await db.prepare(`
    INSERT INTO lead_dedupe_locks (dedupe_hash, appointment_id, expires_at, updated_at)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(dedupe_hash) DO UPDATE SET
      appointment_id = excluded.appointment_id,
      expires_at = excluded.expires_at,
      updated_at = excluded.updated_at
    WHERE lead_dedupe_locks.expires_at <= ?
    RETURNING appointment_id
  `).bind(
    record.dedupeHash,
    record.appointment.id,
    nowSeconds + DEDUPE_WINDOW_SECONDS,
    record.nowIso,
    nowSeconds
  ).first();

  if (lock?.appointment_id !== record.appointment.id) {
    return { created: false, appointment: await findDedupeLockAppointment(db, record.dedupeHash) };
  }

  try {
    const result = await db.prepare(`
      INSERT INTO lead_appointments (
        id, idempotency_key_hash, request_hash, dedupe_hash,
        full_name, phone_normalized, service, requested_date, requested_time, note,
        source_path, utm_source, utm_medium, utm_campaign, utm_term, utm_content,
        gclid, fbclid, consent_at, consent_client_at, consent_policy_version,
        status, notification_status, created_at, created_at_epoch, updated_at,
        retention_delete_after
      ) VALUES (
        ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?,
        'new', 'pending', ?, ?, ?, ?
      )
    `).bind(
      record.appointment.id,
      record.idempotencyHash,
      record.requestHash,
      record.dedupeHash,
      record.appointment.fullname,
      record.appointment.phone,
      record.appointment.service,
      record.appointment.date || null,
      record.appointment.time || null,
      record.appointment.note || null,
      record.sourcePath,
      record.attribution.utm_source || null,
      record.attribution.utm_medium || null,
      record.attribution.utm_campaign || null,
      record.attribution.utm_term || null,
      record.attribution.utm_content || null,
      record.attribution.gclid || null,
      record.attribution.fbclid || null,
      record.consent.at,
      record.consent.clientAt,
      record.consent.policyVersion,
      record.nowIso,
      nowSeconds,
      record.nowIso,
      nowSeconds + LEAD_RETENTION_SECONDS
    ).run();
    if (Number(result?.meta?.changes || 0) !== 1) throw new Error('LEAD_INSERT_NOT_CONFIRMED');
  } catch (error) {
    const idempotentAppointment = await findByIdempotency(db, record.idempotencyHash);
    try {
      await db.prepare(`
        DELETE FROM lead_dedupe_locks
        WHERE dedupe_hash = ? AND appointment_id = ?
      `).bind(record.dedupeHash, record.appointment.id).run();
    } catch {
      logError('Could not release failed lead dedupe reservation', {
        appointmentId: record.appointment.id
      });
    }
    if (idempotentAppointment) {
      return { created: false, appointment: idempotentAppointment, insertError: error };
    }
    throw error;
  }

  return {
    created: true,
    appointment: await db.prepare('SELECT * FROM lead_appointments WHERE id = ? LIMIT 1')
      .bind(record.appointment.id)
      .first()
  };
}

function appointmentFromRow(row) {
  return {
    id: row.id,
    fullname: row.full_name,
    phone: row.phone_normalized,
    service: row.service,
    date: row.requested_date || '',
    time: row.requested_time || '',
    note: row.note || '',
    sourcePath: row.source_path || '/'
  };
}

function buildTelegramMessage(appointment, receivedAt) {
  const receivedTime = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'medium'
  }).format(receivedAt);
  return [
    '📅 LỊCH KHÁM MỚI',
    `Mã lịch hẹn: ${appointment.id}`,
    `Họ tên: ${appointment.fullname}`,
    `Số điện thoại: ${appointment.phone}`,
    `Chuyên khoa: ${appointment.service}`,
    `Ngày hẹn: ${appointment.date || 'Chưa chọn'}`,
    `Khung giờ: ${appointment.time || 'Chưa chọn'}`,
    `Triệu chứng / ghi chú: ${appointment.note || 'Không có'}`,
    `Thời điểm gửi: ${receivedTime}`,
    `Nguồn: ${appointment.sourcePath}`
  ].join('\n');
}

async function sendToTelegram(env, text, appointmentId) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), EXTERNAL_REQUEST_TIMEOUT_MS);
  let response;
  try {
    response = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text,
        protect_content: true,
        link_preview_options: { is_disabled: true }
      }),
      signal: controller.signal
    });
  } catch (error) {
    logError('Telegram appointment delivery result is uncertain', {
      appointmentId,
      errorName: error instanceof Error ? error.name : 'unknown'
    });
    throw new TelegramDeliveryError('TELEGRAM_UNCERTAIN', true);
  } finally {
    clearTimeout(timeout);
  }

  let result;
  try {
    result = await response.json();
  } catch (error) {
    logError('Telegram appointment response could not be confirmed', {
      appointmentId,
      status: response.status,
      errorName: error instanceof Error ? error.name : 'unknown'
    });
    throw new TelegramDeliveryError('TELEGRAM_RESPONSE_UNCERTAIN', true);
  }
  if (!response.ok || !result?.ok) {
    const description = String(result?.description || '').toLowerCase();
    let code = 'TELEGRAM_REJECTED';
    if (response.status === 401) code = 'BOT_TOKEN_INVALID';
    else if (response.status === 400 && description.includes('chat not found')) code = 'CHAT_NOT_FOUND';
    else if (response.status === 403 && description.includes('blocked')) code = 'BOT_BLOCKED';
    else if (response.status === 403) code = 'BOT_CANNOT_MESSAGE_CHAT';
    logError('Telegram rejected an appointment notification', {
      appointmentId,
      status: response.status,
      errorCode: result?.error_code
    });
    throw new TelegramDeliveryError(code, false);
  }
  return String(result.result?.message_id || '');
}

function pendingResponse(appointmentId) {
  return jsonResponse({
    ok: false,
    pending: true,
    appointmentId,
    message: 'Yêu cầu đã được lưu và đang chờ xác nhận. Vui lòng không gửi lại.'
  }, 202, { 'Retry-After': '60' });
}

function deliveredResponse(appointmentId, duplicate = false) {
  return jsonResponse({ ok: true, appointmentId, ...(duplicate ? { duplicate: true } : {}) });
}

async function deliverAppointment(db, row, env) {
  if (row.notification_status === 'delivered') return deliveredResponse(row.id, true);
  if (row.notification_status === 'sending' || row.notification_status === 'uncertain') {
    return pendingResponse(row.id);
  }

  const attemptedAt = new Date().toISOString();
  const claimed = await db.prepare(`
    UPDATE lead_appointments
    SET notification_status = 'sending', notification_attempted_at = ?,
        notification_error_code = NULL, updated_at = ?
    WHERE id = ? AND notification_status IN ('pending', 'failed')
    RETURNING *
  `).bind(attemptedAt, attemptedAt, row.id).first();

  if (!claimed) {
    const current = await db.prepare('SELECT * FROM lead_appointments WHERE id = ? LIMIT 1')
      .bind(row.id).first();
    return current?.notification_status === 'delivered'
      ? deliveredResponse(row.id, true)
      : pendingResponse(row.id);
  }

  let telegramMessageId;
  try {
    const appointment = appointmentFromRow(claimed);
    const message = buildTelegramMessage(appointment, new Date(claimed.created_at));
    if (message.length > 4096) throw new TelegramDeliveryError('MESSAGE_TOO_LONG', false);
    telegramMessageId = await sendToTelegram(env, message, appointment.id);
  } catch (error) {
    const deliveryError = error instanceof TelegramDeliveryError
      ? error
      : new TelegramDeliveryError('TELEGRAM_UNCERTAIN', true);
    const notificationStatus = deliveryError.uncertain ? 'uncertain' : 'failed';
    try {
      await db.prepare(`
        UPDATE lead_appointments
        SET notification_status = ?, notification_error_code = ?, updated_at = ?
        WHERE id = ? AND notification_status = 'sending'
      `).bind(notificationStatus, deliveryError.code, new Date().toISOString(), row.id).run();
    } catch {
      logError('Could not record Telegram appointment failure', { appointmentId: row.id });
    }
    return jsonResponse({
      ok: false,
      pending: deliveryError.uncertain,
      appointmentId: row.id,
      message: deliveryError.uncertain
        ? 'Yêu cầu đã được lưu nhưng chưa thể xác nhận trạng thái thông báo. Vui lòng không gửi lại.'
        : 'Chưa gửi được lịch hẹn. Vui lòng thử lại với cùng yêu cầu.'
    }, 502);
  }

  try {
    const deliveredAt = new Date().toISOString();
    const result = await db.prepare(`
      UPDATE lead_appointments
      SET notification_status = 'delivered', notification_delivered_at = ?,
          notification_error_code = NULL, telegram_message_id = ?, updated_at = ?
      WHERE id = ? AND notification_status = 'sending'
    `).bind(deliveredAt, telegramMessageId || null, deliveredAt, row.id).run();
    if (Number(result?.meta?.changes || 0) !== 1) return pendingResponse(row.id);
  } catch {
    logError('Could not confirm Telegram appointment delivery', { appointmentId: row.id });
    return pendingResponse(row.id);
  }
  return deliveredResponse(row.id);
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'POST') {
    return jsonResponse({ ok: false, message: 'Phương thức không được hỗ trợ.' }, 405, { Allow: 'POST' });
  }

  const requestUrl = new URL(request.url);
  if (request.headers.get('Origin') !== requestUrl.origin) {
    return jsonResponse({ ok: false, message: 'Nguồn gửi không hợp lệ.' }, 403);
  }

  try {
    const data = await readJsonBody(request);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new RequestError(400, 'Dữ liệu đặt lịch không hợp lệ.');
    }

    const receivedAt = new Date();
    const provisionalId = createAppointmentId(receivedAt);
    if (data.website !== undefined && (typeof data.website !== 'string' || data.website.trim())) {
      return jsonResponse({ ok: true, appointmentId: provisionalId, suppressed: true });
    }
    if (Object.keys(data).some((field) => !ALLOWED_FIELDS.has(field))) {
      throw new RequestError(422, 'Dữ liệu đặt lịch chứa trường không hợp lệ.');
    }

    const consent = normalizeConsent(data, receivedAt);
    const appointment = {
      id: provisionalId,
      fullname: normalizeText(data.fullname, 'họ tên', { required: true, min: 2, max: 100 }),
      phone: normalizePhone(data.phone),
      service: normalizeText(data.service, 'chuyên khoa', { max: 120 }) || DEFAULT_SERVICE,
      date: normalizeDate(data.date),
      time: normalizeText(data.time, 'khung giờ', { max: 80 }),
      note: normalizeText(data.note ?? data.symptoms, 'triệu chứng / ghi chú', { max: 1800 })
    };
    const source = getRequestSource(request);
    const attribution = mergeAttribution(source.attribution, normalizeAttribution(data.attribution));
    const rawIdempotencyKey = normalizeIdempotencyKey(data, request);
    const turnstileToken = normalizeTurnstileToken(data.turnstileToken);

    if (!env.LEADS_DB || !env.LEADS_HASH_SECRET) {
      logError('Lead persistence binding or hash secret is not configured');
      return jsonResponse({ ok: false, message: 'Kênh tiếp nhận lịch hẹn đang được cấu hình.' }, 503);
    }
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID || !env.TURNSTILE_SECRET) {
      logError('Appointment delivery or Turnstile secrets are not configured');
      return jsonResponse({ ok: false, message: 'Kênh tiếp nhận lịch hẹn đang được cấu hình.' }, 503);
    }

    const db = typeof env.LEADS_DB.withSession === 'function'
      ? env.LEADS_DB.withSession('first-primary')
      : env.LEADS_DB;

    try {
      if (!await isLeadStoreReady(db)) {
        logError('Lead persistence migration has not been applied');
        return jsonResponse({ ok: false, message: 'Kênh tiếp nhận lịch hẹn đang được cấu hình.' }, 503);
      }
    } catch {
      logError('Lead persistence is unavailable');
      return jsonResponse({ ok: false, message: 'Kênh tiếp nhận lịch hẹn đang tạm gián đoạn.' }, 503);
    }

    const nowSeconds = Math.floor(receivedAt.getTime() / 1000);
    scheduleRetentionCleanup(context, env.LEADS_DB, nowSeconds);
    const rawIp = request.headers.get('CF-Connecting-IP') || '';
    const ipHash = await hashClientIp(env.LEADS_HASH_SECRET, rawIp);
    const rateLimit = await consumeRateLimit(db, ipHash, nowSeconds);
    if (!rateLimit.allowed) {
      return jsonResponse(
        { ok: false, message: 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau.' },
        429,
        { 'Retry-After': String(rateLimit.retryAfter) }
      );
    }

    await verifyTurnstile(env, {
      token: turnstileToken,
      rawIp,
      idempotencyKey: rawIdempotencyKey,
      requestHostname: requestUrl.hostname
    });

    const hashes = await makeRequestHashes(
      env.LEADS_HASH_SECRET,
      appointment,
      attribution,
      consent,
      rawIdempotencyKey,
      nowSeconds
    );
    const idempotent = await findByIdempotency(db, hashes.idempotencyHash);
    if (idempotent) {
      if (idempotent.request_hash !== hashes.requestHash) {
        throw new RequestError(409, 'Khóa chống gửi trùng đã được dùng cho một yêu cầu khác.');
      }
      return deliverAppointment(db, idempotent, env);
    }

    const duplicate = await findRecentDuplicate(
      db,
      hashes.dedupeHash,
      nowSeconds - DEDUPE_WINDOW_SECONDS
    );
    if (duplicate) return deliverAppointment(db, duplicate, env);

    const reservation = await reserveAndInsertAppointment(db, {
      appointment,
      attribution,
      consent,
      sourcePath: source.sourcePath,
      nowIso: receivedAt.toISOString(),
      ...hashes
    }, nowSeconds);

    if (!reservation.appointment?.id) {
      const reservedAppointmentId = reservation.appointment?.reserved_appointment_id;
      return jsonResponse({
        ok: false,
        pending: true,
        ...(reservedAppointmentId ? { appointmentId: reservedAppointmentId } : {}),
        message: 'Một yêu cầu tương tự đang được xử lý. Vui lòng không gửi lại.'
      }, 202, { 'Retry-After': '60' });
    }
    if (reservation.appointment.request_hash !== hashes.requestHash) {
      throw new RequestError(409, 'Khóa chống gửi trùng đã được dùng cho một yêu cầu khác.');
    }
    return deliverAppointment(db, reservation.appointment, env);
  } catch (error) {
    if (error instanceof RequestError) {
      return jsonResponse({ ok: false, message: error.message }, error.status);
    }
    logError('Unexpected appointment request failure', {
      errorName: error instanceof Error ? error.name : 'unknown'
    });
    return jsonResponse({ ok: false, message: 'Hệ thống đang bận. Vui lòng thử lại sau.' }, 500);
  }
}

export const __test = Object.freeze({
  normalizePhone,
  normalizeAttribution,
  normalizeConsent,
  normalizeIdempotencyKey,
  normalizeTurnstileToken,
  sanitizeAttributionValue,
  getRequestSource,
  isAllowedTurnstileHostname,
  verifyTurnstile,
  cleanupExpiredLeadData,
  makeRequestHashes,
  stableJson
});
