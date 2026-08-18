const MAX_BODY_BYTES = 12 * 1024;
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
  'website'
]);
const RESPONSE_HEADERS = {
  'Content-Type': 'application/json; charset=UTF-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
};

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

class TelegramDeliveryError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...RESPONSE_HEADERS, ...extraHeaders }
  });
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

  return phone;
}

function normalizeEmail(value) {
  const email = normalizeText(value, 'email', { max: 160 });
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new RequestError(422, 'Email không hợp lệ.');
  }
  return email;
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

function buildTelegramMessage(application, request, receivedAt) {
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
    `Nguồn: ${getSourcePath(request)}`
  ].join('\n');
}

async function sendToTelegram(env, text, applicationId) {
  const controller = new AbortController();
  const requestTimeout = setTimeout(() => controller.abort(), 10000);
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
  } finally {
    clearTimeout(requestTimeout);
  }

  const telegramResult = await telegramResponse.json().catch(() => null);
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

    console.error('Telegram rejected a recruitment notification', {
      applicationId,
      status: telegramResponse.status,
      errorCode: telegramResult?.error_code
    });
    throw new TelegramDeliveryError(deliveryCode);
  }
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
      return jsonResponse({ ok: true, applicationId });
    }

    if (Object.keys(data).some((field) => !ALLOWED_FIELDS.has(field))) {
      throw new RequestError(422, 'Dữ liệu ứng tuyển chứa trường không hợp lệ.');
    }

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

    if (!env.TELEGRAM_RECRUITMENT_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      console.error('Telegram recruitment secrets are not configured');
      return jsonResponse(
        { ok: false, message: 'Kênh tiếp nhận hồ sơ đang được cấu hình.' },
        503
      );
    }

    try {
      const telegramMessage = buildTelegramMessage(application, request, receivedAt);
      if (telegramMessage.length > 4096) {
        throw new RequestError(422, 'Nội dung hồ sơ quá dài.');
      }
      await sendToTelegram(env, telegramMessage, application.id);
    } catch (error) {
      if (error instanceof RequestError) throw error;

      return jsonResponse(
        {
          ok: false,
          message: 'Chưa gửi được thông tin ứng tuyển. Vui lòng thử lại.'
        },
        502
      );
    }

    return jsonResponse({ ok: true, applicationId: application.id });
  } catch (error) {
    if (error instanceof RequestError) {
      return jsonResponse({ ok: false, message: error.message }, error.status);
    }

    console.error('Unexpected recruitment request failure');
    return jsonResponse(
      { ok: false, message: 'Hệ thống đang bận. Vui lòng thử lại sau.' },
      500
    );
  }
}
