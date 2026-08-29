import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, '..');
const mainJsPath = path.join(projectRoot, 'js', 'main.js');
const pagesDirectory = path.join(projectRoot, 'pages');
const redirectsPath = path.join(projectRoot, '_redirects');
const sitemapPath = path.join(projectRoot, 'sitemap.xml');
const siteOrigin = 'https://dongyphambatuan.com';
const lastModified = new Date().toISOString().slice(0, 10);

const source = fs.readFileSync(mainJsPath, 'utf8');
const declaration = 'const DEFAULT_NEWS_ARTICLES = ';
const declarationStart = source.indexOf(declaration);
const arrayStart = source.indexOf('[', declarationStart);
// Helper functions may be inserted between the data array and initNewsSystem.
// The first standalone array terminator after the declaration is therefore a
// more stable boundary than the name of the next function.
const arrayEndMarker = '\n];';
const arrayEnd = source.indexOf(arrayEndMarker, arrayStart);

if (declarationStart < 0 || arrayStart < 0 || arrayEnd < 0) {
  throw new Error('Không tìm thấy DEFAULT_NEWS_ARTICLES trong js/main.js.');
}

const articleLiteral = source.slice(arrayStart, arrayEnd + 2);
const articles = vm.runInNewContext(`(${articleLiteral})`, Object.create(null), { timeout: 1000 });

const toSlug = title => String(title || '')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/đ/g, 'd')
  .replace(/Đ/g, 'D')
  .replace(/&/g, ' va ')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '');

const articleSlug = article => String(article.slug || toSlug(article.title));

const escapeHtml = value => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

const stripHtml = value => String(value || '')
  .replace(/<script[\s\S]*?<\/script>/gi, ' ')
  .replace(/<style[\s\S]*?<\/style>/gi, ' ')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&nbsp;|&#160;/gi, ' ')
  .replace(/&amp;/gi, '&')
  .replace(/&quot;/gi, '"')
  .replace(/&#39;/gi, "'")
  .replace(/\s+/g, ' ')
  .trim();

const truncate = (value, maximum = 158) => {
  const text = stripHtml(value);
  if (text.length <= maximum) return text;
  return `${text.slice(0, maximum - 1).replace(/\s+\S*$/, '')}…`;
};

const articleImage = article => {
  const image = String(article.image || '').trim();
  if (!image) return '/images/logo-pham-ba-tuan.png';
  if (/^https?:\/\//i.test(image)) return image;
  return `/${image.replace(/^\.\.\//, '').replace(/^\.\//, '').replace(/^\//, '')}`;
};

const articleYoutubeId = article => {
  const value = String(article.youtubeUrl || '').trim();
  const match = value.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([A-Za-z0-9_-]{6,20})/);
  return match?.[1] || '';
};

const articleVideoHtml = article => {
  const videoId = articleYoutubeId(article);
  if (!videoId) return '';
  return `
          <section class="article-feedback-video" aria-label="Video chia sẻ người bệnh">
            <div class="video-embed-wrapper">
              <iframe data-external-src="https://www.youtube-nocookie.com/embed/${videoId}" title="Video: ${escapeHtml(article.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>
            </div>
          </section>`;
};

const normalizeContentAssets = html => String(html || '')
  .replace(/(["'])\.\.\/images\//g, '$1/images/')
  .replace(/(["'])\.\/images\//g, '$1/images/');

const plainContentHtml = article => String(article.content || '')
  .split(/\n\s*\n/)
  .filter(Boolean)
  .map(paragraph => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`)
  .join('\n');

const isPatientStory = article => {
  const category = String(article.category || '').toLowerCase();
  const categorySlug = String(article.categorySlug || '').toLowerCase();
  return category === 'chia sẻ người bệnh'
    || category.includes('bệnh nhân')
    || category.includes('người bệnh')
    || categorySlug.includes('benh-nhan')
    || categorySlug.includes('nguoi-benh');
};

const patientStoryDisclaimerHtml = article => isPatientStory(article) ? `
          <p class="patient-feedback-disclaimer">Nội dung trên là chia sẻ của một người bệnh cụ thể. Mức độ cải thiện có thể khác nhau tùy nguyên nhân, tình trạng, cơ địa và mức độ tuân thủ. Người bệnh cần được thăm khám trước khi lựa chọn phương pháp điều trị.</p>` : '';

const healthGuideSlugs = new Set([
  'suy-gian-tinh-mach',
  'hiem-muon',
  'co-xuong-khop',
  'xuong-khop',
  'ho-tro-u',
  'kien-thuc',
  'bai-thuoc-co-phuong',
  'duong-sinh'
]);

const isHealthGuide = article => {
  if (article.contentType) return article.contentType === 'health-guide';
  return healthGuideSlugs.has(String(article.categorySlug || '').toLowerCase())
    || article.id === 'chan-nang-moi-nen-chuom-nong-hay-lanh'
    || /^post-[1-2]$/.test(article.id || '');
};

const articleSection = article => {
  if (isPatientStory(article)) return 'feedback';
  if (isHealthGuide(article)) return 'guide';
  return 'news';
};

const articlePath = article => isPatientStory(article)
  ? `/chia-se-nguoi-benh/${article.feedbackCategory || 'khac'}/${articleSlug(article)}/`
  : `/bai-viet/${articleSlug(article)}/`;

const articleTopic = article => {
  const categorySlug = String(article.topicSlug || article.categorySlug || '').trim().toLowerCase();
  const genericSlugs = new Set(['kien-thuc', 'tin-tuc', 'bai-viet']);
  const rawTopic = !categorySlug || genericSlugs.has(categorySlug)
    ? toSlug(article.category || '')
    : categorySlug;
  return ({ 'xuong-khop': 'co-xuong-khop', 'benh-u': 'ho-tro-u' })[rawTopic] || rawTopic;
};

const hasArticleContent = article => Boolean(stripHtml(article.contentHtml || article.content));

const relatedArticlesFor = currentArticle => {
  const related = [];
  const currentKey = articleSlug(currentArticle);
  const currentTopic = articleTopic(currentArticle);
  const currentSection = articleSection(currentArticle);
  const seen = new Set([currentKey]);

  const add = candidate => {
    const candidateKey = articleSlug(candidate);
    if (!candidateKey || seen.has(candidateKey) || !hasArticleContent(candidate) || related.length >= 4) return;
    seen.add(candidateKey);
    related.push(candidate);
  };

  if (currentTopic) {
    articles
      .filter(candidate => articleSection(candidate) === currentSection && articleTopic(candidate) === currentTopic)
      .forEach(add);
  }
  if (currentTopic && related.length < 4) {
    articles.filter(candidate => articleTopic(candidate) === currentTopic).forEach(add);
  }
  if (related.length < 4) {
    articles.filter(candidate => articleSection(candidate) === currentSection).forEach(add);
  }
  if (related.length < 4) articles.forEach(add);

  return related.slice(0, 4);
};

const backDestination = article => articleSection(article) === 'feedback'
  ? ['/chia-se-nguoi-benh', 'Quay Lại Chia Sẻ Người Bệnh']
  : [`/pages/tin-tuc.html?nhom=${encodeURIComponent(articleTopic(article))}`, 'Quay Lại Tin Tức'];

const relatedHtml = article => {
  const related = relatedArticlesFor(article);
  if (!related.length) return '';

  return `
        <section class="article-related-section" aria-labelledby="relatedArticlesTitle">
          <div class="article-related-header">
            <span class="article-related-eyebrow"><i class="fa-solid fa-book-open-reader"></i> Đọc thêm</span>
            <h2 class="article-related-title" id="relatedArticlesTitle">Bài Viết Liên Quan</h2>
          </div>
          <div class="news-grid article-related-grid" role="region" aria-label="Các bài viết liên quan" tabindex="0">
            ${related.map((item, index) => `
            <a class="news-card related-article-card related-article-link" href="${articlePath(item)}" aria-labelledby="relatedArticleTitle${index}">
              <div class="news-img"><img src="${escapeHtml(articleImage(item))}" alt="" loading="lazy" decoding="async"></div>
              <div class="news-body">
                <span class="news-cat">${escapeHtml(item.category)}</span>
                <h3 id="relatedArticleTitle${index}">${escapeHtml(item.title)}</h3>
                <p>${escapeHtml(item.summary || '')}</p>
                <span class="news-readmore">Xem bài viết <i class="fa-solid fa-arrow-right"></i></span>
              </div>
            </a>`).join('')}
          </div>
        </section>`;
};

const bookingModalHtml = `
  <div class="modal-overlay" id="bookingModal">
    <div class="modal-dialog">
      <div class="modal-header">
        <h3><i class="fa-solid fa-calendar-check" style="color: var(--gold);"></i> Đặt Lịch Khám</h3>
        <button type="button" class="modal-close-btn" data-modal-close aria-label="Đóng biểu mẫu"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="modal-body">
        <form class="modal-form-grid" id="modalBookingForm">
          <div class="form-group"><label>Họ và tên bệnh nhân *</label><input type="text" name="fullname" class="form-control" autocomplete="name" required></div>
          <div class="form-group"><label>Số điện thoại liên hệ *</label><input type="tel" name="phone" class="form-control" autocomplete="tel" required></div>
          <div class="form-group"><label>Chọn chuyên khoa *</label><select name="service" class="form-control" required><option value="Suy Giãn Tĩnh Mạch">Suy Giãn Tĩnh Mạch</option><option value="Hiếm Muộn">Hiếm Muộn Nữ Giới</option><option value="Bệnh Lý Xương Khớp">Bệnh Lý Xương Khớp</option><option value="Hỗ Trợ Người Bệnh U">Hỗ Trợ Người Bệnh U</option></select></div>
          <div class="form-group full-width"><label>Mô tả triệu chứng hiện tại</label><textarea name="note" class="form-control" rows="3"></textarea></div>
          <div class="form-group full-width" style="margin-top: 10px;"><button type="submit" class="btn btn-gold btn-lg" style="width: 100%;"><i class="fa-solid fa-paper-plane"></i> Gửi Đăng Ký Khám Ngay</button></div>
        </form>
      </div>
    </div>
  </div>`;

const renderArticlePage = article => {
  const slug = articleSlug(article);
  const canonicalUrl = `${siteOrigin}${articlePath(article)}`;
  const imageUrl = articleImage(article);
  const absoluteImageUrl = /^https?:\/\//i.test(imageUrl) ? imageUrl : `${siteOrigin}${imageUrl}`;
  const description = truncate(article.summary || article.contentHtml || article.content);
  const content = normalizeContentAssets(article.contentHtml || plainContentHtml(article));
  const [backHref, backLabel] = backDestination(article);
  const structuredData = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description,
    image: absoluteImageUrl,
    mainEntityOfPage: canonicalUrl,
    inLanguage: 'vi-VN',
    author: { '@type': 'Organization', name: 'Phòng Chẩn trị YHCT Phạm Bá Tuân', url: siteOrigin },
    publisher: {
      '@type': 'Organization',
      name: 'Phòng Chẩn trị YHCT Phạm Bá Tuân',
      logo: { '@type': 'ImageObject', url: `${siteOrigin}/images/logo-pham-ba-tuan.png` }
    }
  }).replace(/</g, '\\u003c');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <script src="/js/consent-mode.js?v=20260828-1"></script>
  <!-- Google Tag Manager -->
  <script>window.PBTConsent?.loadTagManager?.('GTM-NRRK8CDW');</script>
  <!-- End Google Tag Manager -->
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(article.title)} | YHCT Phạm Bá Tuân</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${canonicalUrl}">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="vi_VN">
  <meta property="og:site_name" content="Phòng Chẩn trị YHCT Phạm Bá Tuân">
  <meta property="og:title" content="${escapeHtml(article.title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${canonicalUrl}">
  <meta property="og:image" content="${escapeHtml(absoluteImageUrl)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(article.title)}">
  <meta name="twitter:description" content="${escapeHtml(description)}">
  <meta name="twitter:image" content="${escapeHtml(absoluteImageUrl)}">
  <link rel="icon" type="image/png" sizes="512x512" href="/favicon.png">
  <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png">
  <link rel="shortcut icon" href="/favicon.ico">
  <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
  <link rel="manifest" href="/site.webmanifest">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css">
  <link rel="stylesheet" href="/css/style.css?v=20260829-2">
  <script type="application/ld+json">${structuredData}</script>
</head>
<body>
  <div class="top-bar"></div>
  <header class="site-header"></header>
  <main>
    <article class="section-padding" style="background: var(--bg-page); min-height: 70vh;">
      <div class="container" style="max-width: 920px;">
        <div id="articleDetailContainer" data-article-id="${escapeHtml(article.id)}" style="background:#fff;padding:40px;border-radius:var(--radius-lg);border:1px solid var(--border-color);box-shadow:var(--shadow-sm);">
          <header class="article-detail-header">
            <span class="news-cat">${escapeHtml(article.category)}</span>
            <h1>${escapeHtml(article.title)}</h1>
            <div class="article-detail-meta"><span class="article-view-count" data-article-view="${slug}"><i class="fa-regular fa-eye" aria-hidden="true"></i> <span class="article-view-number">—</span> lượt đọc</span></div>
          </header>
          ${isPatientStory(article) ? '' : `<img class="article-hero-image" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(article.title)}" width="1200" height="675" fetchpriority="high">`}
          ${articleVideoHtml(article)}
          <div class="article-detail-content">${content}</div>${patientStoryDisclaimerHtml(article)}${relatedHtml(article)}
        </div>
        <div style="margin-top:30px;text-align:center;"><a href="${backHref}" class="btn btn-outline-primary" id="articleBackLink"><i class="fa-solid fa-arrow-left"></i> ${backLabel}</a></div>
      </div>
    </article>
  </main>
  <footer class="site-footer"></footer>
${bookingModalHtml}
  <div class="toast-container" id="toastContainer"></div>
  <script src="/js/search-modal.js?v=20260829-2"></script>
  <script src="/js/main.js?v=20260829-3"></script>
</body>
</html>
`;
};

const generatedFilePrefix = 'bai-viet-';
const generatedArticles = articles.filter(hasArticleContent);
const generatedSlugs = new Set();

for (const article of generatedArticles) {
  const slug = articleSlug(article);
  generatedSlugs.add(slug);
  fs.writeFileSync(
    path.join(pagesDirectory, `${generatedFilePrefix}${slug}.html`),
    renderArticlePage(article),
    'utf8'
  );
}

const replaceGeneratedBlock = (filePath, startMarker, endMarker, content) => {
  const current = fs.readFileSync(filePath, 'utf8');
  const start = current.indexOf(startMarker);
  const end = current.indexOf(endMarker, start + startMarker.length);
  if (start < 0 || end < 0) throw new Error(`Thiếu marker trong ${path.basename(filePath)}.`);
  const before = current.slice(0, start + startMarker.length);
  const after = current.slice(end);
  fs.writeFileSync(filePath, `${before}\n${content}\n${after}`, 'utf8');
};

const routeLines = generatedArticles.flatMap(article => {
  const slug = articleSlug(article);
  const canonicalPath = articlePath(article);
  const routes = [
    `${canonicalPath.slice(0, -1)} ${canonicalPath} 301`,
    `${canonicalPath} /pages/${generatedFilePrefix}${slug} 200`
  ];
  if (isPatientStory(article)) {
    const legacyPath = `/phan-hoi/${article.feedbackCategory || 'khac'}/${slug}`;
    routes.push(
      `${legacyPath} ${canonicalPath} 301`,
      `${legacyPath}/ ${canonicalPath} 301`,
      `/bai-viet/${slug} ${canonicalPath} 301`,
      `/bai-viet/${slug}/ ${canonicalPath} 301`
    );
  }
  return routes;
}).join('\n');

replaceGeneratedBlock(
  redirectsPath,
  '# BEGIN GENERATED ARTICLE ROUTES',
  '# END GENERATED ARTICLE ROUTES',
  routeLines
);

const sitemapLines = generatedArticles
  .map(article => `  <url><loc>${siteOrigin}${articlePath(article)}</loc><lastmod>${lastModified}</lastmod></url>`)
  .join('\n');

replaceGeneratedBlock(
  sitemapPath,
  '  <!-- BEGIN GENERATED ARTICLE URLS -->',
  '  <!-- END GENERATED ARTICLE URLS -->',
  sitemapLines
);

console.log(`Đã tạo ${generatedSlugs.size} trang bài viết SEO.`);
