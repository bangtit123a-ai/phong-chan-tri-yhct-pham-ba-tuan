import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

const source = await readFile(
  new URL('../functions/api/recruitment.js', import.meta.url),
  'utf8'
);
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const { __test, onRequest } = await import(moduleUrl);

assert.equal(__test.normalizePhone('0912 345 678'), '+84912345678');
assert.equal(__test.normalizePhone('+84 912.345.678'), '+84912345678');
assert.throws(() => __test.normalizePhone('123456789'), /không hợp lệ/);

const hashApplication = {
  fullname: 'Nguyễn Văn An',
  phone: '+84912345678',
  email: 'applicant@example.test',
  position: 'Bác sĩ Y học cổ truyền',
  experience: 'Ba năm kinh nghiệm.'
};
const firstHashes = await __test.makeRequestHashes(
  'unit-test-hmac-key',
  hashApplication,
  {
    at: '2026-08-21T10:00:00.000Z',
    clientAt: '2026-08-21T09:59:58.000Z',
    policyVersion: '2026-08-21'
  },
  '428bc27b-fb29-40f2-8a61-651dedf8f10b'
);
const replayHashes = await __test.makeRequestHashes(
  'unit-test-hmac-key',
  hashApplication,
  {
    at: '2026-08-21T10:01:00.000Z',
    clientAt: '2026-08-21T10:00:58.000Z',
    policyVersion: '2026-08-21'
  },
  '428bc27b-fb29-40f2-8a61-651dedf8f10b'
);
assert.deepEqual(
  firstHashes,
  replayHashes,
  'client consent timestamp must not change the logical request hash'
);

const originalFetch = globalThis.fetch;
let unexpectedFetches = 0;
globalThis.fetch = async () => {
  unexpectedFetches += 1;
  throw new Error('Unexpected fetch');
};

function uuidFor(sequence) {
  return `00000000-0000-4000-8000-${String(sequence).padStart(12, '0')}`;
}

const basePayload = {
  fullname: 'Nguyễn Văn An',
  phone: '0912345678',
  email: 'applicant@example.test',
  position: 'Bác sĩ Y học cổ truyền',
  experience: 'Ba năm kinh nghiệm khám và chăm sóc người bệnh.',
  privacyConsent: true,
  privacyConsentAt: new Date().toISOString(),
  privacyPolicyVersion: '2026-08-21',
  idempotencyKey: uuidFor(1),
  turnstileToken: 'test-turnstile-token',
  website: ''
};

function createRequest(
  payload,
  ip = '203.0.113.20',
  { headerKey = payload.idempotencyKey, origin = 'https://dongyphambatuan.com' } = {}
) {
  const headers = {
    Origin: origin,
    'Content-Type': 'application/json',
    'CF-Connecting-IP': ip
  };
  if (headerKey) headers['Idempotency-Key'] = headerKey;
  return new Request('https://dongyphambatuan.com/api/recruitment', {
    method: 'POST',
    headers,
    body: JSON.stringify(payload)
  });
}

const honeypotResponse = await onRequest({
  request: createRequest({ website: 'https://spam.example' }),
  env: {}
});
assert.equal(honeypotResponse.status, 200);
const honeypotResult = await honeypotResponse.json();
assert.equal(honeypotResult.ok, true);
assert.equal(honeypotResult.suppressed, true);
assert.match(honeypotResult.applicationId, /^TD-/);
assert.equal(unexpectedFetches, 0);

const crossOriginResponse = await onRequest({
  request: createRequest({}, '203.0.113.20', { origin: 'https://attacker.example' }),
  env: {}
});
assert.equal(crossOriginResponse.status, 403);

const oversizedResponse = await onRequest({
  request: new Request('https://dongyphambatuan.com/api/recruitment', {
    method: 'POST',
    headers: {
      Origin: 'https://dongyphambatuan.com',
      'Content-Type': 'application/json',
      'Content-Length': String(12 * 1024 + 1)
    },
    body: '{}'
  }),
  env: {}
});
assert.equal(oversizedResponse.status, 413);

const missingHeaderResponse = await onRequest({
  request: createRequest(basePayload, '203.0.113.20', { headerKey: '' }),
  env: {}
});
assert.equal(missingHeaderResponse.status, 422);

const payloadWithoutKey = { ...basePayload };
delete payloadWithoutKey.idempotencyKey;
const missingBodyKeyResponse = await onRequest({
  request: createRequest(payloadWithoutKey, '203.0.113.20', { headerKey: uuidFor(1) }),
  env: {}
});
assert.equal(missingBodyKeyResponse.status, 422);

const mismatchedKeyResponse = await onRequest({
  request: createRequest(basePayload, '203.0.113.20', { headerKey: uuidFor(2) }),
  env: {}
});
assert.equal(mismatchedKeyResponse.status, 409);
assert.equal(unexpectedFetches, 0);

const invalidConsentPayloads = [
  { ...basePayload, privacyConsent: false },
  { ...basePayload, privacyPolicyVersion: undefined },
  { ...basePayload, privacyPolicyVersion: '2026-08-20' },
  { ...basePayload, privacyConsentAt: undefined },
  { ...basePayload, privacyConsentAt: '2026-08-21' },
  { ...basePayload, privacyConsentAt: '2026-02-31T10:00:00.000Z' },
  { ...basePayload, privacyConsentAt: new Date(Date.now() + 6 * 60 * 1000).toISOString() },
  {
    ...basePayload,
    privacyConsentAt: new Date(Date.now() - 24 * 60 * 60 * 1000 - 1000).toISOString()
  }
];
for (const payload of invalidConsentPayloads) {
  const response = await onRequest({ request: createRequest(payload), env: {} });
  assert.equal(response.status, 422);
}

const missingBindingResponse = await onRequest({ request: createRequest(basePayload), env: {} });
assert.equal(missingBindingResponse.status, 503);

const migration1 = await readFile(new URL('./0001_leads.sql', import.meta.url), 'utf8');
const migration2 = await readFile(
  new URL('./0002_recruitment_idempotency.sql', import.meta.url),
  'utf8'
);
const migration3 = await readFile(
  new URL('./0003_recruitment_recovery_payload.sql', import.meta.url),
  'utf8'
);
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(migration1);
sqlite.exec(migration2);

const d1 = {
  prepare(sql) {
    const statement = sqlite.prepare(sql);
    let values = [];
    return {
      bind(...boundValues) {
        values = boundValues;
        return this;
      },
      async first() {
        return statement.get(...values) || null;
      },
      async run() {
        const result = statement.run(...values);
        return { success: true, meta: { changes: Number(result.changes) } };
      }
    };
  },
  async batch(statements) {
    return Promise.all(statements.map((statement) => statement.run()));
  },
  withSession() {
    return this;
  }
};

const missingRecoveryMigrationResponse = await onRequest({
  request: createRequest({ ...basePayload, idempotencyKey: uuidFor(7) }),
  env: {
    LEADS_DB: d1,
    LEADS_HASH_SECRET: 'recruitment-integration-hmac-key',
    TURNSTILE_SECRET: 'turnstile-secret',
    TELEGRAM_RECRUITMENT_BOT_TOKEN: 'recruitment-bot-token',
    TELEGRAM_CHAT_ID: 'telegram-chat'
  },
  waitUntil() {
    throw new Error('cleanup must not run before migration readiness is confirmed');
  }
});
assert.equal(missingRecoveryMigrationResponse.status, 503);
assert.equal(unexpectedFetches, 0);

sqlite.exec(migration3);

const env = {
  LEADS_DB: d1,
  LEADS_HASH_SECRET: 'recruitment-integration-hmac-key',
  TURNSTILE_SECRET: 'turnstile-secret',
  TELEGRAM_RECRUITMENT_BOT_TOKEN: 'recruitment-bot-token',
  TELEGRAM_CHAT_ID: 'telegram-chat'
};

function createContext(request, tasks = []) {
  return {
    request,
    env,
    waitUntil(promise) {
      tasks.push(promise);
    }
  };
}

const configuredHoneypotTasks = [];
const configuredHoneypotResponse = await onRequest(createContext(
  createRequest({ website: 'spam' }),
  configuredHoneypotTasks
));
await Promise.all(configuredHoneypotTasks);
assert.equal(configuredHoneypotResponse.status, 200);
assert.equal((await configuredHoneypotResponse.json()).suppressed, true);
assert.equal(
  sqlite.prepare('SELECT COUNT(*) AS count FROM recruitment_submissions').get().count,
  0,
  'honeypot submissions must not be persisted'
);
assert.equal(unexpectedFetches, 0);

const missingTurnstilePayload = { ...basePayload };
delete missingTurnstilePayload.turnstileToken;
const missingTurnstileResponse = await onRequest(createContext(
  createRequest(missingTurnstilePayload)
));
assert.equal(missingTurnstileResponse.status, 422);
assert.equal(unexpectedFetches, 0);

const legacyPayload = {
  ...basePayload,
  phone: '0991234567',
  privacyConsentAt: new Date().toISOString(),
  idempotencyKey: uuidFor(8)
};
const legacyApplication = {
  fullname: legacyPayload.fullname,
  phone: '+84991234567',
  email: legacyPayload.email,
  position: legacyPayload.position,
  experience: legacyPayload.experience
};
const legacyHashes = await __test.makeRequestHashes(
  env.LEADS_HASH_SECRET,
  legacyApplication,
  { policyVersion: legacyPayload.privacyPolicyVersion },
  legacyPayload.idempotencyKey
);
const legacyApplicationId = 'TD-20260821-LEGACY';
const legacyCreatedAt = new Date().toISOString();
const legacyCreatedAtEpoch = Math.floor(Date.now() / 1000);
sqlite.prepare(`
  INSERT INTO recruitment_submissions (
    application_id, idempotency_key_hash, request_hash,
    consent_at, consent_client_at, consent_policy_version,
    notification_status, created_at, created_at_epoch, updated_at,
    retention_delete_after
  ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?)
`).run(
  legacyApplicationId,
  legacyHashes.idempotencyHash,
  legacyHashes.requestHash,
  legacyCreatedAt,
  legacyPayload.privacyConsentAt,
  legacyPayload.privacyPolicyVersion,
  legacyCreatedAt,
  legacyCreatedAtEpoch,
  legacyCreatedAt,
  legacyCreatedAtEpoch + 365 * 24 * 60 * 60
);
assert.equal(
  sqlite.prepare('SELECT full_name FROM recruitment_submissions WHERE application_id = ?')
    .get(legacyApplicationId).full_name,
  null,
  'a row created under migration 0002 starts without recovery columns'
);

let legacyTelegramCalls = 0;
globalThis.fetch = async (url, options) => {
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    return new Response(JSON.stringify({
      success: true,
      action: 'recruitment',
      hostname: 'dongyphambatuan.com'
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  if (String(url).startsWith('https://api.telegram.org/')) {
    legacyTelegramCalls += 1;
    const message = JSON.parse(options.body).text;
    assert.match(message, /Nguyễn Văn An/);
    assert.match(message, /\+84991234567/);
    return new Response(JSON.stringify({ ok: true, result: { message_id: 300 } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  throw new Error(`Unexpected URL: ${url}`);
};
const legacyTasks = [];
const legacyResponse = await onRequest(createContext(
  createRequest(legacyPayload, '203.0.113.27'),
  legacyTasks
));
await Promise.all(legacyTasks);
assert.equal(legacyResponse.status, 200);
assert.equal((await legacyResponse.json()).applicationId, legacyApplicationId);
assert.equal(legacyTelegramCalls, 1);
const hydratedLegacy = sqlite.prepare(`
  SELECT full_name, phone_normalized, email, position, experience,
         source_path, notification_status
  FROM recruitment_submissions
  WHERE application_id = ?
`).get(legacyApplicationId);
assert.equal(hydratedLegacy.full_name, legacyApplication.fullname);
assert.equal(hydratedLegacy.phone_normalized, legacyApplication.phone);
assert.equal(hydratedLegacy.email, legacyApplication.email);
assert.equal(hydratedLegacy.position, legacyApplication.position);
assert.equal(hydratedLegacy.experience, legacyApplication.experience);
assert.equal(hydratedLegacy.source_path, '/pages/tuyen-dung.html');
assert.equal(hydratedLegacy.notification_status, 'delivered');

let invalidTurnstileCalls = 0;
const submissionCountBeforeInvalidTurnstile = sqlite
  .prepare('SELECT COUNT(*) AS count FROM recruitment_submissions')
  .get().count;
globalThis.fetch = async (url) => {
  assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  invalidTurnstileCalls += 1;
  return new Response(JSON.stringify({
    success: true,
    action: 'appointment',
    hostname: 'dongyphambatuan.com'
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
const invalidTasks = [];
const invalidTurnstileResponse = await onRequest(createContext(
  createRequest({ ...basePayload, idempotencyKey: uuidFor(3) }, '203.0.113.21'),
  invalidTasks
));
await Promise.all(invalidTasks);
assert.equal(invalidTurnstileResponse.status, 422);
assert.equal(invalidTurnstileCalls, 1);
assert.equal(
  sqlite.prepare('SELECT COUNT(*) AS count FROM recruitment_submissions').get().count,
  submissionCountBeforeInvalidTurnstile,
  'an invalid Turnstile result must not create a submission'
);

let validTurnstileCalls = 0;
let validTelegramCalls = 0;
globalThis.fetch = async (url, options) => {
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    validTurnstileCalls += 1;
    assert.match(String(options.body), /secret=turnstile-secret/);
    assert.match(String(options.body), /remoteip=203.0.113.22/);
    assert.match(String(options.body), /idempotency_key=00000000-0000-4000-8000-000000000001/);
    return new Response(JSON.stringify({
      success: true,
      action: 'recruitment',
      hostname: 'dongyphambatuan.com'
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  if (String(url).startsWith('https://api.telegram.org/')) {
    validTelegramCalls += 1;
    const durableBeforeDelivery = sqlite.prepare(`
      SELECT full_name, phone_normalized, email, position, experience,
             source_path, notification_status
      FROM recruitment_submissions
      WHERE phone_normalized = ?
    `).get('+84912345678');
    assert.equal(durableBeforeDelivery.full_name, basePayload.fullname);
    assert.equal(durableBeforeDelivery.email, basePayload.email);
    assert.equal(durableBeforeDelivery.position, basePayload.position);
    assert.equal(durableBeforeDelivery.experience, basePayload.experience);
    assert.equal(durableBeforeDelivery.source_path, '/pages/tuyen-dung.html');
    assert.equal(durableBeforeDelivery.notification_status, 'sending');
    return new Response(JSON.stringify({ ok: true, result: { message_id: 301 } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  throw new Error(`Unexpected URL: ${url}`);
};

const validTasks = [];
const validResponse = await onRequest(createContext(
  createRequest(basePayload, '203.0.113.22'),
  validTasks
));
await Promise.all(validTasks);
assert.equal(validResponse.status, 200);
const validResult = await validResponse.json();
assert.equal(validResult.ok, true);
assert.equal(validResult.duplicate, undefined);
assert.match(validResult.applicationId, /^TD-/);

const replayTasks = [];
const replayResponse = await onRequest(createContext(
  createRequest({
    ...basePayload,
    privacyConsentAt: new Date(Date.now() - 1000).toISOString()
  }, '203.0.113.22'),
  replayTasks
));
await Promise.all(replayTasks);
assert.equal(replayResponse.status, 200);
const replayResult = await replayResponse.json();
assert.equal(replayResult.ok, true);
assert.equal(replayResult.duplicate, true);
assert.equal(replayResult.applicationId, validResult.applicationId);
assert.equal(validTurnstileCalls, 2);
assert.equal(validTelegramCalls, 1, 'delivered replay must not resend Telegram');

const conflictTasks = [];
const conflictResponse = await onRequest(createContext(
  createRequest({ ...basePayload, experience: 'Nội dung khác.' }, '203.0.113.22'),
  conflictTasks
));
await Promise.all(conflictTasks);
assert.equal(conflictResponse.status, 409);
assert.equal(validTelegramCalls, 1);

const storedSubmission = sqlite.prepare(`
  SELECT application_id, consent_policy_version, notification_status,
         telegram_message_id, idempotency_key_hash, request_hash,
         full_name, phone_normalized, email, position, experience, source_path
  FROM recruitment_submissions
  WHERE application_id = ?
`).get(validResult.applicationId);
assert.equal(storedSubmission.consent_policy_version, '2026-08-21');
assert.equal(storedSubmission.notification_status, 'delivered');
assert.equal(storedSubmission.telegram_message_id, '301');
assert.equal(storedSubmission.idempotency_key_hash.length, 64);
assert.equal(storedSubmission.request_hash.length, 64);
assert.equal(storedSubmission.full_name, basePayload.fullname);
assert.equal(storedSubmission.phone_normalized, '+84912345678');
assert.equal(storedSubmission.email, basePayload.email);
assert.equal(storedSubmission.position, basePayload.position);
assert.equal(storedSubmission.experience, basePayload.experience);
assert.equal(storedSubmission.source_path, '/pages/tuyen-dung.html');

const uncertainPayload = {
  ...basePayload,
  phone: '0987654321',
  idempotencyKey: uuidFor(4)
};
let uncertainTelegramCalls = 0;
globalThis.fetch = async (url) => {
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    return new Response(JSON.stringify({
      success: true,
      action: 'recruitment',
      hostname: 'dongyphambatuan.com'
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  if (String(url).startsWith('https://api.telegram.org/')) {
    uncertainTelegramCalls += 1;
    throw new TypeError('simulated ambiguous network failure');
  }
  throw new Error(`Unexpected URL: ${url}`);
};

const uncertainTasks = [];
function createUncertainContext() {
  return createContext(createRequest(uncertainPayload, '203.0.113.23'), uncertainTasks);
}

const uncertainResponse = await onRequest(createUncertainContext());
await Promise.all(uncertainTasks.splice(0));
assert.equal(uncertainResponse.status, 502);
const uncertainResult = await uncertainResponse.json();
assert.equal(uncertainResult.ok, false);
assert.equal(uncertainResult.pending, true);
assert.match(uncertainResult.applicationId, /^TD-/);
const uncertainStored = sqlite.prepare(`
  SELECT full_name, phone_normalized, email, position, experience,
         source_path, notification_status
  FROM recruitment_submissions
  WHERE application_id = ?
`).get(uncertainResult.applicationId);
assert.equal(uncertainStored.full_name, uncertainPayload.fullname);
assert.equal(uncertainStored.phone_normalized, '+84987654321');
assert.equal(uncertainStored.email, uncertainPayload.email);
assert.equal(uncertainStored.position, uncertainPayload.position);
assert.equal(uncertainStored.experience, uncertainPayload.experience);
assert.equal(uncertainStored.source_path, '/pages/tuyen-dung.html');
assert.equal(uncertainStored.notification_status, 'uncertain');

const uncertainReplayResponse = await onRequest(createUncertainContext());
await Promise.all(uncertainTasks.splice(0));
assert.equal(uncertainReplayResponse.status, 202);
const uncertainReplayResult = await uncertainReplayResponse.json();
assert.equal(uncertainReplayResult.pending, true);
assert.equal(uncertainReplayResult.applicationId, uncertainResult.applicationId);
assert.equal(uncertainTelegramCalls, 1, 'uncertain delivery must never auto-resend Telegram');

const malformedTelegramPayload = {
  ...basePayload,
  phone: '0934567890',
  idempotencyKey: uuidFor(6)
};
let malformedTelegramCalls = 0;
globalThis.fetch = async (url) => {
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    return new Response(JSON.stringify({
      success: true,
      action: 'recruitment',
      hostname: 'dongyphambatuan.com'
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  if (String(url).startsWith('https://api.telegram.org/')) {
    malformedTelegramCalls += 1;
    return new Response('not-json', { status: 200, headers: { 'Content-Type': 'text/plain' } });
  }
  throw new Error(`Unexpected URL: ${url}`);
};
const malformedTelegramTasks = [];
function createMalformedTelegramContext() {
  return createContext(
    createRequest(malformedTelegramPayload, '203.0.113.26'),
    malformedTelegramTasks
  );
}
const malformedTelegramResponse = await onRequest(createMalformedTelegramContext());
await Promise.all(malformedTelegramTasks.splice(0));
assert.equal(malformedTelegramResponse.status, 502);
const malformedTelegramResult = await malformedTelegramResponse.json();
assert.equal(malformedTelegramResult.pending, true);
const malformedTelegramReplay = await onRequest(createMalformedTelegramContext());
await Promise.all(malformedTelegramTasks.splice(0));
assert.equal(malformedTelegramReplay.status, 202);
assert.equal(malformedTelegramCalls, 1, 'an unreadable success response is delivery-uncertain');

const explicitFailurePayload = {
  ...basePayload,
  phone: '0976543210',
  idempotencyKey: uuidFor(5)
};
const explicitConsentTimes = [
  new Date(Date.now() - 2000).toISOString(),
  new Date(Date.now() - 1000).toISOString()
];
let explicitAttempt = 0;
let explicitTelegramCalls = 0;
globalThis.fetch = async (url) => {
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    return new Response(JSON.stringify({
      success: true,
      action: 'recruitment',
      hostname: 'dongyphambatuan.com'
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  if (String(url).startsWith('https://api.telegram.org/')) {
    explicitTelegramCalls += 1;
    if (explicitTelegramCalls === 1) {
      return new Response(JSON.stringify({
        ok: false,
        error_code: 400,
        description: 'Bad Request: chat not found'
      }), { status: 400, headers: { 'Content-Type': 'application/json' } });
    }
    return new Response(JSON.stringify({ ok: true, result: { message_id: 302 } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  throw new Error(`Unexpected URL: ${url}`);
};

const explicitTasks = [];
function createExplicitFailureContext() {
  const privacyConsentAt = explicitConsentTimes[explicitAttempt];
  explicitAttempt += 1;
  return createContext(createRequest({
    ...explicitFailurePayload,
    privacyConsentAt
  }, '203.0.113.24'), explicitTasks);
}

const explicitFailureResponse = await onRequest(createExplicitFailureContext());
await Promise.all(explicitTasks.splice(0));
assert.equal(explicitFailureResponse.status, 502);
const explicitFailureResult = await explicitFailureResponse.json();
assert.equal(explicitFailureResult.pending, false);

const explicitRetryResponse = await onRequest(createExplicitFailureContext());
await Promise.all(explicitTasks.splice(0));
assert.equal(explicitRetryResponse.status, 200);
const explicitRetryResult = await explicitRetryResponse.json();
assert.equal(explicitRetryResult.applicationId, explicitFailureResult.applicationId);
assert.equal(explicitRetryResult.duplicate, undefined);
assert.equal(explicitTelegramCalls, 2, 'definitive rejection should retry exactly once');

let rateTurnstileCalls = 0;
let rateTelegramCalls = 0;
globalThis.fetch = async (url) => {
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    rateTurnstileCalls += 1;
    return new Response(JSON.stringify({
      success: true,
      action: 'recruitment',
      hostname: 'dongyphambatuan.com'
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  if (String(url).startsWith('https://api.telegram.org/')) {
    rateTelegramCalls += 1;
    return new Response(JSON.stringify({ ok: true, result: { message_id: 400 + rateTelegramCalls } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  throw new Error(`Unexpected URL: ${url}`);
};

for (let attempt = 0; attempt < 5; attempt += 1) {
  const tasks = [];
  const payload = {
    ...basePayload,
    phone: `09${12345670 + attempt}`,
    idempotencyKey: uuidFor(100 + attempt)
  };
  const response = await onRequest(createContext(
    createRequest(payload, '203.0.113.25'),
    tasks
  ));
  await Promise.all(tasks);
  assert.equal(response.status, 200);
}
const limitedTasks = [];
const limitedResponse = await onRequest(createContext(
  createRequest({ ...basePayload, idempotencyKey: uuidFor(105) }, '203.0.113.25'),
  limitedTasks
));
await Promise.all(limitedTasks);
assert.equal(limitedResponse.status, 429);
assert.ok(Number(limitedResponse.headers.get('Retry-After')) > 0);
assert.equal(rateTurnstileCalls, 5);
assert.equal(rateTelegramCalls, 5);

const rateRows = sqlite.prepare('SELECT ip_hash FROM lead_rate_limits').all();
assert.ok(rateRows.length >= 5);
assert.equal(rateRows.some((row) => row.ip_hash.includes('203.0.113.25')), false);
assert.equal(rateRows.every((row) => row.ip_hash.length === 64), true);

sqlite.prepare('UPDATE recruitment_submissions SET retention_delete_after = 0').run();
sqlite.prepare('UPDATE lead_rate_limits SET expires_at = 0').run();
await __test.cleanupExpiredRecruitmentData(d1, Math.floor(Date.now() / 1000));
assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM recruitment_submissions').get().count, 0);
assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM lead_rate_limits').get().count, 0);

globalThis.fetch = originalFetch;
sqlite.close();
console.log('recruitment.js integration checks passed');
