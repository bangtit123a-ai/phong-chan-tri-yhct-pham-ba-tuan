const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff'
};

const MAX_ARTICLE_IDS = 50;
const MAX_BODY_BYTES = 2048;
const ARTICLE_ID_PATTERN = /^[a-z0-9](?:[a-z0-9-]{0,158}[a-z0-9])?$/;

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), { status, headers: JSON_HEADERS });
}

function normalizeArticleIds(value) {
  const ids = String(value || '')
    .split(',')
    .map(id => id.trim().toLowerCase())
    .filter(Boolean);

  return [...new Set(ids)].slice(0, MAX_ARTICLE_IDS);
}

function hasValidArticleIds(ids) {
  return ids.length > 0 && ids.every(id => ARTICLE_ID_PATTERN.test(id));
}

async function getViewCounts(database, articleIds) {
  const placeholders = articleIds.map(() => '?').join(', ');
  const result = await database
    .prepare(`SELECT article_id, view_count FROM article_views WHERE article_id IN (${placeholders})`)
    .bind(...articleIds)
    .all();

  const counts = Object.fromEntries(articleIds.map(id => [id, 0]));
  for (const row of result.results || []) {
    counts[row.article_id] = Math.max(0, Number(row.view_count) || 0);
  }

  return counts;
}

async function handleGet(request, database) {
  const articleIds = normalizeArticleIds(new URL(request.url).searchParams.get('ids'));
  if (!hasValidArticleIds(articleIds)) {
    return jsonResponse({ ok: false, message: 'Danh sách bài viết không hợp lệ.' }, 400);
  }

  const counts = await getViewCounts(database, articleIds);
  return jsonResponse({ ok: true, counts });
}

async function readBoundedJson(request) {
  const mediaType = String(request.headers.get('Content-Type') || '')
    .split(';', 1)[0]
    .trim()
    .toLowerCase();
  if (mediaType !== 'application/json') {
    throw Object.assign(new Error('INVALID_CONTENT_TYPE'), { status: 415 });
  }
  const declaredLength = Number(request.headers.get('Content-Length') || 0);
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    throw Object.assign(new Error('BODY_TOO_LARGE'), { status: 413 });
  }
  if (!request.body) {
    throw Object.assign(new Error('INVALID_JSON'), { status: 400 });
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let rawBody = '';
  let totalBytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel();
      throw Object.assign(new Error('BODY_TOO_LARGE'), { status: 413 });
    }
    rawBody += decoder.decode(value, { stream: true });
  }
  rawBody += decoder.decode();

  try {
    return JSON.parse(rawBody);
  } catch {
    throw Object.assign(new Error('INVALID_JSON'), { status: 400 });
  }
}

async function handlePost(request, database) {
  const requestOrigin = new URL(request.url).origin;
  const origin = request.headers.get('Origin');
  if (!origin || origin !== requestOrigin) {
    return jsonResponse({ ok: false, message: 'Yêu cầu không hợp lệ.' }, 403);
  }

  let body;
  try {
    body = await readBoundedJson(request);
  } catch (error) {
    if (error?.status === 413) {
      return jsonResponse({ ok: false, message: 'Dữ liệu gửi lên quá lớn.' }, 413);
    }
    if (error?.status === 415) {
      return jsonResponse({ ok: false, message: 'Dữ liệu gửi lên không hợp lệ.' }, 415);
    }
    return jsonResponse({ ok: false, message: 'Dữ liệu gửi lên không hợp lệ.' }, 400);
  }

  const articleId = String(body?.articleId || '').trim().toLowerCase();
  if (!ARTICLE_ID_PATTERN.test(articleId)) {
    return jsonResponse({ ok: false, message: 'Bài viết không hợp lệ.' }, 400);
  }

  const [, readResult] = await database.batch([
    database.prepare(`
      INSERT INTO article_views (article_id, view_count, updated_at)
      VALUES (?, 1, CURRENT_TIMESTAMP)
      ON CONFLICT(article_id) DO UPDATE SET
        view_count = article_views.view_count + 1,
        updated_at = CURRENT_TIMESTAMP
    `).bind(articleId),
    database.prepare('SELECT view_count FROM article_views WHERE article_id = ?').bind(articleId)
  ]);

  const views = Math.max(0, Number(readResult?.results?.[0]?.view_count) || 0);
  return jsonResponse({ ok: true, articleId, views });
}

export async function onRequest({ request, env }) {
  if (!env.ARTICLE_VIEWS_DB) {
    return jsonResponse({ ok: false, message: 'Bộ đếm lượt đọc chưa được cấu hình.' }, 503);
  }

  try {
    if (request.method === 'GET') return await handleGet(request, env.ARTICLE_VIEWS_DB);
    if (request.method === 'POST') return await handlePost(request, env.ARTICLE_VIEWS_DB);

    return new Response(null, {
      status: 405,
      headers: { ...JSON_HEADERS, Allow: 'GET, POST' }
    });
  } catch (error) {
    console.error('Article view counter failed', error);
    return jsonResponse({ ok: false, message: 'Không thể cập nhật lượt đọc lúc này.' }, 500);
  }
}
