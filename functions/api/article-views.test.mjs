import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const source = await readFile(new URL('./article-views.js', import.meta.url), 'utf8');
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const { onRequest } = await import(moduleUrl);

let databaseCalls = 0;
const database = {
  prepare() {
    return {
      bind() {
        return this;
      }
    };
  },
  async batch() {
    databaseCalls += 1;
    return [{ success: true }, { results: [{ view_count: 2 }] }];
  }
};

function postRequest(body, headers = {}) {
  const requestInit = {
    method: 'POST',
    headers: {
      Origin: 'https://dongyphambatuan.com',
      'Content-Type': 'application/json',
      ...headers
    },
    body
  };
  if (body instanceof ReadableStream) requestInit.duplex = 'half';
  return new Request('https://dongyphambatuan.com/api/article-views', requestInit);
}

const crossOriginResponse = await onRequest({
  request: postRequest('{}', { Origin: 'https://attacker.example' }),
  env: { ARTICLE_VIEWS_DB: database }
});
assert.equal(crossOriginResponse.status, 403);
assert.equal(databaseCalls, 0);

const invalidMediaResponse = await onRequest({
  request: postRequest('{}', { 'Content-Type': 'application/jsonp' }),
  env: { ARTICLE_VIEWS_DB: database }
});
assert.equal(invalidMediaResponse.status, 415);
assert.equal(databaseCalls, 0);

const oversizedStream = new ReadableStream({
  start(controller) {
    controller.enqueue(new Uint8Array(1024));
    controller.enqueue(new Uint8Array(1025));
    controller.close();
  }
});
const oversizedResponse = await onRequest({
  request: postRequest(oversizedStream),
  env: { ARTICLE_VIEWS_DB: database }
});
assert.equal(oversizedResponse.status, 413);
assert.equal(databaseCalls, 0, 'chunked oversized bodies must be rejected before D1');

const validResponse = await onRequest({
  request: postRequest(JSON.stringify({ articleId: 'bai-viet-hop-le' })),
  env: { ARTICLE_VIEWS_DB: database }
});
assert.equal(validResponse.status, 200);
assert.deepEqual(await validResponse.json(), {
  ok: true,
  articleId: 'bai-viet-hop-le',
  views: 2
});
assert.equal(databaseCalls, 1);

console.log('article-views.js focused checks passed');
