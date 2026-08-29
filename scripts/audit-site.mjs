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

check(htmlFiles.length === 57, `Expected 57 source HTML files, found ${htmlFiles.length}.`);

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
      && html.indexOf('consent-mode.js') < html.indexOf("PBTConsent?.loadTagManager?.('GTM-NRRK8CDW')"),
    `${path}: consent controller must load before the GTM consent gate.`
  );
  check(matches(html, /PBTConsent\?\.loadTagManager\?\.\(['"]GTM-NRRK8CDW['"]\)/g).length === 1, `${path}: expected one consent-gated GTM loader.`);
  check(!html.includes('googletagmanager.com/gtm.js'), `${path}: contains an unconditional GTM network loader.`);
  check(!html.includes('googletagmanager.com/ns.html'), `${path}: GTM noscript bypasses the consent default.`);
  check(
    !/<iframe\b[^>]*\ssrc=["']https:\/\/(?:www\.youtube(?:-nocookie)?\.com|maps\.google\.com)[^"']*["']/i.test(html),
    `${path}: a YouTube or Google Maps iframe loads before an explicit consent path.`
  );
  check(!html.includes('https://img.youtube.com'), `${path}: contains a runtime YouTube thumbnail request.`);
  if (/pages[\\/]bai-viet-/.test(file) && html.includes('patient-feedback-disclaimer')) {
    check(!html.includes('class="article-hero-image"'), `${path}: feedback detail pages must show video/content without a separate hero image.`);
    check(/<link\s+rel="canonical"\s+href="https:\/\/dongyphambatuan\.com\/chia-se-nguoi-benh\/[^/]+\/[^/]+\/">/i.test(html), `${path}: patient-story canonical URL must live under /chia-se-nguoi-benh/<nhom-benh>/.`);
    check(!/<link\s+rel="canonical"\s+href="https:\/\/dongyphambatuan\.com\/bai-viet\//i.test(html), `${path}: feedback canonical URL still uses /bai-viet/.`);
  }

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
check(externalEmbedCount === 40, `Expected 40 consent-gated static embeds, found ${externalEmbedCount}.`);

const homePage = readFileSync(join(projectRoot, 'index.html'), 'utf8');
const aboutPage = readFileSync(join(pageDirectory, 'gioi-thieu.html'), 'utf8');
const televisionPage = readFileSync(join(pageDirectory, 'gioi-thieu-truyen-hinh.html'), 'utf8');
const pressPage = readFileSync(join(pageDirectory, 'gioi-thieu-goc-bao-chi.html'), 'utf8');
const newsPage = readFileSync(join(pageDirectory, 'tin-tuc.html'), 'utf8');
const mainSource = readFileSync(join(projectRoot, 'js', 'main.js'), 'utf8');
const redirectsSource = readFileSync(join(projectRoot, '_redirects'), 'utf8');
const sitemapSource = readFileSync(join(projectRoot, 'sitemap.xml'), 'utf8');
const pressLogoPattern = /\bclass=["'][^"']*\bpress-home-logo\b[^"']*["']/gi;
const pressPreviewPattern = /\bclass=["'][^"']*\bpress-home-preview(?=\s|["'])[^"']*["']/gi;
check(matches(homePage, pressLogoPattern).length === 8, 'Homepage must show logos for 5 television videos and 3 featured press articles.');
check(matches(pressPage, pressLogoPattern).length === 9, 'Press page must show logos for exactly 9 press articles.');
check(matches(homePage, pressPreviewPattern).length === 8, 'Homepage must show previews for 5 television videos and 3 featured press articles.');
check(matches(pressPage, pressPreviewPattern).length === 9, 'Press page must show previews for exactly 9 press articles.');
check(matches(televisionPage, pressLogoPattern).length === 5, 'Television page must show logos for exactly 5 VTV videos.');
check(matches(televisionPage, pressPreviewPattern).length === 5, 'Television page must show previews for exactly 5 VTV videos.');
check(matches(aboutPage, /class=["']about-hub-card["']/gi).length === 7, 'About overview must show exactly 7 directory cards.');
check(aboutPage.includes('class="about-hub-card" href="/gioi-thieu/truyen-hinh"'), 'About overview is missing the television card.');
check(aboutPage.includes('class="about-hub-card" href="/gioi-thieu/goc-bao-chi"'), 'About overview is missing the press card.');
check(mainSource.includes('href="/gioi-thieu/truyen-hinh" class="dropdown-link'), 'Shared About menu is missing the television link.');
check(mainSource.includes('href="/gioi-thieu/goc-bao-chi" class="dropdown-link'), 'Shared About menu is missing the press link.');
check(
  mainSource.includes('href="/pages/tuyen-dung.html" class="nav-link${activeAttributes(\'recruitment\')}"'),
  'Shared main menu is missing the Recruitment link.'
);
check(matches(mainSource, /data-article-news-topic="/g).length === 4, 'Shared News menu must contain exactly 4 disease groups.');
check(!mainSource.includes('href="/pages/cam-nang.html"'), 'Shared site chrome still links to the removed Cẩm nang hub.');
check(matches(newsPage, /data-news-topic="/g).length === 5, 'News hub must show All plus exactly 4 disease filters.');
check(!newsPage.includes('data-news-type='), 'News hub still contains the former Cẩm nang/Tin tức type filter.');
check(newsPage.includes('Tin tức chuyên khoa'), 'News hub is missing its specialty-news heading.');
check(mainSource.includes("topicSlug: 'suy-gian-tinh-mach'"), 'The general foot-soak article is not assigned to a disease group.');
check(redirectsSource.includes('/pages/cam-nang.html /pages/tin-tuc 301'), 'The former Cẩm nang URL does not redirect to Tin tức.');
check(!sitemapSource.includes('/pages/cam-nang</loc>'), 'The removed Cẩm nang hub remains in the sitemap.');
check(homePage.includes('href="/gioi-thieu/truyen-hinh" class="dropdown-link"'), 'Homepage static menu is missing the television link.');
check(homePage.includes('href="/gioi-thieu/goc-bao-chi" class="dropdown-link"'), 'Homepage static menu is missing the press link.');
check(homePage.includes('id="truyen-hinh" data-home-order="03"'), 'Homepage television section must appear after the medical team.');
check(homePage.includes('id="giai-thuong" data-home-order="04"'), 'Homepage awards section must appear after television.');
check(matches(pressPage, /\bpress-home-preview--vtv\b/gi).length === 0, 'Press page must use real VTV video frames instead of branded fallback previews.');
for (const vtvPreviewPath of [
  '/images/press/previews/vtv-thay-thuoc-tu-tam.webp',
  '/images/press/previews/vtv-chung-benh-suy-gian-tinh-mach.webp',
  '/images/press/previews/vtv-dieu-tri-suy-gian-tinh-mach-dong-y.webp'
]) {
  check(homePage.includes(vtvPreviewPath), `Homepage television section is missing VTV preview: ${vtvPreviewPath}.`);
}
for (const vtvVideoUrl of [
  'https://vtv.vn/video/co-the-ban-noi-gi-ap-dung-dong-y-trong-dieu-tri-hiem-muon-726665.htm',
  'https://vtv.vn/video/tuoi-cao-guong-sang-thay-thuoc-tu-tam-678063.htm',
  'https://vtv.vn/video/song-khoe-moi-ngay-chung-benh-suy-gian-tinh-mach-646279.htm',
  'https://vtv.vn/video/song-khoe-moi-ngay-dieu-tri-suy-gian-tinh-mach-bang-dong-y-654888.htm',
  'https://vtv.vn/video/song-khoe-moi-ngay-phong-va-dieu-tri-suy-gian-tinh-mach-695791.htm'
]) {
  check(homePage.includes(vtvVideoUrl), `Homepage television section is missing VTV video: ${vtvVideoUrl}.`);
  check(televisionPage.includes(vtvVideoUrl), `Television page is missing VTV video: ${vtvVideoUrl}.`);
  check(!pressPage.includes(vtvVideoUrl), `VTV video must be separated from the press page: ${vtvVideoUrl}.`);
}

const feedbackOverview = readFileSync(join(pageDirectory, 'phan-hoi.html'), 'utf8');
const feedbackCategorySource = readFileSync(join(projectRoot, 'js', 'feedback-category.js'), 'utf8');
check(feedbackOverview.includes('youtube-nocookie.com/embed/udN2m06jvTA'), 'Bà Dung video is missing from the feedback overview.');
check(feedbackCategorySource.includes("videoId: 'udN2m06jvTA'"), 'Bà Dung video is missing from the varicose-vein feedback category.');
check(feedbackOverview.includes('youtube-nocookie.com/embed/naRVJMEhY3k'), 'Chú Hoan video is missing from the feedback overview.');
check(feedbackCategorySource.includes("videoId: 'naRVJMEhY3k'"), 'Chú Hoan video is missing from the varicose-vein feedback category.');
check(feedbackOverview.includes('youtube-nocookie.com/embed/VrLosx950RU'), 'Cô Thu video is missing from the feedback overview.');
check(feedbackCategorySource.includes("videoId: 'VrLosx950RU'"), 'Cô Thu video is missing from the varicose-vein feedback category.');
check(feedbackOverview.includes('youtube-nocookie.com/embed/PBk4HmkHk8Y'), 'Bác Khôi video is missing from the feedback overview.');
check(feedbackCategorySource.includes("videoId: 'PBk4HmkHk8Y'"), 'Bác Khôi video is missing from the varicose-vein feedback category.');
check(feedbackOverview.includes('youtube-nocookie.com/embed/vDJ_64R8djI'), 'Cô Hợi video is missing from the feedback overview.');
check(feedbackCategorySource.includes("videoId: 'vDJ_64R8djI'"), 'Cô Hợi video is missing from the varicose-vein feedback category.');
check(feedbackCategorySource.includes("videoId: 'c_HhJYVMUfY'"), 'Cô Thúy video is missing from the varicose-vein feedback category.');
check(feedbackOverview.includes('youtube-nocookie.com/embed/c_HhJYVMUfY'), 'Cô Thúy video is missing from the feedback overview.');
check(feedbackOverview.includes('youtube-nocookie.com/embed/Nw2WBJ7wLgw'), 'Chị Yến video is missing from the feedback overview.');
check(feedbackCategorySource.includes("videoId: 'Nw2WBJ7wLgw'"), 'Chị Yến video is missing from the infertility feedback category.');
check(feedbackOverview.includes('youtube-nocookie.com/embed/xk1sB-nDe2I'), 'Thanh Hóa infertility video is missing from the feedback overview.');
check(feedbackCategorySource.includes("videoId: 'xk1sB-nDe2I'"), 'Thanh Hóa video is missing from the infertility feedback category.');
check(
  feedbackCategorySource.indexOf("videoId: 'xk1sB-nDe2I'") < feedbackCategorySource.indexOf("videoId: 'Nw2WBJ7wLgw'"),
  'The Thanh Hóa infertility feedback video must appear first in its category.'
);
check(
  feedbackCategorySource.indexOf("videoId: 'Nw2WBJ7wLgw'") < feedbackCategorySource.indexOf("videoId: 'a-jSbPSmweQ'"),
  'The newest infertility feedback video must appear first in its category.'
);
check(
  feedbackOverview.match(/patient-story-compact-grid[\s\S]*?youtube-nocookie\.com\/embed\/([^"']+)/i)?.[1] === 'udN2m06jvTA',
  'The newest video, Bà Dung, must be the first card on the feedback overview.'
);
check(
  feedbackCategorySource.indexOf("videoId: 'udN2m06jvTA'") < feedbackCategorySource.indexOf("videoId: 'naRVJMEhY3k'"),
  'Bà Dung video must appear first in the varicose-vein category.'
);
check(
  feedbackOverview.indexOf('youtube-nocookie.com/embed/naRVJMEhY3k') < feedbackOverview.indexOf('youtube-nocookie.com/embed/c_HhJYVMUfY'),
  'Chú Hoan video must appear before older varicose-vein feedback on the feedback overview.'
);
check(
  feedbackCategorySource.indexOf("videoId: 'naRVJMEhY3k'") < feedbackCategorySource.indexOf("videoId: 'c_HhJYVMUfY'"),
  'Chú Hoan video must appear first in the varicose-vein category.'
);
check(
  feedbackOverview.indexOf('youtube-nocookie.com/embed/c_HhJYVMUfY') < feedbackOverview.indexOf('youtube-nocookie.com/embed/vDJ_64R8djI'),
  'Cô Thúy video must appear before older varicose-vein feedback on the feedback overview.'
);
check(
  feedbackCategorySource.indexOf("videoId: 'c_HhJYVMUfY'") < feedbackCategorySource.indexOf("videoId: 'vDJ_64R8djI'"),
  'Cô Thúy video must appear first in the varicose-vein category.'
);
check(
  feedbackOverview.indexOf('youtube-nocookie.com/embed/vDJ_64R8djI') < feedbackOverview.indexOf('youtube-nocookie.com/embed/VrLosx950RU'),
  'The newest feedback video must appear first on the feedback overview.'
);
check(
  feedbackCategorySource.indexOf("videoId: 'vDJ_64R8djI'") < feedbackCategorySource.indexOf("videoId: 'VrLosx950RU'"),
  'The newest feedback video must appear first in the varicose-vein category.'
);
check(matches(feedbackOverview, /class=["']patient-story-detail-link["']/gi).length === 19, 'Every feedback overview card must link to its own detail page.');
check(feedbackCategorySource.includes('patient-story-detail-link'), 'Feedback category cards must link to their detail pages.');
const feedbackDetailLinks = matches(feedbackOverview, /class=["']patient-story-detail-link["'][^>]*href=["']\/chia-se-nguoi-benh\/([^/]+)\/([^/]+)\/["']/gi);
check(feedbackDetailLinks.length === 19, 'Every patient-story card URL must use /chia-se-nguoi-benh/<nhom-benh>/<slug>/.');
for (const [, category, slug] of feedbackDetailLinks) {
  check(['suy-gian-tinh-mach', 'hiem-muon', 'ho-tro-nguoi-benh-u', 'phuc-hoi-van-dong'].includes(category), `Unknown feedback URL category: ${category}.`);
  check(existsSync(join(pageDirectory, `bai-viet-${slug}.html`)), `Feedback detail page is missing for slug: ${slug}.`);
}
check(!/patient-story-detail-link[^>]*href=["']\/bai-viet\//i.test(feedbackOverview), 'Feedback overview still links to /bai-viet/.');
check(!/detailUrl:\s*["']\/bai-viet\//i.test(feedbackCategorySource), 'Feedback category data still links to /bai-viet/.');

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
  check(/href=["']https:\/\/zalo\.me\/2624033253142377454["']/i.test(html), `${path}: missing Zalo Official Account CTA.`);
}

const tumorPage = readFileSync(join(pageDirectory, 'chuyen-khoa-ho-tro-benh-u.html'), 'utf8');
const tumorImage = 'chuyen-khoa-ho-tro-u-nen-thay-thao-duoc-v4.png';
check(existsSync(join(projectRoot, 'images', tumorImage)), `Missing tumor-specialty image: images/${tumorImage}.`);
check(tumorPage.includes(`/images/${tumorImage}`), 'Tumor-specialty page does not reference the approved herb/tumor image.');

const eveningLegArticleSlug = 'chan-nang-moi-ve-chieu-suy-gian-tinh-mach-yhct';
check(
  mainSource.includes(`slug: '${eveningLegArticleSlug}'`)
    && mainSource.includes("categorySlug: 'suy-gian-tinh-mach'")
    && mainSource.includes("contentType: 'news'"),
  'The evening leg-heaviness article is missing from the varicose-vein news data.'
);
check(
  existsSync(join(pageDirectory, `bai-viet-${eveningLegArticleSlug}.html`)),
  'The generated evening leg-heaviness article page is missing.'
);
check(
  mainSource.indexOf("youtubeUrl: 'https://youtu.be/vDJ_64R8djI'") < mainSource.indexOf("youtubeUrl: 'https://youtu.be/VrLosx950RU'"),
  'The newest feedback article must appear first in the shared article data.'
);
const styleSource = readFileSync(join(projectRoot, 'css', 'style.css'), 'utf8');
const messengerPattern = /messenger|m\.me|facebook-messenger|float-messenger/i;
check(!messengerPattern.test(mainSource), 'Messenger code remains in main.js.');
check(!messengerPattern.test(styleSource), 'Messenger styles remain in style.css.');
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
  mainSource.includes("const FORM_PRIVACY_POLICY_VERSION = '2026-08-28';"),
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

for (const videoId of ['Nep0B4HqH8o', 'zEXE40EyIUQ', 'JCM9sD2S6gk', 'EFlUTz0b1y0', 'YW_2BND4bAQ', 'oMpv6Oz0GbM', 'VrLosx950RU', 'PBk4HmkHk8Y', 'vDJ_64R8djI', 'ZAiXaWDun9Q', 'a-jSbPSmweQ', 'Nw2WBJ7wLgw', 'xk1sB-nDe2I']) {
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
check(consentSource.includes('loadTagManager'), 'Consent controller does not expose the GTM consent gate.');
check(consentSource.includes("currentChoice !== 'all'"), 'GTM can load before measurement consent is granted.');

const appointmentSource = readFileSync(join(projectRoot, 'functions', 'api', 'appointments.js'), 'utf8');
check(appointmentSource.includes('env.LEADS_DB'), 'Appointments API does not use the LEADS_DB binding.');
check(appointmentSource.includes('verifyTurnstile'), 'Appointments API does not verify Turnstile.');
check(!appointmentSource.includes('Turnstile disabled or bypassed'), 'Appointments API still bypasses Turnstile.');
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
