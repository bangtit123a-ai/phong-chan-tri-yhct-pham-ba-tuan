import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const mainSource = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
const consentModeSource = readFileSync(new URL('../js/consent-mode.js', import.meta.url), 'utf8');

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  const metrics = { reads: 0, writes: 0, removes: 0 };
  return {
    values,
    metrics,
    api: {
      get length() { return values.size; },
      key(index) { return [...values.keys()][index] ?? null; },
      getItem(key) {
        metrics.reads += 1;
        return values.get(key) ?? null;
      },
      setItem(key, value) {
        metrics.writes += 1;
        values.set(key, String(value));
      },
      removeItem(key) {
        metrics.removes += 1;
        values.delete(key);
      }
    }
  };
}

function evaluateConsentMode(initialStorage = {}) {
  const storage = createStorage(initialStorage);
  const appendedScripts = [];
  const dispatchedEvents = [];
  const appendChild = node => appendedScripts.push(node);
  const documentObject = {
    head: { appendChild },
    documentElement: { appendChild },
    createElement(tag) {
      assert.equal(tag, 'script');
      return { dataset: {} };
    }
  };
  const windowObject = {
    document: documentObject,
    localStorage: storage.api,
    dataLayer: [],
    CustomEvent: function CustomEvent(type, options) {
      return { type, detail: options?.detail };
    },
    dispatchEvent(event) { dispatchedEvents.push(event); }
  };
  const context = { window: windowObject };
  vm.createContext(context);
  vm.runInContext(consentModeSource, context);
  return { windowObject, storage, appendedScripts, dispatchedEvents };
}

function testTagManagerConsentGate() {
  const denied = evaluateConsentMode();
  assert.equal(denied.windowObject.PBTConsent.loadTagManager('GTM-NRRK8CDW'), false);
  assert.equal(denied.appendedScripts.length, 0, 'GTM must not load before a consent choice');

  denied.windowObject.PBTConsent.setChoice('necessary');
  assert.equal(denied.appendedScripts.length, 0, 'necessary-only consent must keep GTM unloaded');

  denied.windowObject.PBTConsent.setChoice('all');
  assert.equal(denied.appendedScripts.length, 1, 'measurement consent must load GTM once');
  assert.match(denied.appendedScripts[0].src, /googletagmanager\.com\/gtm\.js\?id=GTM-NRRK8CDW$/);
  assert.equal(
    denied.windowObject.dataLayer.filter(item => item?.event === 'gtm.js').length,
    1,
    'GTM start event must be queued exactly once'
  );

  denied.windowObject.PBTConsent.loadTagManager('GTM-NRRK8CDW');
  assert.equal(denied.appendedScripts.length, 1, 'repeated loader calls must not duplicate GTM');

  const previouslyGranted = evaluateConsentMode({
    pbt_consent_choice_v2: JSON.stringify({ choice: 'all', policyVersion: '2026-08-28' })
  });
  assert.equal(previouslyGranted.windowObject.PBTConsent.loadTagManager('GTM-NRRK8CDW'), true);
  assert.equal(previouslyGranted.appendedScripts.length, 1, 'stored consent must allow GTM immediately');
}

function evaluateMain({ consentState, storage, documentOverrides = {}, windowOverrides = {} }) {
  const listeners = {};
  const documentObject = {
    addEventListener() {},
    documentElement: { style: {} },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    ...documentOverrides
  };
  const windowObject = {
    location: { origin: 'https://phambatuan.vn', search: '', pathname: '/' },
    PBTConsent: { hasMeasurementConsent: () => consentState.value },
    localStorage: storage.api,
    dataLayer: [],
    addEventListener(type, handler) { listeners[type] = handler; },
    scrollTo() {},
    setTimeout,
    clearTimeout,
    ...windowOverrides
  };
  const context = {
    window: windowObject,
    document: documentObject,
    performance: { getEntriesByType: () => [{ type: 'navigate' }] },
    history: {},
    requestAnimationFrame() {},
    URL,
    URLSearchParams,
    Uint8Array,
    AbortController,
    FormData: function FormData() {},
    console,
    setTimeout,
    clearTimeout
  };
  vm.createContext(context);
  vm.runInContext(mainSource, context);
  return { context, listeners, windowObject };
}

async function testArticleViewConsent() {
  const globalDeniedState = { value: false };
  const globalDeniedStorage = createStorage({
    yhct_article_read_previous: '1',
    unrelated_preference: 'keep'
  });
  const globalDenied = evaluateMain({ consentState: globalDeniedState, storage: globalDeniedStorage });
  globalDenied.context.initPrivacySafeTracking();
  assert.equal(globalDeniedStorage.values.has('yhct_article_read_previous'), false);
  assert.equal(globalDeniedStorage.values.get('unrelated_preference'), 'keep');

  const consentState = { value: false };
  const storage = createStorage();
  const { context, listeners } = evaluateMain({ consentState, storage });
  context.initPrivacySafeTracking();
  let posts = 0;
  context.fetch = async () => {
    posts += 1;
    return { ok: true, json: async () => ({ ok: true, views: 12 }) };
  };

  const denied = context.createConsentGatedArticleViewRegistrar({
    articleId: 'denied-article', endpoint: '/api/article-views', repeatWindowMs: 1000
  });
  assert.equal(await denied.register(), false);
  assert.deepEqual(storage.metrics, { reads: 0, writes: 0, removes: 0 });
  assert.equal(posts, 0);

  const grantedLater = context.createConsentGatedArticleViewRegistrar({
    articleId: 'granted-later', endpoint: '/api/article-views', repeatWindowMs: 1000
  });
  assert.equal(await grantedLater.register(), false);
  consentState.value = true;
  assert.equal(await grantedLater.register(), true);
  assert.equal(posts, 1);

  const grantedBefore = context.createConsentGatedArticleViewRegistrar({
    articleId: 'granted-before', endpoint: '/api/article-views', repeatWindowMs: 1000
  });
  await Promise.all([grantedBefore.register(), grantedBefore.register(), grantedBefore.register()]);
  assert.equal(posts, 2, 'concurrent calls must create only one additional POST');

  storage.values.set('yhct_article_read_old-a', '1');
  storage.values.set('yhct_article_read_old-b', '2');
  storage.values.set('unrelated_preference', 'keep');
  consentState.value = false;
  grantedBefore.stopIfConsentDenied();
  listeners['pbt:consent-updated']({ detail: { choice: 'necessary' } });
  assert.equal(storage.values.has('yhct_article_read_old-a'), false);
  assert.equal(storage.values.has('yhct_article_read_old-b'), false);
  assert.equal(storage.values.get('unrelated_preference'), 'keep');

  const staleState = { value: true };
  const staleStorage = createStorage({ yhct_article_read_stale: '1' });
  const staleContext = evaluateMain({ consentState: staleState, storage: staleStorage }).context;
  staleContext.fetch = async () => ({ ok: true, json: async () => ({ ok: true, views: 20 }) });
  const staleRegistrar = staleContext.createConsentGatedArticleViewRegistrar({
    articleId: 'stale', endpoint: '/api/article-views', repeatWindowMs: 1000
  });
  assert.equal(await staleRegistrar.register(), true);
  assert.ok(staleStorage.metrics.removes >= 1, 'expired article marker must be removed before replacement');
}

function testAttributionWithdrawal() {
  const consentState = { value: true };
  const storage = createStorage();
  const session = createStorage({
    yhct_attribution_v1: JSON.stringify({ utm_medium: 'stored' })
  });
  const evaluated = evaluateMain({ consentState, storage });
  evaluated.windowObject.sessionStorage = session.api;
  evaluated.windowObject.location.search = '?utm_source=current';
  const initial = evaluated.context.getPrivacySafeAttribution();
  assert.equal(initial.utm_source, 'current');
  assert.equal(initial.utm_medium, 'stored');
  evaluated.context.initPrivacySafeTracking();
  consentState.value = false;
  evaluated.listeners['pbt:consent-updated']({ detail: { choice: 'necessary' } });
  const afterWithdrawal = evaluated.context.getPrivacySafeAttribution();
  assert.equal(afterWithdrawal.utm_source, 'current');
  assert.equal(afterWithdrawal.utm_medium, undefined);
}

function createExternalFrame(source) {
  let placeholder = null;
  let buttonHandler = null;
  let srcValue = '';
  let srcAssignments = 0;
  const button = {
    addEventListener(type, handler) {
      if (type === 'click') buttonHandler = handler;
    }
  };
  const shell = {
    classList: { add() {} },
    querySelector(selector) {
      return selector === '[data-external-embed-placeholder]' ? placeholder : null;
    },
    appendChild(node) { placeholder = node; }
  };
  const frame = {
    dataset: { externalSrc: source },
    hidden: false,
    parentElement: shell,
    classList: { add() {} },
    matches(selector) { return selector === 'iframe[data-external-src]'; },
    setAttribute() {},
    removeAttribute(name) {
      if (name === 'src') srcValue = '';
    }
  };
  Object.defineProperty(frame, 'src', {
    get: () => srcValue,
    set(value) {
      srcAssignments += 1;
      srcValue = value;
    }
  });
  return {
    frame,
    get placeholder() { return placeholder; },
    click: () => buttonHandler?.({ preventDefault() {} }),
    get srcAssignments() { return srcAssignments; },
    createPlaceholder: () => ({
      className: '', dataset: {}, hidden: false,
      setAttribute() {},
      querySelector: selector => selector === '[data-load-external-embed]' ? button : null,
      innerHTML: ''
    })
  };
}

function testExternalEmbedConsent() {
  const consentState = { value: false };
  const storage = createStorage();
  const external = createExternalFrame('https://www.youtube-nocookie.com/embed/Nep0B4HqH8o');
  const documentObject = {
    addEventListener() {},
    documentElement: { style: {} },
    querySelector() { return null; },
    querySelectorAll(selector) {
      return selector === 'iframe[data-external-src]' ? [external.frame] : [];
    },
    createElement(tag) {
      assert.equal(tag, 'div');
      return external.createPlaceholder();
    }
  };
  const { context, listeners } = evaluateMain({
    consentState,
    storage,
    documentOverrides: documentObject
  });

  context.initConsentGatedEmbeds();
  assert.equal(external.srcAssignments, 0, 'denied consent must not load an iframe');
  assert.ok(external.placeholder, 'an accessible placeholder must be created');

  consentState.value = true;
  listeners['pbt:consent-updated']();
  listeners['pbt:consent-updated']();
  assert.equal(external.srcAssignments, 1, 'grant events must not load the iframe twice');
  assert.equal(external.frame.dataset.externalLoadMode, 'consent');

  consentState.value = false;
  listeners['pbt:consent-updated']();
  assert.equal(external.frame.src, '', 'consent-loaded iframe must unload after withdrawal');
  external.click();
  assert.equal(external.frame.dataset.externalLoadMode, 'explicit');
  assert.equal(external.srcAssignments, 2, 'explicit per-embed action must load only that iframe');
}

await testArticleViewConsent();
testTagManagerConsentGate();
testAttributionWithdrawal();
testExternalEmbedConsent();
console.log('Privacy gate VM tests passed.');
