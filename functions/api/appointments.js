const MAX_BODY_BYTES = 12 * 1024;
const DEFAULT_SERVICE = 'Khám & Tư Vấn YHCT';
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
  if (!contentType.toLowerCase().includes('application/json')) {
    throw new RequestError(415, 'Yêu cầu phải dùng định dạng JSON.');
  }

  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    throw new RequestError(413, 'Dữ liệu gửi lên quá lớn.');
  }

  if (!request.body) {
    throw new RequestError(400, 'Thiếu dữ liệu đặt lịch.');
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
    throw new RequestError(400, 'Dữ liệu đặt lịch không hợp lệ.');
  }
}

function normalizeText(value, fieldName, { required = false, min = 0, max }) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') {
    throw new RequestError(422, `${fieldName} không hợp lệ.`);
  }

  const normalized = value.trim().replace(/\s+/g, ' ');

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
  const todayValues = Object.fromEntries(todayParts.map(({ type, value }) => [type, value]));
  const today = `${todayValues.year}-${todayValues.month}-${todayValues.day}`;
  if (date < today) {
    throw new RequestError(422, 'Ngày hẹn không thể là ngày đã qua.');
  }

  return date;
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
  const randomCode = crypto.randomUUID().replace(/-/g, '').slice(0, 6).toUpperCase();

  return `PT-${dateCode}-${randomCode}`;
}

function getSourcePath(request) {
  const requestUrl = new URL(request.url);
  const referer = request.headers.get('Referer');
  if (!referer) return '/';

  try {
    const refererUrl = new URL(referer);
    return refererUrl.origin === requestUrl.origin ? refererUrl.pathname : '/';
  } catch {
    return '/';
  }
}

function buildTelegramMessage(appointment, request, receivedAt) {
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
    `Bác sĩ / lương y yêu cầu: ${appointment.doctor || 'Không chỉ định'}`,
    `Ngày hẹn: ${appointment.date || 'Chưa chọn'}`,
    `Khung giờ: ${appointment.time || 'Chưa chọn'}`,
    `Triệu chứng / ghi chú: ${appointment.note || 'Không có'}`,
    `Thời điểm gửi: ${receivedTime}`,
    `Nguồn: ${getSourcePath(request)}`
  ].join('\n');
}

async function sendToTelegram(env, text) {
  const telegramResponse = await fetch(
    `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=UTF-8' },
      body: JSON.stringify({
        chat_id: env.TELEGRAM_CHAT_ID,
        text,
        protect_content: true,
        disable_web_page_preview: true
      })
    }
  );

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

    console.error('Telegram rejected an appointment notification', {
      status: telegramResponse.status,
      errorCode: telegramResult?.error_code,
      description: telegramResult?.description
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
      throw new RequestError(400, 'Dữ liệu đặt lịch không hợp lệ.');
    }

    const receivedAt = new Date();
    const appointment = {
      id: createAppointmentId(receivedAt),
      fullname: normalizeText(data.fullname, 'họ tên', {
        required: true,
        min: 2,
        max: 100
      }),
      phone: normalizePhone(data.phone),
      service: normalizeText(data.service, 'chuyên khoa', { max: 120 }) || DEFAULT_SERVICE,
      doctor: normalizeText(data.doctor, 'bác sĩ / lương y', { max: 100 }),
      date: normalizeDate(data.date),
      time: normalizeText(data.time, 'khung giờ', { max: 80 }),
      note: normalizeText(data.note, 'triệu chứng / ghi chú', { max: 1800 })
    };

    const honeypot = normalizeText(data.website, 'thông tin xác minh', { max: 200 });
    if (honeypot) {
      return jsonResponse({ ok: true, appointmentId: appointment.id });
    }

    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      console.error('Telegram appointment secrets are not configured');
      return jsonResponse(
        { ok: false, message: 'Kênh tiếp nhận lịch hẹn đang được cấu hình.' },
        503
      );
    }

    try {
      await sendToTelegram(env, buildTelegramMessage(appointment, request, receivedAt));
    } catch (error) {
      return jsonResponse(
        {
          ok: false,
          message: 'Chưa gửi được lịch hẹn. Vui lòng thử lại.',
          reason: error instanceof TelegramDeliveryError
            ? error.code
            : 'TELEGRAM_UNAVAILABLE'
        },
        502
      );
    }

    return jsonResponse({ ok: true, appointmentId: appointment.id });
  } catch (error) {
    if (error instanceof RequestError) {
      return jsonResponse({ ok: false, message: error.message }, error.status);
    }

    console.error('Unexpected appointment request failure');
    return jsonResponse(
      { ok: false, message: 'Hệ thống đang bận. Vui lòng thử lại sau.' },
      500
    );
  }
}
