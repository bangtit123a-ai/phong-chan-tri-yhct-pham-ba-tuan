import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';

const sourceUrl = new URL('../functions/api/appointments.js', import.meta.url);
const source = await readFile(sourceUrl, 'utf8');
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`;
const { __test, onRequest } = await import(moduleUrl);

assert.equal(__test.normalizePhone('0912 345 678'), '+84912345678');
assert.equal(__test.normalizePhone('+84 912.345.678'), '+84912345678');
assert.throws(() => __test.normalizePhone('123456789'), /không hợp lệ/);

assert.equal(__test.isAllowedTurnstileHostname('dongyphambatuan.com'), true);
assert.equal(__test.isAllowedTurnstileHostname('www.dongyphambatuan.com'), true);
assert.equal(
  __test.isAllowedTurnstileHostname('preview.phong-chan-tri-yhct-pham-ba-tuan.pages.dev'),
  true
);
assert.equal(__test.isAllowedTurnstileHostname('attacker.pages.dev'), false);

assert.throws(
  () => __test.normalizeAttribution({ email: 'not-allowed@example.test' }),
  /chứa trường không hợp lệ/
);
assert.throws(
  () => __test.normalizeAttribution({ toString: 'prototype-field' }),
  /chứa trường không hợp lệ/
);

const submittedAttribution = __test.normalizeAttribution({
  utm_source: 'patient@example.test',
  utm_medium: 'paid_social',
  utm_campaign: '0912-345-678',
  utm_content: 'safe-token_2026',
  utm_term: 'nội dung tự do'
});
assert.equal(submittedAttribution.utm_source, '');
assert.equal(submittedAttribution.utm_campaign, '');
assert.equal(submittedAttribution.utm_term, '');
assert.equal(submittedAttribution.utm_medium, 'paid_social');
assert.equal(submittedAttribution.utm_content, 'safe-token_2026');
assert.equal(__test.normalizeAttribution({ utm_source: 'a'.repeat(121) }).utm_source, '');
assert.equal(__test.normalizeAttribution({ utm_source: 12345 }).utm_source, '');

const refererSource = __test.getRequestSource(new Request(
  'https://dongyphambatuan.com/api/appointments',
  {
    headers: {
      Referer: 'https://dongyphambatuan.com/landing?utm_source=patient%40example.test&utm_medium=cpc&utm_campaign=84912345678&utm_content=creative~1'
    }
  }
));
assert.equal(refererSource.attribution.utm_source, '');
assert.equal(refererSource.attribution.utm_campaign, '');
assert.equal(refererSource.attribution.utm_medium, 'cpc');
assert.equal(refererSource.attribution.utm_content, 'creative~1');

const oversizedRefererSource = __test.getRequestSource(new Request(
  'https://dongyphambatuan.com/api/appointments',
  {
    headers: {
      Referer: `https://dongyphambatuan.com/landing?utm_source=${'r'.repeat(121)}`
    }
  }
));
assert.equal(oversizedRefererSource.attribution.utm_source, '');

const hashInput = {
  fullname: 'Nguyễn Văn An',
  phone: '+84912345678',
  service: 'Khám YHCT',
  date: '',
  time: '',
  note: ''
};
const hashConsent = {
  at: '2026-08-21T10:00:00.000Z',
  clientAt: '2026-08-21T09:59:58.000Z',
  policyVersion: '2026-08-21'
};
const firstHashes = await __test.makeRequestHashes(
  'unit-test-hmac-key',
  { id: 'PT-FIRST', ...hashInput },
  {},
  hashConsent,
  '8e702be9-6b1b-4f4d-860e-420ae3738075',
  1_787_306_400
);
const replayHashes = await __test.makeRequestHashes(
  'unit-test-hmac-key',
  { id: 'PT-REPLAY', ...hashInput },
  {},
  {
    ...hashConsent,
    at: '2026-08-21T10:01:00.000Z',
    clientAt: '2026-08-21T10:00:58.000Z'
  },
  '8e702be9-6b1b-4f4d-860e-420ae3738075',
  1_787_306_460
);
assert.deepEqual(firstHashes, replayHashes, 'idempotent replay hashes must be stable');

const requestForKeyTest = new Request('https://dongyphambatuan.com/api/appointments', {
  headers: { 'Idempotency-Key': '8e702be9-6b1b-4f4d-860e-420ae3738075' }
});
assert.equal(
  __test.normalizeIdempotencyKey(
    { idempotencyKey: '8e702be9-6b1b-4f4d-860e-420ae3738075' },
    requestForKeyTest
  ),
  '8e702be9-6b1b-4f4d-860e-420ae3738075'
);

const originalFetch = globalThis.fetch;
globalThis.fetch = async (url, options) => {
  assert.equal(url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.match(String(options.body), /secret=test-secret/);
  assert.match(String(options.body), /remoteip=203.0.113.10/);
  return new Response(JSON.stringify({
    success: true,
    action: 'appointment',
    hostname: 'dongyphambatuan.com'
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });
};
await __test.verifyTurnstile(
  { TURNSTILE_SECRET: 'test-secret' },
  {
    token: 'test-turnstile-token',
    rawIp: '203.0.113.10',
    idempotencyKey: '8e702be9-6b1b-4f4d-860e-420ae3738075',
    requestHostname: 'dongyphambatuan.com'
  }
);

globalThis.fetch = async () => new Response(JSON.stringify({
  success: true,
  action: 'other-action',
  hostname: 'dongyphambatuan.com'
}), { status: 200, headers: { 'Content-Type': 'application/json' } });
await assert.rejects(
  __test.verifyTurnstile(
    { TURNSTILE_SECRET: 'test-secret' },
    {
      token: 'test-turnstile-token',
      rawIp: '203.0.113.10',
      idempotencyKey: '8e702be9-6b1b-4f4d-860e-420ae3738075',
      requestHostname: 'dongyphambatuan.com'
    }
  ),
  /Không thể xác minh/
);
globalThis.fetch = originalFetch;

const basePayload = {
  fullname: 'Nguyễn Văn An',
  phone: '0912345678',
  service: 'Khám YHCT',
  privacyConsent: true,
  privacyConsentAt: new Date().toISOString(),
  privacyPolicyVersion: '2026-08-21',
  idempotencyKey: '8e702be9-6b1b-4f4d-860e-420ae3738075',
  turnstileToken: 'test-turnstile-token',
  website: ''
};
const missingBindingResponse = await onRequest({
  request: new Request('https://dongyphambatuan.com/api/appointments', {
    method: 'POST',
    headers: {
      Origin: 'https://dongyphambatuan.com',
      'Content-Type': 'application/json',
      'Idempotency-Key': basePayload.idempotencyKey
    },
    body: JSON.stringify(basePayload)
  }),
  env: {}
});
assert.equal(missingBindingResponse.status, 503);

async function submitConsentVariant(payload) {
  return onRequest({
    request: new Request('https://dongyphambatuan.com/api/appointments', {
      method: 'POST',
      headers: {
        Origin: 'https://dongyphambatuan.com',
        'Content-Type': 'application/json',
        'Idempotency-Key': basePayload.idempotencyKey
      },
      body: JSON.stringify(payload)
    }),
    env: {}
  });
}

const invalidConsentPayloads = [
  { ...basePayload, privacyPolicyVersion: undefined },
  { ...basePayload, privacyPolicyVersion: '2026-08-20' },
  { ...basePayload, privacyPolicyVersion: 'unknown-policy' },
  { ...basePayload, privacyConsentAt: undefined },
  { ...basePayload, privacyConsentAt: '2026-08-21' },
  { ...basePayload, privacyConsentAt: '2026-02-31T10:00:00.000Z' },
  { ...basePayload, privacyConsentAt: new Date(Date.now() + 6 * 60 * 1000).toISOString() },
  { ...basePayload, privacyConsentAt: new Date(Date.now() - 24 * 60 * 60 * 1000 - 1000).toISOString() }
];
for (const payload of invalidConsentPayloads) {
  assert.equal((await submitConsentVariant(payload)).status, 422);
}

const recentOffsetTimestamp = new Date(Date.now() - 60 * 1000)
  .toISOString()
  .replace('Z', '+00:00');
assert.equal(
  (await submitConsentVariant({ ...basePayload, privacyConsentAt: recentOffsetTimestamp })).status,
  503,
  'a recent ISO timestamp with an explicit UTC offset remains valid'
);

const { privacyPolicyVersion: currentPolicyVersion, ...payloadWithoutPolicyVersion } = basePayload;
const legacyPolicyResponse = await onRequest({
  request: new Request('https://dongyphambatuan.com/api/appointments', {
    method: 'POST',
    headers: {
      Origin: 'https://dongyphambatuan.com',
      'Content-Type': 'application/json',
      'Idempotency-Key': basePayload.idempotencyKey
    },
    body: JSON.stringify({
      ...payloadWithoutPolicyVersion,
      policyVersion: currentPolicyVersion
    })
  }),
  env: {}
});
assert.equal(legacyPolicyResponse.status, 422);

const honeypotResponse = await onRequest({
  request: new Request('https://dongyphambatuan.com/api/appointments', {
    method: 'POST',
    headers: { Origin: 'https://dongyphambatuan.com', 'Content-Type': 'application/json' },
    body: JSON.stringify({ website: 'https://spam.example' })
  }),
  env: {}
});
assert.equal(honeypotResponse.status, 200);
assert.equal((await honeypotResponse.json()).suppressed, true);

const migration = await readFile(new URL('./0001_leads.sql', import.meta.url), 'utf8');
const sqlite = new DatabaseSync(':memory:');
sqlite.exec(migration);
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
  }
};

let turnstileCalls = 0;
let telegramCalls = 0;
globalThis.fetch = async (url) => {
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    turnstileCalls += 1;
    return new Response(JSON.stringify({
      success: true,
      action: 'appointment',
      hostname: 'dongyphambatuan.com'
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  if (String(url).startsWith('https://api.telegram.org/')) {
    telegramCalls += 1;
    return new Response(JSON.stringify({ ok: true, result: { message_id: 101 } }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });
  }
  throw new Error(`Unexpected URL: ${url}`);
};

const integrationConsentAt = new Date().toISOString();
const integrationPayload = {
  ...basePayload,
  privacyConsentAt: integrationConsentAt,
  attribution: {
    utm_source: 's'.repeat(121),
    utm_medium: 'paid_social'
  }
};
const integrationEnv = {
  LEADS_DB: d1,
  LEADS_HASH_SECRET: 'integration-hmac-key',
  TURNSTILE_SECRET: 'turnstile-secret',
  TELEGRAM_BOT_TOKEN: 'telegram-token',
  TELEGRAM_CHAT_ID: 'telegram-chat'
};
function createIntegrationRequest() {
  return new Request('https://dongyphambatuan.com/api/appointments', {
    method: 'POST',
    headers: {
      Origin: 'https://dongyphambatuan.com',
      'Content-Type': 'application/json',
      'Idempotency-Key': integrationPayload.idempotencyKey,
      'CF-Connecting-IP': '203.0.113.10',
      Referer: `https://dongyphambatuan.com/landing?utm_source=${'r'.repeat(121)}&utm_campaign=safe_campaign`
    },
    body: JSON.stringify(integrationPayload)
  });
}

const retentionTasks = [];
function createIntegrationContext() {
  return {
    request: createIntegrationRequest(),
    env: integrationEnv,
    waitUntil(promise) {
      retentionTasks.push(promise);
    }
  };
}

const createdResponse = await onRequest(createIntegrationContext());
await Promise.all(retentionTasks.splice(0));
assert.equal(createdResponse.status, 200);
const createdResult = await createdResponse.json();
assert.equal(createdResult.ok, true);
assert.equal(createdResult.duplicate, undefined);

const replayResponse = await onRequest(createIntegrationContext());
await Promise.all(retentionTasks.splice(0));
assert.equal(replayResponse.status, 200);
const replayResult = await replayResponse.json();
assert.equal(replayResult.appointmentId, createdResult.appointmentId);
assert.equal(replayResult.duplicate, true);
assert.equal(turnstileCalls, 2);
assert.equal(telegramCalls, 1, 'idempotent replay must not resend Telegram');

const storedLead = sqlite.prepare(`
  SELECT phone_normalized, status, notification_status,
         utm_source, utm_medium, utm_campaign
  FROM lead_appointments LIMIT 1
`).get();
assert.equal(storedLead.phone_normalized, '+84912345678');
assert.equal(storedLead.status, 'new');
assert.equal(storedLead.notification_status, 'delivered');
assert.equal(storedLead.utm_source, null);
assert.equal(storedLead.utm_medium, 'paid_social');
assert.equal(storedLead.utm_campaign, 'safe_campaign');
const storedIpHash = sqlite.prepare('SELECT ip_hash FROM lead_rate_limits LIMIT 1').get().ip_hash;
assert.notEqual(storedIpHash, '203.0.113.10');
assert.equal(storedIpHash.length, 64);

const lockRacePayload = {
  ...basePayload,
  phone: '0961234567',
  privacyConsentAt: new Date().toISOString(),
  idempotencyKey: '231a33bd-5450-47d4-a7a5-94048e825aee'
};
const reservedAppointmentId = 'PT-20260821-RACE01';
const lockRaceHashes = await __test.makeRequestHashes(
  integrationEnv.LEADS_HASH_SECRET,
  {
    id: reservedAppointmentId,
    fullname: lockRacePayload.fullname,
    phone: '+84961234567',
    service: lockRacePayload.service,
    date: '',
    time: '',
    note: ''
  },
  __test.normalizeAttribution(undefined),
  { policyVersion: lockRacePayload.privacyPolicyVersion },
  lockRacePayload.idempotencyKey,
  Math.floor(Date.now() / 1000)
);
sqlite.prepare(`
  INSERT INTO lead_dedupe_locks (dedupe_hash, appointment_id, expires_at, updated_at)
  VALUES (?, ?, ?, ?)
`).run(
  lockRaceHashes.dedupeHash,
  reservedAppointmentId,
  Math.floor(Date.now() / 1000) + 15 * 60,
  new Date().toISOString()
);
const lockRaceTasks = [];
const lockRaceResponse = await onRequest({
  request: new Request('https://dongyphambatuan.com/api/appointments', {
    method: 'POST',
    headers: {
      Origin: 'https://dongyphambatuan.com',
      'Content-Type': 'application/json',
      'Idempotency-Key': lockRacePayload.idempotencyKey,
      'CF-Connecting-IP': '203.0.113.13'
    },
    body: JSON.stringify(lockRacePayload)
  }),
  env: integrationEnv,
  waitUntil(promise) {
    lockRaceTasks.push(promise);
  }
});
await Promise.all(lockRaceTasks);
assert.equal(lockRaceResponse.status, 202);
const lockRaceResult = await lockRaceResponse.json();
assert.equal(lockRaceResult.pending, true);
assert.equal(
  lockRaceResult.appointmentId,
  reservedAppointmentId,
  'a lock-race pending response must retain the reserved appointment ID'
);
assert.equal(telegramCalls, 1, 'a lock-race request must not send Telegram');

sqlite.prepare('UPDATE lead_appointments SET retention_delete_after = 0').run();
sqlite.prepare('UPDATE lead_dedupe_locks SET expires_at = 0').run();
sqlite.prepare('UPDATE lead_rate_limits SET expires_at = 0').run();
await __test.cleanupExpiredLeadData(d1, Math.floor(Date.now() / 1000));
assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM lead_appointments').get().count, 0);
assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM lead_dedupe_locks').get().count, 0);
assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM lead_rate_limits').get().count, 0);

const uncertainPayload = {
  ...integrationPayload,
  phone: '0987654321',
  idempotencyKey: 'f2be645a-6549-44e3-9687-57fe5e81bb2f'
};
let uncertainTelegramCalls = 0;
globalThis.fetch = async (url) => {
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    return new Response(JSON.stringify({
      success: true,
      action: 'appointment',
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
  return {
    request: new Request('https://dongyphambatuan.com/api/appointments', {
      method: 'POST',
      headers: {
        Origin: 'https://dongyphambatuan.com',
        'Content-Type': 'application/json',
        'Idempotency-Key': uncertainPayload.idempotencyKey,
        'CF-Connecting-IP': '203.0.113.11'
      },
      body: JSON.stringify(uncertainPayload)
    }),
    env: integrationEnv,
    waitUntil(promise) {
      uncertainTasks.push(promise);
    }
  };
}

const uncertainResponse = await onRequest(createUncertainContext());
await Promise.all(uncertainTasks.splice(0));
assert.equal(uncertainResponse.status, 502);
const uncertainResult = await uncertainResponse.json();
assert.equal(uncertainResult.ok, false);
assert.equal(uncertainResult.pending, true);

const uncertainReplayResponse = await onRequest(createUncertainContext());
await Promise.all(uncertainTasks.splice(0));
assert.equal(uncertainReplayResponse.status, 202);
assert.equal((await uncertainReplayResponse.json()).pending, true);
assert.equal(uncertainTelegramCalls, 1, 'uncertain delivery must never auto-resend Telegram');

const explicitFailurePayload = {
  ...integrationPayload,
  phone: '0976543210',
  idempotencyKey: 'a9ad5f55-6a85-4b3d-8681-63fc8e945c27'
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
      action: 'appointment',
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
    return new Response(JSON.stringify({ ok: true, result: { message_id: 202 } }), {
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
  return {
    request: new Request('https://dongyphambatuan.com/api/appointments', {
      method: 'POST',
      headers: {
        Origin: 'https://dongyphambatuan.com',
        'Content-Type': 'application/json',
        'Idempotency-Key': explicitFailurePayload.idempotencyKey,
        'CF-Connecting-IP': '203.0.113.12'
      },
      body: JSON.stringify({ ...explicitFailurePayload, privacyConsentAt })
    }),
    env: integrationEnv,
    waitUntil(promise) {
      explicitTasks.push(promise);
    }
  };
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
assert.equal(explicitRetryResult.appointmentId, explicitFailureResult.appointmentId);
assert.equal(explicitRetryResult.duplicate, undefined);
assert.equal(explicitTelegramCalls, 2, 'definitive Telegram failure should retry exactly once');

globalThis.fetch = originalFetch;
sqlite.close();

console.log('appointments.js focused checks passed');
