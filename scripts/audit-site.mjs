import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), '..');
const pageDirectory = join(projectRoot, 'pages');
const htmlFiles = [
  join(projectRoot, 'index.html'),
  ...readdirSync(pageDirectory)
    .filter((name) => name.endsWith('.html'))
    .sort()
    .map((name) => join(pageDirectory, name))
];
const failures = [];
const mainVersions = new Set();
const styleVersions = new Set();
const consentVersions = new Set();
let externalEmbedCount = 0;

function displayPath(path) {
  return relative(projectRoot, path).replaceAll('\\', '/');
}

function check(condition, message) {
  if (!condition) failures.push(message);
}

function matches(content, expression) {
  return [...content.matchAll(expression)];
}

function collectSchemaTypes(value, types = new Set()) {
  if (Array.isArray(value)) {
    value.forEach((item) => collectSchemaTypes(item, types));
    return types;
  }
  if (!value || typeof value !== 'object') return types;
  const schemaType = value['@type'];
  if (Array.isArray(schemaType)) schemaType.forEach((item) => types.add(item));
  else if (schemaType) types.add(schemaType);
  Object.values(value).forEach((item) => collectSchemaTypes(item, types));
  return types;
}

check(htmlFiles.length === 37, `Expected 37 source HTML files, found ${htmlFiles.length}.`);

for (const file of htmlFiles) {
  const path = displayPath(file);
  const html = readFileSync(file, 'utf8');
  const mainScripts = matches(html, /<script\b[^>]*\bsrc=["'](?:[^"']*\/)?js\/main\.js\?v=([0-9-]+)["'][^>]*><\/script>/gi);
  const styleSheets = matches(html, /<link\b[^>]*\bhref=["'](?:[^"']*\/)?css\/style\.css\?v=([0-9-]+)["'][^>]*>/gi);
  const consentScripts = matches(html, /<script\b[^>]*\bsrc=["'](?:[^"']*\/)?js\/consent-mode\.js\?v=([0-9-]+)["'][^>]*><\/script>/gi);
  const externalEmbeds = matches(html, /<iframe\b[^>]*\bdata-external-src=["']https:\/\/(?:www\.youtube-nocookie\.com\/embed\/|maps\.google\.com\/maps)[^"']*["'][^>]*>/gi);
  externalEmbedCount += externalEmbeds.length;

  check(mainScripts.length === 1, `${path}: expected one versioned main.js reference, found ${mainScripts.length}.`);
  check(styleSheets.length === 1, `${path}: expected one versioned style.css reference, found ${styleSheets.length}.`);
  check(consentScripts.length === 1, `${path}: expected one versioned consent-mode.js reference, found ${consentScripts.length}.`);
  if (mainScripts[0]) mainVersions.add(mainScripts[0][1]);
  if (styleSheets[0]) styleVersions.add(styleSheets[0][1]);
  if (consentScripts[0]) consentVersions.add(consentScripts[0][1]);
  check(
    html.indexOf('consent-mode.js') >= 0
      && html.indexOf('consent-mode.js') < html.indexOf('googletagmanager.com/gtm.js'),
    `${path}: consent default must load before GTM.`
  );
  check(!html.includes('googletagmanager.com/ns.html'), `${path}: GTM noscript bypasses the consent default.`);
  check(
    !/<iframe\b[^>]*\ssrc=["']https:\/\/(?:www\.youtube(?:-nocookie)?\.com|maps\.google\.com)[^"']*["']/i.test(html),
    `${path}: a YouTube or Google Maps iframe loads before an explicit consent path.`
  );
  check(!html.includes('https://img.youtube.com'), `${path}: contains a runtime YouTube thumbnail request.`);

  check(!/Xóm 3,\s*(?:Thôn|thôn) Liên Hồng,\s*xã Bách Thuận/i.test(html), `${path}: contains the former address as a current contact address.`);
  check(!/newsletter-form|Đăng ký nhận bản tin thành công/i.test(html), `${path}: contains the non-functional newsletter form.`);
  check(
    !/<a\b(?=[^>]*\bclass=["'][^"']*social-btn)(?=[^>]*\bhref=["']#["'])[^>]*>/i.test(html),
    `${path}: contains a placeholder social-media anchor.`
  );

  const jsonLdBlocks = matches(html, /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, jsonText] of jsonLdBlocks) {
    try {
      JSON.parse(jsonText.trim());
    } catch (error) {
      failures.push(`${path}: invalid JSON-LD (${error.message}).`);
    }
  }

  const localResources = [
    ...matches(html, /<(?:img|script|source)\b[^>]*\bsrc=["']([^"']+)["'][^>]*>/gi),
    ...matches(html, /<link\b[^>]*\bhref=["']([^"']+)["'][^>]*>/gi)
  ].map((match) => match[1]);
  for (const resource of localResources) {
    if (/^(?:https?:)?\/\//i.test(resource) || /^(?:data|blob):/i.test(resource)) continue;
    const cleanResource = resource.split(/[?#]/, 1)[0];
    if (!cleanResource) continue;
    const resourcePath = cleanResource.startsWith('/')
      ? join(projectRoot, cleanResource.slice(1))
      : resolve(dirname(file), cleanResource);
    check(existsSync(resourcePath), `${path}: missing local resource ${resource}.`);
  }
}

check(mainVersions.size === 1, `HTML files use inconsistent main.js versions: ${[...mainVersions].join(', ') || 'none'}.`);
check(styleVersions.size === 1, `HTML files use inconsistent style.css versions: ${[...styleVersions].join(', ') || 'none'}.`);
check(consentVersions.size === 1, `HTML files use inconsistent consent-mode.js versions: ${[...consentVersions].join(', ') || 'none'}.`);
check(externalEmbedCount === 14, `Expected 14 consent-gated static embeds, found ${externalEmbedCount}.`);

const generator = readFileSync(join(projectRoot, 'scripts', 'generate-article-pages.mjs'), 'utf8');
const [mainVersion] = mainVersions;
const [styleVersion] = styleVersions;
const [consentVersion] = consentVersions;
if (mainVersion) check(generator.includes(`/js/main.js?v=${mainVersion}`), 'Article generator main.js cache version does not match HTML.');
if (styleVersion) check(generator.includes(`/css/style.css?v=${styleVersion}`), 'Article generator style.css cache version does not match HTML.');
if (consentVersion) check(generator.includes(`/js/consent-mode.js?v=${consentVersion}`), 'Article generator consent-mode.js cache version does not match HTML.');

const specialtyPages = [
  'chuyen-khoa-suy-gian-tinh-mach.html',
  'chuyen-khoa-hiem-muon-nu.html',
  'chuyen-khoa-xuong-khop.html',
  'chuyen-khoa-ho-tro-benh-u.html'
];

for (const name of specialtyPages) {
  const file = join(pageDirectory, name);
  const html = readFileSync(file, 'utf8');
  const path = displayPath(file);
  const h1Count = matches(html, /<h1\b/gi).length;
  const schemas = matches(html, /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
    .flatMap(([, jsonText]) => {
      try { return [JSON.parse(jsonText.trim())]; } catch { return []; }
    });
  const types = schemas.reduce((set, schema) => collectSchemaTypes(schema, set), new Set());

  check(h1Count === 1, `${path}: expected one H1, found ${h1Count}.`);
  check(types.has('MedicalWebPage'), `${path}: missing MedicalWebPage schema.`);
  check(types.has('FAQPage'), `${path}: missing FAQPage schema.`);
  check(/id=["']dat-lich["']/i.test(html), `${path}: missing booking anchor.`);
  check(/href=["']tel:0865666261["']/i.test(html), `${path}: missing telephone CTA.`);
  check(/href=["']https:\/\/zalo\.me\/0865666261["']/i.test(html), `${path}: missing Zalo CTA.`);
}

const tumorPage = readFileSync(join(pageDirectory, 'chuyen-khoa-ho-tro-benh-u.html'), 'utf8');
const tumorImage = 'chuyen-khoa-ho-tro-u-nen-thay-thao-duoc-v4.png';
check(existsSync(join(projectRoot, 'images', tumorImage)), `Missing tumor-specialty image: images/${tumorImage}.`);
check(tumorPage.includes(`/images/${tumorImage}`), 'Tumor-specialty page does not reference the approved herb/tumor image.');

const mainSource = readFileSync(join(projectRoot, 'js', 'main.js'), 'utf8');
check(mainSource.includes('resetScrollOnReload'), 'Reload-to-top behavior is missing from main.js.');
check(mainSource.includes('595/HY-GPHN'), 'Operating license number is missing from main.js.');
check(mainSource.includes('turnstileToken'), 'Turnstile token handling is missing from main.js.');
check(mainSource.includes('privacyPolicyVersion'), 'Privacy policy version is missing from the booking payload.');
check(mainSource.includes('createConsentGatedArticleViewRegistrar'), 'Article views are not gated by measurement consent.');
check(mainSource.includes('clearArticleViewStorage();'), 'Article-view storage cleanup is missing.');
check(
  mainSource.includes("window.addEventListener('pbt:consent-updated'"),
  'Consent changes are not observed by shared frontend logic.'
);
check(mainSource.includes('initConsentGatedEmbeds();'), 'External iframe consent gating is not initialized.');
check(mainSource.includes('activateExternalEmbedFrame'), 'Per-embed explicit loading is missing.');
check(!mainSource.includes('https://img.youtube.com'), 'main.js contains runtime YouTube thumbnail requests.');
const trackingStart = mainSource.indexOf('function initPrivacySafeTracking()');
const trackingEnd = mainSource.indexOf('function initBookingForms()', trackingStart);
const trackingSource = mainSource.slice(trackingStart, trackingEnd);
check(
  trackingSource.includes('clearArticleViewStorage();'),
  'Global consent withdrawal does not clear article-view markers on non-article pages.'
);
check(
  trackingSource.includes('cachedAttribution = undefined;'),
  'Consent withdrawal does not discard attribution previously loaded from session storage.'
);
check(
  trackingSource.includes("window.PBTConsent?.hasMeasurementConsent?.() !== true"),
  'Initial denied state does not clean up prior article-view markers.'
);
check(
  mainSource.includes("const FORM_PRIVACY_POLICY_VERSION = '2026-08-21';"),
  'Frontend form consent policy version must match the backend contract.'
);
check(
  mainSource.includes("renderTurnstileWidget(api, form, container, sitekey, 'appointment')"),
  'Booking Turnstile must use the appointment action.'
);
check(
  mainSource.includes("renderTurnstileWidget(api, form, container, sitekey, 'recruitment')"),
  'Recruitment Turnstile must use the recruitment action.'
);
const recruitmentStart = mainSource.indexOf('function initRecruitmentForm()');
const recruitmentEnd = mainSource.indexOf('function initSearch()', recruitmentStart);
const recruitmentSource = mainSource.slice(recruitmentStart, recruitmentEnd);
check(recruitmentSource.includes('turnstileToken,'), 'Recruitment payload is missing the Turnstile token.');
check(recruitmentSource.includes('privacyConsentAt,'), 'Recruitment payload is missing the consent timestamp.');
check(
  recruitmentSource.includes('privacyPolicyVersion: FORM_PRIVACY_POLICY_VERSION'),
  'Recruitment payload is missing the consent policy version.'
);
check(
  recruitmentSource.includes('form.dataset.privacyConsentAt || new Date().toISOString()'),
  'Recruitment retries must retain the original consent audit timestamp.'
);
check(
  matches(recruitmentSource, /delete form\.dataset\.privacyConsentAt/g).length >= 4,
  'Recruitment must clear its consent audit timestamp after edits or terminal responses.'
);
check(
  matches(mainSource, /controller\.abort\(\), 30000/g).length >= 2,
  'Booking and recruitment requests must allow 30 seconds for verification and delivery.'
);
check(!mainSource.includes('controller.abort(), 15000'), 'A form request still uses the obsolete 15-second timeout.');

const bookingStart = mainSource.indexOf('function initBookingForms()');
const bookingEnd = mainSource.indexOf('function initRecruitmentForm()', bookingStart);
const bookingSource = mainSource.slice(bookingStart, bookingEnd);
check(bookingSource.includes('if (result.pending) {'), 'Booking must treat pending without requiring an appointment ID.');
check(
  !bookingSource.includes('result.pending && result.appointmentId'),
  'Booking still rejects a pending lock-race response without an appointment ID.'
);
check(recruitmentSource.includes('if (!idempotencyKey)'), 'Recruitment must fail closed without a secure UUID.');
check(
  recruitmentSource.includes("requestHeaders['Idempotency-Key'] = idempotencyKey"),
  'Recruitment must send its UUID in the Idempotency-Key header.'
);

const feedbackSource = readFileSync(join(projectRoot, 'js', 'feedback-category.js'), 'utf8');
check(
  feedbackSource.includes('<iframe data-external-src="https://www.youtube-nocookie.com/embed/${feedback.videoId}"'),
  'Dynamic feedback videos do not use the shared consent-gated embed contract.'
);
check(
  !/<iframe\s+src=["']https:\/\/www\.youtube-nocookie\.com/i.test(feedbackSource),
  'Dynamic feedback videos still load YouTube before consent.'
);

for (const videoId of ['Nep0B4HqH8o', 'zEXE40EyIUQ', 'JCM9sD2S6gk', 'EFlUTz0b1y0', 'YW_2BND4bAQ', 'oMpv6Oz0GbM']) {
  check(
    existsSync(join(projectRoot, 'images', 'video-thumbnails', `${videoId}.jpg`)),
    `Missing local video thumbnail: images/video-thumbnails/${videoId}.jpg.`
  );
}

const consentSource = readFileSync(join(projectRoot, 'js', 'consent-mode.js'), 'utf8');
for (const consentType of ['ad_storage', 'analytics_storage', 'ad_user_data', 'ad_personalization']) {
  check(consentSource.includes(`${consentType}: choice === 'all' ? 'granted' : 'denied'`), `Consent Mode does not gate ${consentType}.`);
}
check(consentSource.includes("gtag('consent', 'default'"), 'Consent Mode default command is missing.');

const appointmentSource = readFileSync(join(projectRoot, 'functions', 'api', 'appointments.js'), 'utf8');
check(appointmentSource.includes('env.LEADS_DB'), 'Appointments API does not use the LEADS_DB binding.');
check(appointmentSource.includes('verifyTurnstile'), 'Appointments API does not verify Turnstile.');
check(existsSync(join(projectRoot, 'migrations-leads', '0001_leads.sql')), 'Lead D1 migration is missing.');

const wrangler = readFileSync(join(projectRoot, 'wrangler.toml'), 'utf8');
check(/binding\s*=\s*["']LEADS_DB["']/.test(wrangler), 'wrangler.toml is missing the LEADS_DB binding.');

const headersPath = join(projectRoot, '_headers');
check(existsSync(headersPath), 'Cloudflare Pages _headers file is missing.');
if (existsSync(headersPath)) {
  const headers = readFileSync(headersPath, 'utf8');
  for (const header of ['X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) {
    check(headers.includes(`${header}:`), `_headers is missing ${header}.`);
  }
}

if (failures.length) {
  console.error(`Site audit failed with ${failures.length} issue(s):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`Site audit passed: ${htmlFiles.length} HTML files, main.js v${mainVersion}, style.css v${styleVersion}, consent-mode.js v${consentVersion}.`);
}
