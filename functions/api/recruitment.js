const MAX_BODY_BYTES = 12 * 1024;
const CURRENT_PRIVACY_POLICY_VERSION = '2026-08-21';
const SUPPORTED_PRIVACY_POLICY_VERSIONS = new Set([CURRENT_PRIVACY_POLICY_VERSION]);
const MAX_CONSENT_AGE_MS = 24 * 60 * 60 * 1000;
const CONSENT_FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const RATE_LIMIT_WINDOW_SECONDS = 10 * 60;
const RATE_LIMIT_MAX_REQUESTS = 5;
const RATE_LIMIT_RETENTION_SECONDS = 24 * 60 * 60;
const SUBMISSION_RETENTION_SECONDS = 365 * 24 * 60 * 60;
const EXTERNAL_REQUEST_TIMEOUT_MS = 10 * 1000;
const TURNSTILE_ACTION = 'recruitment';
const TURNSTILE_HOSTNAMES = new Set([
  'dongyphambatuan.com',
  'www.dongyphambatuan.com',
  'phong-chan-tri-yhct-pham-ba-tuan.pages.dev'
]);
const PAGES_PREVIEW_SUFFIX = '.phong-chan-tri-yhct-pham-ba-tuan.pages.dev';
const ALLOWED_POSITIONS = new Set([
  'Bác sĩ Y học cổ truyền',
  'Y sĩ Y học cổ truyền'
]);
const ALLOWED_FIELDS = new Set([
  'fullname',
  'phone',
  'email',
  'position',
  'experience',
  'privacyConsent',
  'privacyConsentAt',
  'privacyPolicyVersion',
  'idempotencyKey',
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

  if (!request.body) {
    throw new RequestError(400, 'Thiếu dữ liệu ứng tuyển.');
  }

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
    throw new RequestError(400, 'Dữ liệu ứng tuyển không hợp lệ.');
  }
}

function normalizeText(value, fieldName, { required = false, min = 0, max }) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') {
    throw new RequestError(422, `${fieldName} không hợp lệ.`);
  }

  const normalized = value
    .normalize('NFC')
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, ' ')
    .replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF]/g, '')
    .trim()
    .replace(/\s+/g, ' ');

  if (required && !normalized) {
    throw new RequestError(422, `Vui lòng nhập ${fieldName}.`);
  }
  if (normalized && normalized.length < min) {
    throw new RequestError(422, `${fieldName} quá ngắn.`);
  }
  if (normalized.length > max) {
    throw new RequestError(422, `${fieldName} quá dài.`);
  }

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

function normalizeEmail(value) {
  const email = normalizeText(value, 'email', { max: 160 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new RequestError(422, 'Email không hợp lệ.');
  }
  return email;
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

function normalizeIdempotencyKey(data, request) {
  const headerKey = request.headers.get('Idempotency-Key')?.trim() || '';
  if (data.idempotencyKey !== undefined && typeof data.idempotencyKey !== 'string') {
    throw new RequestError(422, 'Khóa chống gửi trùng không hợp lệ.');
  }
  const bodyKey = data.idempotencyKey?.trim() || '';
  if (!headerKey || !bodyKey) {
    throw new RequestError(422, 'Thiếu khóa chống gửi trùng.');
  }
  if (headerKey && bodyKey && headerKey !== bodyKey) {
    throw new RequestError(409, 'Khóa chống gửi trùng không khớp.');
  }

  const key = headerKey;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) {
    throw new RequestError(422, 'Khóa chống gửi trùng không hợp lệ.');
  }
  return key;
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
    logError('Turnstile secret is not configured for recruitment');
    throw new RequestError(503, 'Kênh tiếp nhận hồ sơ đang được cấu hình.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), EXTERNAL_REQUEST_TIMEOUT_MS);
  let response;
  try {
    const form = new URLSearchParams({
      secret: env.TURNSTILE_SECRET,
      response: token,
      idempotency_key: idempotencyKey || crypto.randomUUID()
    });
    if (rawIp) form.set('remoteip', rawIp);
    response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: controller.signal
    });
  } catch (error) {
    logError('Recruitment Turnstile verification is unavailable', {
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

async function makeRequestHashes(secret, application, consent, idempotencyKey) {
  const logicalRequest = {
    fullname: application.fullname,
    phone: application.phone,
    email: application.email,
    position: application.position,
    experience: application.experience,
    policyVersion: consent.policyVersion
  };
  const [idempotencyHash, requestHash] = await Promise.all([
    hmacSha256Hex(secret, `recruitment-idempotency:v1:${idempotencyKey}`),
    hmacSha256Hex(secret, `recruitment-request:v1:${stableJson(logicalRequest)}`)
  ]);
  return { idempotencyHash, requestHash };
}

async function isRecruitmentStoreReady(db) {
  if (!db || typeof db.prepare !== 'function') return false;
  const tableRow = await db.prepare(`
    SELECT COUNT(*) AS table_count
    FROM sqlite_master
    WHERE type = 'table'
      AND name IN ('lead_rate_limits', 'recruitment_submissions')
  `).first();
  if (Number(tableRow?.table_count) !== 2) return false;

  const columnRow = await db.prepare(`
    SELECT COUNT(*) AS column_count
    FROM pragma_table_info('recruitment_submissions')
    WHERE name IN (
      'full_name', 'phone_normalized', 'email', 'position', 'experience', 'source_path'
    )
  `).first();
  return Number(columnRow?.column_count) === 6;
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

async function cleanupExpiredRecruitmentData(db, nowSeconds) {
  const statements = [
    db.prepare('DELETE FROM lead_rate_limits WHERE expires_at <= ?').bind(nowSeconds),
    db.prepare('DELETE FROM recruitment_submissions WHERE retention_delete_after <= ?')
      .bind(nowSeconds)
  ];
  if (typeof db.batch === 'function') {
    await db.batch(statements);
    return;
  }
  await Promise.all(statements.map((statement) => statement.run()));
}

function scheduleRecruitmentCleanup(context, db, nowSeconds) {
  context.waitUntil(
    cleanupExpiredRecruitmentData(db, nowSeconds)
      .catch((error) => {
        logError('Recruitment retention cleanup failed', {
          errorName: error instanceof Error ? error.name : 'unknown'
        });
      })
  );
}

async function findByIdempotency(db, idempotencyHash) {
  return db.prepare(`
    SELECT * FROM recruitment_submissions WHERE idempotency_key_hash = ? LIMIT 1
  `).bind(idempotencyHash).first();
}

async function reserveRecruitmentSubmission(db, record, nowSeconds) {
  const result = await db.prepare(`
    INSERT INTO recruitment_submissions (
      application_id, idempotency_key_hash, request_hash,
      full_name, phone_normalized, email, position, experience, source_path,
      consent_at, consent_client_at, consent_policy_version,
      notification_status, created_at, created_at_epoch, updated_at,
      retention_delete_after
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
    ON CONFLICT(idempotency_key_hash) DO NOTHING
  `).bind(
    record.application.id,
    record.idempotencyHash,
    record.requestHash,
    record.application.fullname,
    record.application.phone,
    record.application.email,
    record.application.position,
    record.application.experience,
    record.sourcePath,
    record.consent.at,
    record.consent.clientAt,
    record.consent.policyVersion,
    record.nowIso,
    nowSeconds,
    record.nowIso,
    nowSeconds + SUBMISSION_RETENTION_SECONDS
  ).run();

  return {
    created: Number(result?.meta?.changes || 0) === 1,
    submission: await findByIdempotency(db, record.idempotencyHash)
  };
}

function hasRecoverableRecruitmentPayload(row) {
  return typeof row?.full_name === 'string'
    && typeof row?.phone_normalized === 'string'
    && typeof row?.email === 'string'
    && typeof row?.position === 'string'
    && typeof row?.experience === 'string'
    && typeof row?.source_path === 'string';
}

async function hydrateLegacyRecruitmentPayload(db, row, application, sourcePath) {
  if (hasRecoverableRecruitmentPayload(row)) return row;

  const hydrated = await db.prepare(`
    UPDATE recruitment_submissions
    SET full_name = ?, phone_normalized = ?, email = ?, position = ?,
        experience = ?, source_path = ?, updated_at = ?
    WHERE application_id = ?
      AND (
        full_name IS NULL OR phone_normalized IS NULL OR email IS NULL
        OR position IS NULL OR experience IS NULL OR source_path IS NULL
      )
    RETURNING *
  `).bind(
    application.fullname,
    application.phone,
    application.email,
    application.position,
    application.experience,
    sourcePath,
    new Date().toISOString(),
    row.application_id
  ).first();
  const stored = hydrated || await db.prepare(`
    SELECT * FROM recruitment_submissions WHERE application_id = ? LIMIT 1
  `).bind(row.application_id).first();
  if (!hasRecoverableRecruitmentPayload(stored)) {
    throw new Error('RECRUITMENT_PAYLOAD_NOT_DURABLE');
  }
  return stored;
}

function createApplicationId(now) {
  const dateParts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);
  const values = Object.fromEntries(dateParts.map(({ type, value }) => [type, value]));
  const dateCode = `${values.year}${values.month}${values.day}`;
  const randomCode = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();

  return `TD-${dateCode}-${randomCode}`;
}

function getSourcePath(request) {
  const requestUrl = new URL(request.url);
  const referer = request.headers.get('Referer');
  if (!referer) return '/pages/tuyen-dung.html';

  try {
    const refererUrl = new URL(referer);
    return refererUrl.origin === requestUrl.origin
      ? refererUrl.pathname.slice(0, 200)
      : '/pages/tuyen-dung.html';
  } catch {
    return '/pages/tuyen-dung.html';
  }
}

function buildTelegramMessage(application, sourcePath, receivedAt) {
  const receivedTime = new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    dateStyle: 'short',
    timeStyle: 'medium'
  }).format(receivedAt);

  return [
    '📄 HỒ SƠ ỨNG TUYỂN MỚI',
    `Mã hồ sơ: ${application.id}`,
    `Họ tên: ${application.fullname}`,
    `Số điện thoại: ${application.phone}`,
    `Email: ${application.email || 'Không có'}`,
    `Vị trí ứng tuyển: ${application.position}`,
    `Kinh nghiệm / giới thiệu: ${application.experience || 'Không có'}`,
    `Thời điểm gửi: ${receivedTime}`,
    `Nguồn: ${sourcePath}`
  ].join('\n');
}

async function sendToTelegram(env, text, applicationId) {
  const controller = new AbortController();
  const requestTimeout = setTimeout(() => controller.abort(), EXTERNAL_REQUEST_TIMEOUT_MS);
  let telegramResponse;

  try {
    telegramResponse = await fetch(
      `https://api.telegram.org/bot${env.TELEGRAM_RECRUITMENT_BOT_TOKEN}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({
          chat_id: env.TELEGRAM_CHAT_ID,
          text,
          protect_content: true,
          link_preview_options: { is_disabled: true }
        }),
        signal: controller.signal
      }
    );
  } catch (error) {
    logError('Telegram recruitment delivery result is uncertain', {
      applicationId,
      errorName: error instanceof Error ? error.name : 'unknown'
    });
    throw new TelegramDeliveryError('TELEGRAM_UNCERTAIN', true);
  } finally {
    clearTimeout(requestTimeout);
  }

  let telegramResult;
  try {
    telegramResult = await telegramResponse.json();
  } catch (error) {
    logError('Telegram recruitment response could not be confirmed', {
      applicationId,
      status: telegramResponse.status,
      errorName: error instanceof Error ? error.name : 'unknown'
    });
    throw new TelegramDeliveryError('TELEGRAM_RESPONSE_UNCERTAIN', true);
  }
  if (!telegramResponse.ok || !telegramResult?.ok) {
    const description = String(telegramResult?.description || '').toLowerCase();
    let deliveryCode = 'TELEGRAM_REJECTED';

    if (telegramResponse.status === 401) {
      deliveryCode = 'BOT_TOKEN_INVALID';
    } else if (telegramResponse.status === 400 && description.includes('chat not found')) {
      deliveryCode = 'CHAT_NOT_FOUND';
    } else if (telegramResponse.status === 403 && description.includes('blocked')) {
      deliveryCode = 'BOT_BLOCKED';
    } else if (telegramResponse.status === 403) {
      deliveryCode = 'BOT_CANNOT_MESSAGE_CHAT';
    }

    logError('Telegram rejected a recruitment notification', {
      applicationId,
      status: telegramResponse.status,
      errorCode: telegramResult?.error_code
    });
    throw new TelegramDeliveryError(deliveryCode, false);
  }

  return String(telegramResult.result?.message_id || '');
}

function pendingResponse(applicationId) {
  return jsonResponse({
    ok: false,
    pending: true,
    applicationId,
    message: 'Hồ sơ đã được ghi nhận và đang chờ xác nhận. Vui lòng không gửi lại.'
  }, 202, { 'Retry-After': '60' });
}

function deliveredResponse(applicationId, duplicate = false) {
  return jsonResponse({ ok: true, applicationId, ...(duplicate ? { duplicate: true } : {}) });
}

async function deliverRecruitmentSubmission(db, row, application, request, env) {
  row = await hydrateLegacyRecruitmentPayload(db, row, application, getSourcePath(request));
  if (row.notification_status === 'delivered') {
    return deliveredResponse(row.application_id, true);
  }
  if (row.notification_status === 'sending' || row.notification_status === 'uncertain') {
    return pendingResponse(row.application_id);
  }

  const attemptedAt = new Date().toISOString();
  const claimed = await db.prepare(`
    UPDATE recruitment_submissions
    SET notification_status = 'sending', notification_attempted_at = ?,
        notification_error_code = NULL, updated_at = ?
    WHERE application_id = ? AND notification_status IN ('pending', 'failed')
    RETURNING *
  `).bind(attemptedAt, attemptedAt, row.application_id).first();

  if (!claimed) {
    const current = await db.prepare(`
      SELECT * FROM recruitment_submissions WHERE application_id = ? LIMIT 1
    `).bind(row.application_id).first();
    return current?.notification_status === 'delivered'
      ? deliveredResponse(row.application_id, true)
      : pendingResponse(row.application_id);
  }

  const applicationForDelivery = {
    id: claimed.application_id,
    fullname: claimed.full_name,
    phone: claimed.phone_normalized,
    email: claimed.email,
    position: claimed.position,
    experience: claimed.experience
  };
  const telegramMessage = buildTelegramMessage(
    applicationForDelivery,
    claimed.source_path,
    new Date(claimed.created_at)
  );
  if (telegramMessage.length > 4096) {
    await db.prepare(`
      UPDATE recruitment_submissions
      SET notification_status = 'failed', notification_error_code = 'MESSAGE_TOO_LONG', updated_at = ?
      WHERE application_id = ? AND notification_status = 'sending'
    `).bind(new Date().toISOString(), claimed.application_id).run();
    return jsonResponse({
      ok: false,
      pending: false,
      applicationId: claimed.application_id,
      message: 'Nội dung hồ sơ quá dài.'
    }, 422);
  }

  let telegramMessageId;
  try {
    telegramMessageId = await sendToTelegram(env, telegramMessage, claimed.application_id);
  } catch (error) {
    const deliveryError = error instanceof TelegramDeliveryError
      ? error
      : new TelegramDeliveryError('TELEGRAM_UNCERTAIN', true);
    const notificationStatus = deliveryError.uncertain ? 'uncertain' : 'failed';
    try {
      await db.prepare(`
        UPDATE recruitment_submissions
        SET notification_status = ?, notification_error_code = ?, updated_at = ?
        WHERE application_id = ? AND notification_status = 'sending'
      `).bind(
        notificationStatus,
        deliveryError.code,
        new Date().toISOString(),
        claimed.application_id
      ).run();
    } catch {
      logError('Could not record Telegram recruitment failure', {
        applicationId: claimed.application_id
      });
    }
    return jsonResponse({
      ok: false,
      pending: deliveryError.uncertain,
      applicationId: claimed.application_id,
      message: deliveryError.uncertain
        ? 'Hồ sơ đã được ghi nhận nhưng chưa thể xác nhận trạng thái thông báo. Vui lòng không gửi lại.'
        : 'Chưa gửi được hồ sơ. Vui lòng thử lại với cùng yêu cầu.'
    }, 502);
  }

  try {
    const deliveredAt = new Date().toISOString();
    const result = await db.prepare(`
      UPDATE recruitment_submissions
      SET notification_status = 'delivered', notification_delivered_at = ?,
          notification_error_code = NULL, telegram_message_id = ?, updated_at = ?
      WHERE application_id = ? AND notification_status = 'sending'
    `).bind(
      deliveredAt,
      telegramMessageId || null,
      deliveredAt,
      claimed.application_id
    ).run();
    if (Number(result?.meta?.changes || 0) !== 1) return pendingResponse(claimed.application_id);
  } catch {
    logError('Could not confirm Telegram recruitment delivery', {
      applicationId: claimed.application_id
    });
    return pendingResponse(claimed.application_id);
  }

  return deliveredResponse(claimed.application_id);
}

export async function onRequest(context) {
  const { request, env } = context;

  if (request.method !== 'POST') {
    return jsonResponse(
      { ok: false, message: 'Phương thức không được hỗ trợ.' },
      405,
      { Allow: 'POST' }
    );
  }

  const requestUrl = new URL(request.url);
  if (request.headers.get('Origin') !== requestUrl.origin) {
    return jsonResponse({ ok: false, message: 'Nguồn gửi không hợp lệ.' }, 403);
  }

  try {
    const data = await readJsonBody(request);
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      throw new RequestError(400, 'Dữ liệu ứng tuyển không hợp lệ.');
    }

    const receivedAt = new Date();
    const applicationId = createApplicationId(receivedAt);
    if (
      data.website !== undefined
      && (typeof data.website !== 'string' || data.website.trim())
    ) {
      return jsonResponse({ ok: true, applicationId, suppressed: true });
    }

    if (Object.keys(data).some((field) => !ALLOWED_FIELDS.has(field))) {
      throw new RequestError(422, 'Dữ liệu ứng tuyển chứa trường không hợp lệ.');
    }

    const consent = normalizeConsent(data, receivedAt);

    const position = normalizeText(data.position, 'vị trí ứng tuyển', {
      required: true,
      min: 2,
      max: 100
    });
    if (!ALLOWED_POSITIONS.has(position)) {
      throw new RequestError(422, 'Vị trí ứng tuyển không hợp lệ.');
    }

    const application = {
      id: applicationId,
      fullname: normalizeText(data.fullname, 'họ tên', {
        required: true,
        min: 2,
        max: 100
      }),
      phone: normalizePhone(data.phone),
      email: normalizeEmail(data.email),
      position,
      experience: normalizeText(data.experience, 'kinh nghiệm / lời giới thiệu', {
        max: 2200
      })
    };

    const idempotencyKey = normalizeIdempotencyKey(data, request);
    const turnstileToken = normalizeTurnstileToken(data.turnstileToken);

    if (!env.LEADS_DB || !env.LEADS_HASH_SECRET) {
      logError('Recruitment rate-limit binding or hash secret is not configured');
      return jsonResponse(
        { ok: false, message: 'Kênh tiếp nhận hồ sơ đang được cấu hình.' },
        503
      );
    }
    if (!env.TURNSTILE_SECRET || !env.TELEGRAM_RECRUITMENT_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      logError('Recruitment Turnstile or Telegram secrets are not configured');
      return jsonResponse(
        { ok: false, message: 'Kênh tiếp nhận hồ sơ đang được cấu hình.' },
        503
      );
    }

    const db = typeof env.LEADS_DB.withSession === 'function'
      ? env.LEADS_DB.withSession('first-primary')
      : env.LEADS_DB;
    try {
      if (!await isRecruitmentStoreReady(db)) {
        logError('Recruitment persistence migration has not been applied');
        return jsonResponse(
          { ok: false, message: 'Kênh tiếp nhận hồ sơ đang được cấu hình.' },
          503
        );
      }
    } catch {
      logError('Recruitment persistence store is unavailable');
      return jsonResponse(
        { ok: false, message: 'Kênh tiếp nhận hồ sơ đang tạm gián đoạn.' },
        503
      );
    }

    const nowSeconds = Math.floor(receivedAt.getTime() / 1000);
    scheduleRecruitmentCleanup(context, env.LEADS_DB, nowSeconds);
    const rawIp = request.headers.get('CF-Connecting-IP') || '';
    const ipHash = await hmacSha256Hex(
      env.LEADS_HASH_SECRET,
      `recruitment-rate-limit:v1:${rawIp || 'unavailable'}`
    );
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
      idempotencyKey,
      requestHostname: requestUrl.hostname
    });

    const hashes = await makeRequestHashes(
      env.LEADS_HASH_SECRET,
      application,
      consent,
      idempotencyKey
    );
    const existing = await findByIdempotency(db, hashes.idempotencyHash);
    if (existing) {
      if (existing.request_hash !== hashes.requestHash) {
        throw new RequestError(409, 'Khóa chống gửi trùng đã được dùng cho một hồ sơ khác.');
      }
      return await deliverRecruitmentSubmission(db, existing, application, request, env);
    }

    const reservation = await reserveRecruitmentSubmission(db, {
      application,
      sourcePath: getSourcePath(request),
      consent,
      nowIso: receivedAt.toISOString(),
      ...hashes
    }, nowSeconds);
    if (!reservation.submission?.application_id) {
      throw new Error('RECRUITMENT_RESERVATION_NOT_CONFIRMED');
    }
    if (reservation.submission.request_hash !== hashes.requestHash) {
      throw new RequestError(409, 'Khóa chống gửi trùng đã được dùng cho một hồ sơ khác.');
    }
    return await deliverRecruitmentSubmission(
      db,
      reservation.submission,
      application,
      request,
      env
    );
  } catch (error) {
    if (error instanceof RequestError) {
      return jsonResponse({ ok: false, message: error.message }, error.status);
    }

    logError('Unexpected recruitment request failure', {
      errorName: error instanceof Error ? error.name : 'unknown'
    });
    return jsonResponse(
      { ok: false, message: 'Hệ thống đang bận. Vui lòng thử lại sau.' },
      500
    );
  }
}

export const __test = Object.freeze({
  normalizePhone,
  normalizeEmail,
  normalizeConsent,
  normalizeIdempotencyKey,
  normalizeTurnstileToken,
  isAllowedTurnstileHostname,
  verifyTurnstile,
  hmacSha256Hex,
  makeRequestHashes,
  consumeRateLimit,
  cleanupExpiredRecruitmentData
});
