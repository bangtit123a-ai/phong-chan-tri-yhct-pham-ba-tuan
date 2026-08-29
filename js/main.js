/**
 * PHÒNG CHẨN TRỊ Y HỌC CỔ TRUYỀN PHẠM BÁ TUÂN
 * Core interactive scripts, booking, modal and news rendering system
 */

/**
 * Starts a browser reload at the top without changing normal back/forward
 * scroll restoration or in-page anchor navigation.
 */
function resetScrollOnReload() {
  const navigationEntry = performance.getEntriesByType?.('navigation')?.[0];
  const isReload = navigationEntry
    ? navigationEntry.type === 'reload'
    : performance.navigation?.type === 1;

  if (!isReload) return;

  const previousScrollRestoration = 'scrollRestoration' in history
    ? history.scrollRestoration
    : null;

  if (previousScrollRestoration !== null) {
    history.scrollRestoration = 'manual';
  }

  const jumpToTop = () => {
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousScrollBehavior;
  };

  jumpToTop();
  window.addEventListener('pageshow', () => {
    jumpToTop();
    requestAnimationFrame(() => {
      jumpToTop();
      if (previousScrollRestoration !== null) {
        history.scrollRestoration = previousScrollRestoration;
      }
    });
  }, { once: true });
}

resetScrollOnReload();

document.addEventListener('DOMContentLoaded', () => {
  syncSiteChrome();
  initConsentPreferences();
  initConsentGatedEmbeds();
  arrangeHomePageSections();
  initFeedbackMenu();
  initHeader();
  initHeroSlider();
  initHeroSlideLinks();
  initFacilityCarousels();
  initTeamProfileReveal();
  initServiceTabs();
  initPriceFilter();
  initFloatingActions();
  initModals();
  initPrivacySafeTracking();
  initBookingForms();
  initRecruitmentForm();
  initSearch();
  initScrollTop();
  initFaqAccordion();
  initNewsSystem();
  initPatientStorySummaries();
  initPatientStoryPagination();
  initVideoTestimonialPagination();
  initClickableNewsCards();
});

/**
 * Keeps every homepage block in the editorial order declared in the HTML.
 * This prevents partial legacy reordering from moving the medical team above
 * the clinic introduction after DOMContentLoaded.
 */
function arrangeHomePageSections() {
  const normalizedPath = window.location.pathname.replace(/\/+$/, '') || '/';
  const pageName = (normalizedPath.split('/').pop() || 'index').replace(/\.html$/, '');
  if (normalizedPath !== '/' && pageName !== 'index') return;

  const orderedSections = Array.from(document.querySelectorAll('section[data-home-order]'))
    .sort((first, second) => Number(first.dataset.homeOrder) - Number(second.dataset.homeOrder));
  if (orderedSections.length === 0) return;

  const parent = orderedSections[0].parentElement;
  if (!parent || orderedSections.some(section => section.parentElement !== parent)) return;

  const firstCurrentSection = Array.from(parent.children)
    .find(child => orderedSections.includes(child));
  if (!firstCurrentSection) return;

  const insertionMarker = document.createComment('homepage-section-order');
  parent.insertBefore(insertionMarker, firstCurrentSection);
  orderedSections.forEach(section => parent.insertBefore(section, insertionMarker));
  insertionMarker.remove();
}

/**
 * Makes each live specialty slide open its dedicated disease page without
 * interfering with the slider controls or links inside the slide.
 */
function initHeroSlideLinks() {
  document.querySelectorAll('.hero-slide[data-specialty-url]').forEach(slide => {
    const destination = slide.dataset.specialtyUrl;
    if (!destination) return;

    slide.classList.add('hero-slide-clickable');
    slide.setAttribute('role', 'link');
    slide.setAttribute('tabindex', '0');

    slide.addEventListener('click', event => {
      if (event.target.closest('a, button')) return;
      window.location.href = destination;
    });

    slide.addEventListener('keydown', event => {
      if (event.target !== slide || (event.key !== 'Enter' && event.key !== ' ')) return;
      event.preventDefault();
      window.location.href = destination;
    });
  });
}

/**
 * Keeps the shared top bar, header and footer identical across every real page.
 * The legacy doctor-team HTML file redirects immediately, so it is skipped to
 * avoid a visible shell flash before navigation completes.
 */
function syncSiteChrome() {
  const pathname = window.location.pathname.replace(/\/{2,}/g, '/').toLowerCase();
  const normalizedPath = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const pageName = (normalizedPath.split('/').pop() || 'index').replace(/\.html$/, '');
  const chromeSearchParams = new URLSearchParams(window.location.search);
  const requestedNewsTopic = chromeSearchParams.get('nhom');
  if (pageName === 'doi-ngu-bac-si') return;

  const isArticlePage = normalizedPath.includes('/bai-viet/')
    || /^\/chia-se-nguoi-benh\/[^/]+\/[^/]+$/.test(normalizedPath)
    || pageName === 'chi-tiet-tin-tuc';
  let activeSection = '';

  if (normalizedPath === '/' || pageName === 'index') activeSection = 'home';
  else if (
    normalizedPath === '/gioi-thieu'
    || normalizedPath.startsWith('/gioi-thieu/')
    || pageName === 'gioi-thieu'
    || pageName === 'duoc-lieu'
    || pageName === 'doi-ngu-bac-si'
    || pageName.startsWith('gioi-thieu-')
  ) activeSection = 'about';
  else if (
    normalizedPath === '/chuyen-khoa'
    || normalizedPath.startsWith('/chuyen-khoa/')
    || pageName === 'chuyen-khoa'
    || pageName === 'dich-vu'
    || pageName.startsWith('chuyen-khoa-')
  ) activeSection = 'services';
  else if (pageName === 'cam-nang') activeSection = 'news';
  else if (
    normalizedPath === '/chia-se-nguoi-benh'
    || normalizedPath.startsWith('/chia-se-nguoi-benh/')
    || pageName === 'phan-hoi'
    || pageName.startsWith('phan-hoi-')
  ) activeSection = 'feedback';
  else if (pageName === 'tin-tuc') activeSection = 'news';
  else if (pageName === 'lien-he') activeSection = 'contact';
  else if (pageName === 'tuyen-dung') activeSection = 'recruitment';

  // Article type is resolved later from its data, then initNewsSystem marks the
  // matching Feedback or News link through these stable IDs.
  if (isArticlePage) activeSection = '';

  const isAboutOverview = normalizedPath === '/gioi-thieu' || pageName === 'gioi-thieu';
  const isServicesOverview = normalizedPath === '/chuyen-khoa' || pageName === 'chuyen-khoa' || pageName === 'dich-vu';
  const isFeedbackOverview = normalizedPath === '/chia-se-nguoi-benh' || pageName === 'phan-hoi';
  const activeAttributes = section => {
    if (activeSection !== section) return '';
    if (section === 'about' && !isAboutOverview) return ' active';
    if (section === 'services' && !isServicesOverview) return ' active';
    if (section === 'feedback' && !isFeedbackOverview) return ' active';
    return ' active" aria-current="page';
  };
  const aboutChildAttributes = (route, aliases = []) => (
    normalizedPath === route || aliases.includes(pageName)
      ? ' active" aria-current="page'
      : ''
  );
  const feedbackChildAttributes = childPage => {
    const detailPrefixes = {
      'phan-hoi-suy-gian-tinh-mach': '/chia-se-nguoi-benh/suy-gian-tinh-mach/',
      'phan-hoi-hiem-muon': '/chia-se-nguoi-benh/hiem-muon/',
      'phan-hoi-xuong-khop': '/chia-se-nguoi-benh/co-xuong-khop/',
      'phan-hoi-benh-u': '/chia-se-nguoi-benh/ho-tro-nguoi-benh-u/'
    };
    return pageName === childPage || normalizedPath.startsWith(detailPrefixes[childPage] || '__none__')
      ? ' active" aria-current="page'
      : '';
  };
  const specialtyChildAttributes = (route, childPage) => (
    normalizedPath === route || pageName === childPage
      ? ' active" aria-current="page'
      : ''
  );
  const articleHubParentAttributes = activeSection === 'news'
    ? ' active" aria-current="page'
    : '';
  const articleHubChildAttributes = topic => {
    const isCurrent = activeSection === 'news' && requestedNewsTopic === topic;
    return isCurrent ? ' active" aria-current="page' : '';
  };
  const hasBookingModal = Boolean(document.getElementById('bookingModal'));
  const hasInlineBooking = Boolean(document.getElementById('dat-lich'));
  const bookingAction = hasBookingModal
    ? `<button type="button" class="btn btn-gold btn-sm" data-modal-target="bookingModal">
        <i class="fa-solid fa-calendar-check" aria-hidden="true"></i><span>Đặt Lịch Khám</span>
      </button>`
    : `<a href="${hasInlineBooking ? '#dat-lich' : '/#dat-lich'}" class="btn btn-gold btn-sm">
        <i class="fa-solid fa-calendar-check" aria-hidden="true"></i><span>Đặt Lịch Khám</span>
      </a>`;

  const topBarHtml = `
    <div class="top-bar">
      <div class="container top-bar-inner">
        <div class="top-bar-info">
          <div class="top-bar-item"><i class="fa-solid fa-phone-volume" aria-hidden="true"></i><span>Hotline: <a href="tel:0865666261"><strong>0865.666.261</strong></a></span></div>
          <div class="top-bar-item"><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span><a class="top-bar-address-link" href="https://maps.app.goo.gl/YcEXzSeFVz9KftD2A" target="_blank" rel="noopener noreferrer" aria-label="Mở Google Maps Cơ sở 1 tại Hưng Yên">Cơ sở 1: Hưng Yên</a><span aria-hidden="true"> · </span><a class="top-bar-address-link" href="https://maps.app.goo.gl/VXQwNeArwLVpUHRD7" target="_blank" rel="noopener noreferrer" aria-label="Mở Google Maps Cơ sở 2 tại The Manor Central Park, Hà Nội">Cơ sở 2: The Manor Central Park, Hà Nội</a></span></div>
        </div>
        <div class="top-bar-actions"><span style="font-size: 0.8rem; color: #D1E5DE;"><i class="fa-regular fa-clock" aria-hidden="true"></i> Khám chữa bệnh: 08:00 - 17:00 (Hàng ngày)</span></div>
      </div>
    </div>`;

  const headerHtml = `
    <header class="site-header">
      <div class="container header-inner">
        <a href="/" class="brand-logo" aria-label="Trang chủ Phòng Chẩn trị YHCT Phạm Bá Tuân">
          <div class="logo-symbol"><img src="/images/logo-pham-ba-tuan.png" alt="Logo Phòng Chẩn trị YHCT Phạm Bá Tuân"></div>
          <span class="logo-clinic-name"><span class="logo-clinic-name-top">Phòng Chẩn trị Y học cổ truyền</span><span class="logo-clinic-name-main">Phạm Bá Tuân</span></span>
        </a>
        <nav class="nav-menu" aria-label="Điều hướng chính">
          <div class="nav-item"><a href="/" class="nav-link${activeAttributes('home')}">Trang Chủ</a></div>
          <div class="nav-item">
            <a href="/gioi-thieu" class="nav-link${activeAttributes('about')}">Giới Thiệu <i class="fa-solid fa-chevron-down" aria-hidden="true"></i></a>
            <div class="dropdown-menu">
              <a href="/gioi-thieu/lich-su-ton-chi" class="dropdown-link${aboutChildAttributes('/gioi-thieu/lich-su-ton-chi', ['gioi-thieu-lich-su-ton-chi'])}"><i class="fa-solid fa-landmark" aria-hidden="true"></i> Lịch Sử &amp; Tôn Chỉ Y Đức</a>
              <a href="/gioi-thieu/co-so-vat-chat" class="dropdown-link${aboutChildAttributes('/gioi-thieu/co-so-vat-chat', ['gioi-thieu-co-so-vat-chat'])}"><i class="fa-solid fa-hospital" aria-hidden="true"></i> Không Gian &amp; Cơ Sở Vật Chất</a>
              <a href="/gioi-thieu/doi-ngu-y-khoa" class="dropdown-link${aboutChildAttributes('/gioi-thieu/doi-ngu-y-khoa', ['gioi-thieu-doi-ngu-y-khoa', 'doi-ngu-bac-si'])}"><i class="fa-solid fa-user-doctor" aria-hidden="true"></i> Đội Ngũ Y Khoa</a>
              <a href="/gioi-thieu/nguon-duoc-lieu" class="dropdown-link${aboutChildAttributes('/gioi-thieu/nguon-duoc-lieu', ['duoc-lieu'])}"><i class="fa-solid fa-leaf" aria-hidden="true"></i> Nguồn Dược Liệu YHCT</a>
              <a href="/gioi-thieu/giai-thuong-bang-khen" class="dropdown-link${aboutChildAttributes('/gioi-thieu/giai-thuong-bang-khen', ['gioi-thieu-giai-thuong-bang-khen'])}"><i class="fa-solid fa-award" aria-hidden="true"></i> Giải Thưởng &amp; Bằng Khen</a>
              <a href="/gioi-thieu/truyen-hinh" class="dropdown-link${aboutChildAttributes('/gioi-thieu/truyen-hinh', ['gioi-thieu-truyen-hinh'])}"><i class="fa-solid fa-tv" aria-hidden="true"></i> Truyền Hình</a>
              <a href="/gioi-thieu/goc-bao-chi" class="dropdown-link${aboutChildAttributes('/gioi-thieu/goc-bao-chi', ['gioi-thieu-goc-bao-chi'])}"><i class="fa-regular fa-newspaper" aria-hidden="true"></i> Góc Báo Chí</a>
            </div>
          </div>
          <div class="nav-item">
            <a href="/chuyen-khoa" class="nav-link${activeAttributes('services')}">Chuyên Khoa Điều Trị <i class="fa-solid fa-chevron-down" aria-hidden="true"></i></a>
            <div class="dropdown-menu">
              <a href="/chuyen-khoa/suy-gian-tinh-mach" class="dropdown-link${specialtyChildAttributes('/chuyen-khoa/suy-gian-tinh-mach', 'chuyen-khoa-suy-gian-tinh-mach')}"><i class="fa-solid fa-heart-pulse" aria-hidden="true"></i> Suy Giãn Tĩnh Mạch</a>
              <a href="/chuyen-khoa/hiem-muon-nu" class="dropdown-link${specialtyChildAttributes('/chuyen-khoa/hiem-muon-nu', 'chuyen-khoa-hiem-muon-nu')}"><i class="fa-solid fa-baby" aria-hidden="true"></i> Hiếm Muộn Nữ Giới</a>
              <a href="/chuyen-khoa/co-xuong-khop" class="dropdown-link${specialtyChildAttributes('/chuyen-khoa/co-xuong-khop', 'chuyen-khoa-xuong-khop')}"><i class="fa-solid fa-bone" aria-hidden="true"></i> Bệnh Lý Xương Khớp</a>
              <a href="/chuyen-khoa/ho-tro-nguoi-benh-u" class="dropdown-link${specialtyChildAttributes('/chuyen-khoa/ho-tro-nguoi-benh-u', 'chuyen-khoa-ho-tro-benh-u')}"><i class="fa-solid fa-shield-virus" aria-hidden="true"></i> Hỗ Trợ Người Bệnh U</a>
            </div>
          </div>
          <div class="nav-item">
            <a href="/chia-se-nguoi-benh" class="nav-link${activeAttributes('feedback')}" id="articleFeedbackNav">Chia Sẻ Người Bệnh <i class="fa-solid fa-chevron-down" aria-hidden="true"></i></a>
            <div class="dropdown-menu">
              <a href="/chia-se-nguoi-benh/suy-gian-tinh-mach" class="dropdown-link${feedbackChildAttributes('phan-hoi-suy-gian-tinh-mach')}"><i class="fa-solid fa-heart-pulse" aria-hidden="true"></i> Suy Giãn Tĩnh Mạch</a>
              <a href="/chia-se-nguoi-benh/hiem-muon" class="dropdown-link${feedbackChildAttributes('phan-hoi-hiem-muon')}"><i class="fa-solid fa-baby" aria-hidden="true"></i> Hiếm Muộn Nữ Giới</a>
              <a href="/chia-se-nguoi-benh/co-xuong-khop" class="dropdown-link${feedbackChildAttributes('phan-hoi-xuong-khop')}"><i class="fa-solid fa-bone" aria-hidden="true"></i> Cơ Xương Khớp</a>
              <a href="/chia-se-nguoi-benh/ho-tro-nguoi-benh-u" class="dropdown-link${feedbackChildAttributes('phan-hoi-benh-u')}"><i class="fa-solid fa-shield-virus" aria-hidden="true"></i> Hỗ Trợ Người Bệnh U</a>
            </div>
          </div>
          <div class="nav-item">
            <a href="/pages/tin-tuc.html" class="nav-link${articleHubParentAttributes}" id="articleContentNav">Tin Tức <i class="fa-solid fa-chevron-down" aria-hidden="true"></i></a>
            <div class="dropdown-menu">
              <a href="/pages/tin-tuc.html?nhom=suy-gian-tinh-mach" class="dropdown-link${articleHubChildAttributes('suy-gian-tinh-mach')}" data-article-news-topic="suy-gian-tinh-mach"><i class="fa-solid fa-heart-pulse" aria-hidden="true"></i> Suy Giãn Tĩnh Mạch</a>
              <a href="/pages/tin-tuc.html?nhom=hiem-muon" class="dropdown-link${articleHubChildAttributes('hiem-muon')}" data-article-news-topic="hiem-muon"><i class="fa-solid fa-baby" aria-hidden="true"></i> Hiếm Muộn Nữ</a>
              <a href="/pages/tin-tuc.html?nhom=co-xuong-khop" class="dropdown-link${articleHubChildAttributes('co-xuong-khop')}" data-article-news-topic="co-xuong-khop"><i class="fa-solid fa-bone" aria-hidden="true"></i> Cơ Xương Khớp</a>
              <a href="/pages/tin-tuc.html?nhom=ho-tro-u" class="dropdown-link${articleHubChildAttributes('ho-tro-u')}" data-article-news-topic="ho-tro-u"><i class="fa-solid fa-shield-virus" aria-hidden="true"></i> Hỗ Trợ Người Bệnh U</a>
            </div>
          </div>
          <div class="nav-item"><a href="/pages/lien-he.html" class="nav-link${activeAttributes('contact')}">Liên Hệ</a></div>
          <div class="nav-item"><a href="/pages/tuyen-dung.html" class="nav-link${activeAttributes('recruitment')}">Tuyển Dụng</a></div>
        </nav>
        <div class="header-actions">
          <button type="button" class="search-toggle-btn" data-modal-target="searchModal" title="Tìm kiếm" aria-label="Tìm kiếm" aria-controls="searchModal" aria-haspopup="dialog"><i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i></button>
          ${bookingAction}
          <button type="button" class="mobile-menu-toggle" aria-label="Mở menu" aria-expanded="false" aria-controls="mobileNavDrawer"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>
        </div>
      </div>
    </header>`;

  const footerHtml = `
    <footer class="site-footer">
      <div class="container">
        <div class="footer-grid">
          <div class="footer-col footer-brand">
            <div class="brand-logo" style="margin-bottom: 20px;">
              <div class="logo-symbol" style="border-color: var(--gold);"><img src="/images/logo-pham-ba-tuan.png" alt="Logo Phòng Chẩn trị YHCT Phạm Bá Tuân"></div>
              <span class="logo-clinic-name" style="color: #FFFFFF;"><span class="logo-clinic-name-top" style="color: #D1E5DE;">Phòng Chẩn trị Y học cổ truyền</span><span class="logo-clinic-name-main" style="color: #FFFFFF;">Phạm Bá Tuân</span></span>
            </div>
            <p>Phòng Chẩn trị Y học Cổ truyền Phạm Bá Tuân tiếp nhận thăm khám, tư vấn và chăm sóc sức khỏe theo phạm vi chuyên môn. Thông tin trên website mang tính tham khảo và không thay thế chẩn đoán hoặc chỉ định của người hành nghề có thẩm quyền.</p>
            <div class="footer-contact-list">
              <div class="footer-contact-item"><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span><strong>Cơ sở 1:</strong> <a href="https://maps.app.goo.gl/YcEXzSeFVz9KftD2A" target="_blank" rel="noopener noreferrer" style="color: inherit; text-decoration: underline;">Xóm 3, thôn Liên Hồng, xã Tân Thuận, tỉnh Hưng Yên</a></span></div>
              <div class="footer-contact-item"><i class="fa-solid fa-location-dot" aria-hidden="true"></i><span><strong>Cơ sở 2:</strong> <a href="https://maps.app.goo.gl/VXQwNeArwLVpUHRD7" target="_blank" rel="noopener noreferrer" style="color: inherit; text-decoration: underline;">Số 7 Central Street, tiểu khu Sunrise C, Khu đô thị The Manor Central Park, phường Định Công, Hà Nội</a></span></div>
              <div class="footer-contact-item"><i class="fa-solid fa-phone-volume" aria-hidden="true"></i><span><strong>Hotline 24/7:</strong> <a href="tel:0865666261">0865.666.261</a></span></div>
              <div class="footer-contact-item"><i class="fa-solid fa-envelope" aria-hidden="true"></i><span><strong>Email:</strong> <a href="mailto:dongyphambatuan@gmail.com">dongyphambatuan@gmail.com</a></span></div>
            </div>
          </div>
          <div class="footer-col">
            <h4>4 Chuyên Khoa Điều Trị</h4>
            <div class="footer-links">
              <a href="/chuyen-khoa/suy-gian-tinh-mach"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Điều Trị Suy Giãn Tĩnh Mạch</a>
              <a href="/chuyen-khoa/hiem-muon-nu"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Hỗ Trợ Điều Trị Hiếm Muộn Nữ</a>
              <a href="/chuyen-khoa/co-xuong-khop"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Điều Trị Cơ Xương Khớp</a>
              <a href="/chuyen-khoa/ho-tro-nguoi-benh-u"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Hỗ Trợ Điều Trị Người Bệnh U</a>
              <a href="/gioi-thieu/nguon-duoc-lieu"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Quy Trình Sắc Thuốc Thang</a>
            </div>
          </div>
          <div class="footer-col">
            <h4>Thông Tin Hữu Ích</h4>
            <div class="footer-links">
              <a href="/gioi-thieu/doi-ngu-y-khoa"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Về Ông Phạm Bá Tuân</a>
              <a href="/gioi-thieu/doi-ngu-y-khoa"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Đội Ngũ Lương Y &amp; Thầy Thuốc</a>
              <a href="/#quy-trinh"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Quy Trình Khám Tứ Chẩn</a>
              <a href="/#bang-gia"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Bảng Giá Dịch Vụ Niêm Yết</a>
              <a href="/gioi-thieu/nguon-duoc-lieu"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Nguồn Dược Liệu YHCT</a>
              <a href="/pages/tin-tuc.html"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Tin Tức</a>
              <a href="/chia-se-nguoi-benh"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Chia Sẻ Người Bệnh</a>
              <a href="/pages/tuyen-dung.html"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i> Tuyển Dụng</a>
            </div>
          </div>
          <div class="footer-col">
            <h4>Cần Hỗ Trợ?</h4>
            <p style="color: #A2B9B1; font-size: 0.88rem;">Liên hệ trực tiếp để được giải đáp thông tin và xác nhận lịch thăm khám.</p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;margin:16px 0 20px;" aria-label="Kênh liên hệ hỗ trợ">
              <a href="tel:0865666261" class="btn btn-gold btn-sm"><i class="fa-solid fa-phone" aria-hidden="true"></i> Gọi 0865.666.261</a>
              <a href="https://zalo.me/2624033253142377454" target="_blank" rel="noopener noreferrer" class="btn btn-outline-gold btn-sm"><i class="fa-solid fa-comment-dots" aria-hidden="true"></i> Nhắn Zalo</a>
            </div>
            <div class="social-links">
              <a href="https://www.facebook.com/profile.php?id=61589364804475" target="_blank" rel="noopener noreferrer" class="social-btn" title="Facebook" aria-label="Facebook"><i class="fa-brands fa-facebook-f" aria-hidden="true"></i></a>
              <a href="https://zalo.me/2624033253142377454" target="_blank" rel="noopener noreferrer" class="social-btn" title="Zalo" aria-label="Zalo"><i class="fa-solid fa-comment-dots" aria-hidden="true"></i></a>
            </div>
            <div style="margin-top: 24px; padding: 14px; background: rgba(255,255,255,0.05); border-radius: 8px; border: 1px solid rgba(255,255,255,0.1);"><span style="font-size: 0.8rem; color: var(--gold-light); font-weight: 700; display: block; margin-bottom: 4px;">GIỜ LÀM VIỆC:</span><span style="font-size: 0.85rem; color: #FFFFFF;">Thứ Hai - Chủ Nhật: 08:00 - 17:00</span></div>
          </div>
        </div>
        <section class="footer-license" id="giay-phep-hoat-dong" aria-labelledby="footerLicenseTitle">
          <div class="footer-license-heading">
            <span class="footer-license-icon" aria-hidden="true"><i class="fa-solid fa-file-shield"></i></span>
            <div>
              <span class="footer-license-kicker">Pháp lý hoạt động</span>
              <h4 id="footerLicenseTitle">Giấy phép hoạt động khám bệnh, chữa bệnh</h4>
            </div>
          </div>
          <ul class="footer-license-list">
            <li>Luật Khám bệnh, chữa bệnh số 15/2023/QH15;</li>
            <li>Nghị định số 96/2023/NĐ-CP ngày 30/12/2023 của Chính phủ;</li>
            <li><strong>Giấy phép hoạt động khám bệnh, chữa bệnh số: 595/HY-GPHN</strong> do Sở Y tế tỉnh Hưng Yên cấp ngày 20/08/2025.</li>
          </ul>
        </section>
        <div class="footer-bottom">
          <div>© 2026 <strong>Phòng Chẩn Trị YHCT Phạm Bá Tuân</strong>. Bản quyền thuộc về Hệ thống Y Học Cổ Truyền Phạm Bá Tuân.</div>
          <div class="footer-bottom-links"><a href="/">Trang chủ</a><a href="/gioi-thieu">Giới thiệu</a><a href="/chuyen-khoa">Chuyên khoa</a><a href="/pages/tin-tuc.html">Tin tức</a><a href="/pages/lien-he.html">Liên hệ</a><a href="#giay-phep-hoat-dong">Giấy phép hoạt động</a><a href="/pages/dieu-khoan-su-dung.html">Điều khoản</a><a href="/pages/chinh-sach-bao-mat.html">Bảo mật</a><a href="/pages/quy-dinh-tham-kham.html">Quy định thăm khám</a><button type="button" class="footer-cookie-settings" data-consent-settings>Cài đặt cookie</button></div>
        </div>
      </div>
    </footer>`;

  const elementFromHtml = html => {
    const template = document.createElement('template');
    template.innerHTML = html.trim();
    return template.content.firstElementChild;
  };

  document.querySelectorAll('.mobile-nav-drawer, .mobile-drawer-overlay').forEach(element => element.remove());

  const currentTopBar = document.querySelector('.top-bar');
  const currentHeader = document.querySelector('.site-header');
  const currentFooter = document.querySelector('.site-footer');
  const syncedTopBar = elementFromHtml(topBarHtml);
  const syncedHeader = elementFromHtml(headerHtml);
  const syncedFooter = elementFromHtml(footerHtml);

  if (currentTopBar) currentTopBar.replaceWith(syncedTopBar);
  else document.body.prepend(syncedTopBar);

  if (currentHeader) currentHeader.replaceWith(syncedHeader);
  else syncedTopBar.insertAdjacentElement('afterend', syncedHeader);

  if (currentFooter) currentFooter.replaceWith(syncedFooter);
  else {
    const main = document.querySelector('main');
    if (main) main.insertAdjacentElement('afterend', syncedFooter);
    else document.body.appendChild(syncedFooter);
  }
}

function initConsentPreferences() {
  const consentApi = window.PBTConsent;
  if (!consentApi?.setChoice || !consentApi?.getChoice) return;

  let returnFocusTarget = null;
  let banner = document.getElementById('siteConsentBanner');

  if (!banner) {
    banner = document.createElement('section');
    banner.id = 'siteConsentBanner';
    banner.className = 'consent-banner';
    banner.hidden = true;
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-modal', 'false');
    banner.setAttribute('aria-labelledby', 'consentBannerTitle');
    banner.setAttribute('aria-describedby', 'consentBannerDescription');
    banner.innerHTML = `
      <div class="consent-banner-inner">
        <span class="consent-banner-icon" aria-hidden="true"><i class="fa-solid fa-shield-halved"></i></span>
        <div class="consent-banner-copy">
          <h2 id="consentBannerTitle">Quyền riêng tư và cookie</h2>
          <p id="consentBannerDescription">Website luôn dùng lưu trữ cần thiết cho bảo mật và chức năng cơ bản. Chỉ khi bạn đồng ý, các thẻ phân tích và quảng cáo mới được cấp quyền lưu trữ, sử dụng dữ liệu quảng cáo hoặc cá nhân hóa quảng cáo.</p>
          <a href="/pages/chinh-sach-bao-mat.html#cookie-va-do-luong">Xem Chính sách bảo mật</a>
        </div>
        <div class="consent-banner-actions">
          <button type="button" class="btn btn-outline-gold btn-sm" data-consent-choice="necessary">Chỉ cần thiết</button>
          <button type="button" class="btn btn-gold btn-sm" data-consent-choice="all">Đồng ý</button>
        </div>
      </div>`;
    document.body.appendChild(banner);
  }

  const showBanner = (shouldFocus = false) => {
    banner.hidden = false;
    banner.classList.add('is-visible');
    if (shouldFocus) banner.querySelector('[data-consent-choice="necessary"]')?.focus();
  };

  const hideBanner = () => {
    banner.classList.remove('is-visible');
    banner.hidden = true;
    if (returnFocusTarget?.isConnected) returnFocusTarget.focus();
    returnFocusTarget = null;
  };

  banner.querySelectorAll('[data-consent-choice]').forEach(button => {
    button.addEventListener('click', () => {
      const previousChoice = consentApi.getChoice();
      const nextChoice = button.dataset.consentChoice;
      if (!consentApi.setChoice(nextChoice)) return;
      hideBanner();
      if (previousChoice === 'all' && nextChoice === 'necessary') {
        window.location.reload();
      }
    });
  });

  document.addEventListener('click', event => {
    const trigger = event.target.closest?.('[data-consent-settings]');
    if (!trigger) return;
    event.preventDefault();
    returnFocusTarget = trigger;
    showBanner(true);
  });

  window.addEventListener('pbt:consent-updated', () => {
    if (!banner.hidden) hideBanner();
  });

  if (!consentApi.getChoice()) showBanner(false);
}

function isAllowedExternalEmbedSource(source) {
  try {
    const url = new URL(String(source || ''), window.location.origin);
    if (url.protocol !== 'https:') return false;
    if (url.hostname === 'www.youtube-nocookie.com') {
      return /^\/embed\/[A-Za-z0-9_-]{6,20}\/?$/.test(url.pathname);
    }
    return url.hostname === 'maps.google.com' && url.pathname === '/maps';
  } catch {
    return false;
  }
}

function activateExternalEmbedFrame(frame, loadMode) {
  if (!frame || frame.dataset.externalLoaded === 'true') return false;
  const source = String(frame.dataset.externalSrc || '').trim();
  if (!isAllowedExternalEmbedSource(source)) return false;

  frame.src = source;
  frame.hidden = false;
  frame.removeAttribute('aria-hidden');
  frame.dataset.externalLoaded = 'true';
  frame.dataset.externalLoadMode = loadMode === 'explicit' ? 'explicit' : 'consent';
  const placeholder = frame.parentElement?.querySelector('[data-external-embed-placeholder]');
  if (placeholder) placeholder.hidden = true;
  return true;
}

function initConsentGatedEmbeds() {
  if (window.PBTExternalEmbeds?.apiVersion === '1') return;

  const hasMeasurementConsent = () => (
    window.PBTConsent?.hasMeasurementConsent?.() === true
  );
  const getFrames = root => {
    const frames = [];
    if (root?.matches?.('iframe[data-external-src]')) frames.push(root);
    root?.querySelectorAll?.('iframe[data-external-src]').forEach(frame => frames.push(frame));
    return frames;
  };
  const unloadConsentFrame = frame => {
    if (frame.dataset.externalLoadMode !== 'consent') return;
    frame.removeAttribute('src');
    frame.hidden = true;
    frame.setAttribute('aria-hidden', 'true');
    delete frame.dataset.externalLoaded;
    delete frame.dataset.externalLoadMode;
    const placeholder = frame.parentElement?.querySelector('[data-external-embed-placeholder]');
    if (placeholder) placeholder.hidden = false;
  };
  const enhanceFrame = frame => {
    if (frame.dataset.externalEmbedEnhanced === 'true') return;
    const source = String(frame.dataset.externalSrc || '').trim();
    if (!isAllowedExternalEmbedSource(source)) return;

    const isVideo = source.includes('youtube-nocookie.com');
    const shell = frame.parentElement;
    if (!shell) return;
    shell.classList.add('external-embed-shell');
    frame.classList.add('external-embed-frame');
    frame.hidden = true;
    frame.setAttribute('aria-hidden', 'true');
    frame.dataset.externalEmbedEnhanced = 'true';

    const placeholder = document.createElement('div');
    placeholder.className = 'external-embed-placeholder';
    placeholder.dataset.externalEmbedPlaceholder = 'true';
    placeholder.setAttribute('role', 'group');
    placeholder.setAttribute(
      'aria-label',
      isVideo ? 'Video bên ngoài chưa được tải' : 'Bản đồ bên ngoài chưa được tải'
    );
    placeholder.innerHTML = `
      <i class="fa-solid ${isVideo ? 'fa-circle-play' : 'fa-map-location-dot'}" aria-hidden="true"></i>
      <p>${isVideo ? 'Video từ YouTube' : 'Bản đồ từ Google Maps'} chỉ được tải khi bạn đồng ý đo lường hoặc chủ động yêu cầu.</p>
      <button type="button" class="btn btn-gold btn-sm" data-load-external-embed>${isVideo ? 'Tải video' : 'Tải bản đồ'}</button>
    `;
    placeholder.querySelector('[data-load-external-embed]')?.addEventListener('click', (e) => {
      e.preventDefault();
      activateExternalEmbedFrame(frame, 'explicit');
    });
    shell.appendChild(placeholder);

    if (hasMeasurementConsent()) activateExternalEmbedFrame(frame, 'consent');
  };
  const enhance = root => getFrames(root).forEach(enhanceFrame);
  const applyConsent = () => {
    enhance(document);
    getFrames(document).forEach(frame => {
      if (hasMeasurementConsent()) activateExternalEmbedFrame(frame, 'consent');
      else unloadConsentFrame(frame);
    });
  };

  window.PBTExternalEmbeds = Object.freeze({
    apiVersion: '1',
    enhance,
    loadFrame: frame => activateExternalEmbedFrame(frame, 'explicit')
  });
  applyConsent();
  window.addEventListener('pbt:consent-updated', applyConsent);

  if (typeof MutationObserver === 'function' && document.documentElement) {
    const observer = new MutationObserver(records => {
      records.forEach(record => record.addedNodes.forEach(node => {
        if (node.nodeType === 1) enhance(node);
      }));
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }
}

function initFeedbackMenu() {
  document.querySelectorAll('.nav-menu .nav-link').forEach(link => {
    const href = link.getAttribute('href') || '';
    const cleanHref = href.split(/[?#]/)[0].replace(/\/+$/, '');
    if (cleanHref !== '/chia-se-nguoi-benh' && !cleanHref.endsWith('phan-hoi.html')) return;

    const navItem = link.closest('.nav-item');
    if (!navItem || navItem.querySelector('.dropdown-menu')) return;

    const baseHref = '/chia-se-nguoi-benh';
    const activeClass = link.classList.contains('active') ? ' active' : '';
    navItem.innerHTML = `
      <a href="${baseHref}" class="nav-link${activeClass}">
        Chia Sẻ Người Bệnh <i class="fa-solid fa-chevron-down"></i>
      </a>
      <div class="dropdown-menu">
        <a href="/chia-se-nguoi-benh/suy-gian-tinh-mach" class="dropdown-link"><i class="fa-solid fa-heart-pulse"></i> Suy Giãn Tĩnh Mạch</a>
        <a href="/chia-se-nguoi-benh/hiem-muon" class="dropdown-link"><i class="fa-solid fa-baby"></i> Hiếm Muộn Nữ Giới</a>
        <a href="/chia-se-nguoi-benh/co-xuong-khop" class="dropdown-link"><i class="fa-solid fa-bone"></i> Cơ Xương Khớp</a>
        <a href="/chia-se-nguoi-benh/ho-tro-nguoi-benh-u" class="dropdown-link"><i class="fa-solid fa-shield-virus"></i> Hỗ Trợ Người Bệnh U</a>
      </div>`;
  });
}

/**
 * Keeps the floating contact/action bar available on every page that loads
 * this shared script.
 */
function initFloatingActions() {
  let actions = document.querySelector('.floating-actions');

  if (!actions) {
    const hasBookingModal = Boolean(document.getElementById('bookingModal'));
    const bookingHref = '/#dat-lich';
    const bookingAction = hasBookingModal
      ? `<button class="float-btn float-book" data-modal-target="bookingModal" title="Đặt Lịch Khám" aria-label="Đặt Lịch Khám">
          <i class="fa-solid fa-calendar-days"></i>
        </button>`
      : `<a href="${bookingHref}" class="float-btn float-book" title="Đặt Lịch Khám" aria-label="Đến biểu mẫu đặt lịch khám">
          <i class="fa-solid fa-calendar-days"></i>
        </a>`;

    actions = document.createElement('div');
    actions.className = 'floating-actions';
    actions.innerHTML = `
      <a href="https://zalo.me/2624033253142377454" target="_blank" rel="noopener noreferrer" class="float-btn float-zalo" title="Chat Zalo Tư Vấn" aria-label="Chat Zalo Official Account của Phòng Chẩn trị">
        <span class="zalo-mark" aria-hidden="true">Zalo</span>
      </a>
      <a href="tel:0865666261" class="float-btn float-call" title="Gọi Ngay Hotline" aria-label="Gọi 0865 666 261">
        <i class="fa-solid fa-phone"></i>
      </a>
      ${bookingAction}
      <a href="#" class="float-btn float-scroll-top" title="Lên đầu trang" aria-label="Lên đầu trang">
        <i class="fa-solid fa-chevron-up"></i>
      </a>
    `;
    document.body.appendChild(actions);
  }
}

/**
 * Makes complete article and condition cards open their detail pages, while
 * preserving independent actions such as YouTube links and form buttons.
 */
function initClickableNewsCards() {
  const cardSelector = '.news-card, .service-card, .patient-story-card';
  const detailLinkSelector = 'a[href*="chi-tiet-tin-tuc.html"], a[href*="/bai-viet/"], a[href*="/chia-se-nguoi-benh/"], a.service-link[href], a[href*="dich-vu.html#"], a.patient-story-detail-link[href]';
  const interactiveSelector = 'a, button, input, select, textarea, label';

  const decorateCards = (root = document) => {
    root.querySelectorAll?.(cardSelector).forEach(card => {
      if (!card.querySelector(detailLinkSelector)) return;
      card.classList.add('content-card-clickable');
      card.setAttribute('role', 'link');
      card.setAttribute('tabindex', '0');
    });
  };

  const openCard = card => {
    const detailLink = card.querySelector(detailLinkSelector);
    if (detailLink) window.location.href = detailLink.href;
  };

  decorateCards();

  document.addEventListener('click', event => {
    const card = event.target.closest('.content-card-clickable');
    if (!card || event.target.closest(interactiveSelector)) return;
    openCard(card);
  });

  document.addEventListener('keydown', event => {
    const card = event.target.closest('.content-card-clickable');
    if (!card || event.target !== card || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    openCard(card);
  });

  // News cards are re-rendered when the visitor changes filters.
  new MutationObserver(mutations => {
    mutations.forEach(mutation => mutation.addedNodes.forEach(node => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (node.matches?.(cardSelector)) decorateCards(node.parentElement);
        else decorateCards(node);
      }
    }));
  }).observe(document.body, { childList: true, subtree: true });
}

/**
 * Keeps patient feedback lists compact: four patients per view, with
 * in-page pagination appearing automatically as soon as a fifth card exists.
 */
function initPatientStoryPagination() {
  const storiesPerPage = 4;

  document.querySelectorAll('.patient-story-compact-grid').forEach((grid, gridIndex) => {
    const stories = Array.from(grid.children);
    const totalPages = Math.ceil(stories.length / storiesPerPage);
    if (totalPages <= 1) return;

    const queryKey = gridIndex === 0 ? 'trang' : `trang-${gridIndex + 1}`;
    const requestedPage = Number.parseInt(new URLSearchParams(window.location.search).get(queryKey), 10);
    let currentPage = Math.min(Math.max(Number.isFinite(requestedPage) ? requestedPage : 1, 1), totalPages);

    const pagination = document.createElement('nav');
    pagination.className = 'patient-pagination';
    pagination.setAttribute('aria-label', 'Phân trang chia sẻ người bệnh');
    grid.insertAdjacentElement('afterend', pagination);

    const updateUrl = page => {
      if (!window.history?.replaceState) return;
      const url = new URL(window.location.href);
      if (page === 1) url.searchParams.delete(queryKey);
      else url.searchParams.set(queryKey, String(page));
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    };

    const renderPage = (page, shouldScroll = false) => {
      currentPage = Math.min(Math.max(page, 1), totalPages);
      const firstStory = (currentPage - 1) * storiesPerPage;
      const lastStory = firstStory + storiesPerPage;

      stories.forEach((story, index) => {
        story.hidden = index < firstStory || index >= lastStory;
      });

      const pageButtons = Array.from({ length: totalPages }, (_, index) => {
        const pageNumber = index + 1;
        return `<button type="button" class="patient-page-btn${pageNumber === currentPage ? ' active' : ''}" data-patient-page="${pageNumber}" aria-label="Trang ${pageNumber}"${pageNumber === currentPage ? ' aria-current="page"' : ''}>${pageNumber}</button>`;
      }).join('');

      pagination.innerHTML = `
        <button type="button" class="patient-page-btn patient-page-arrow" data-patient-page="${currentPage - 1}" aria-label="Trang trước"${currentPage === 1 ? ' disabled' : ''}><i class="fa-solid fa-chevron-left"></i></button>
        ${pageButtons}
        <button type="button" class="patient-page-btn patient-page-arrow" data-patient-page="${currentPage + 1}" aria-label="Trang sau"${currentPage === totalPages ? ' disabled' : ''}><i class="fa-solid fa-chevron-right"></i></button>`;

      updateUrl(currentPage);
      document.dispatchEvent(new Event('patient-story-page-change'));

      if (shouldScroll) {
        const sectionHeading = grid.closest('section')?.querySelector('.section-header') || grid;
        sectionHeading.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    pagination.addEventListener('click', event => {
      const button = event.target.closest('[data-patient-page]');
      if (!button || button.disabled) return;
      renderPage(Number.parseInt(button.dataset.patientPage, 10), true);
    });

    renderPage(currentPage);
  });
}

/**
 * Collapses long patient stories on phones while keeping the complete text
 * available through an explicit, keyboard-accessible expand control.
 */
function initPatientStorySummaries() {
  const mobileView = window.matchMedia('(max-width: 640px)');
  const stories = [];

  document.querySelectorAll('.patient-story-card').forEach((card, index) => {
    const storyText = card.querySelector('.patient-story-text');
    if (!storyText || card.querySelector('.patient-story-toggle')) return;

    const storyId = storyText.id || `patient-story-summary-${index + 1}`;
    storyText.id = storyId;
    storyText.classList.add('is-collapsible');

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'patient-story-toggle';
    toggle.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', storyId);
    toggle.innerHTML = '<span>Xem thêm</span><i class="fa-solid fa-chevron-down" aria-hidden="true"></i>';
    storyText.insertAdjacentElement('afterend', toggle);

    const setExpanded = expanded => {
      storyText.classList.toggle('is-expanded', expanded);
      card.classList.toggle('story-expanded', expanded);
      toggle.setAttribute('aria-expanded', String(expanded));
      const label = toggle.querySelector('span');
      if (label) label.textContent = expanded ? 'Thu gọn' : 'Xem thêm';
    };

    toggle.addEventListener('click', () => {
      setExpanded(toggle.getAttribute('aria-expanded') !== 'true');
    });

    stories.push({ card, storyText, toggle, setExpanded });
  });

  if (!stories.length) return;

  const refreshSummaries = () => {
    stories.forEach(({ storyText, toggle, setExpanded }) => {
      if (!mobileView.matches) {
        setExpanded(false);
        toggle.hidden = true;
        return;
      }

      const expanded = toggle.getAttribute('aria-expanded') === 'true';
      const isLongStory = storyText.textContent.trim().length > 180;
      const isOverflowing = storyText.scrollHeight > storyText.clientHeight + 1;
      toggle.hidden = !expanded && !isLongStory && !isOverflowing;
    });
  };

  requestAnimationFrame(refreshSummaries);
  document.fonts?.ready?.then(refreshSummaries);
  mobileView.addEventListener?.('change', refreshSummaries);
  document.addEventListener('patient-story-page-change', () => {
    requestAnimationFrame(refreshSummaries);
  });

  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(refreshSummaries, 120);
  }, { passive: true });
}

/**
 * Shows four testimonial videos per page and adds independent pagination as
 * soon as a fifth video is available.
 */
function initVideoTestimonialPagination() {
  const videosPerPage = 4;

  document.querySelectorAll('.video-testimonials-grid').forEach((grid, gridIndex) => {
    const videos = Array.from(grid.children).filter(card => card.classList.contains('video-testimonial-card'));
    const totalPages = Math.ceil(videos.length / videosPerPage);
    if (totalPages <= 1) return;

    const queryKey = gridIndex === 0 ? 'video-trang' : `video-trang-${gridIndex + 1}`;
    const requestedPage = Number.parseInt(new URLSearchParams(window.location.search).get(queryKey), 10);
    let currentPage = Math.min(Math.max(Number.isFinite(requestedPage) ? requestedPage : 1, 1), totalPages);

    const pagination = document.createElement('nav');
    pagination.className = 'patient-pagination video-pagination';
    pagination.setAttribute('aria-label', 'Phân trang video chia sẻ người bệnh');
    grid.insertAdjacentElement('afterend', pagination);

    const updateUrl = page => {
      if (!window.history?.replaceState) return;
      const url = new URL(window.location.href);
      if (page === 1) url.searchParams.delete(queryKey);
      else url.searchParams.set(queryKey, String(page));
      window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
    };

    const renderPage = (page, shouldScroll = false) => {
      currentPage = Math.min(Math.max(page, 1), totalPages);
      const firstVideo = (currentPage - 1) * videosPerPage;
      const lastVideo = firstVideo + videosPerPage;

      videos.forEach((video, index) => {
        video.hidden = index < firstVideo || index >= lastVideo;
      });

      const pageButtons = Array.from({ length: totalPages }, (_, index) => {
        const pageNumber = index + 1;
        return `<button type="button" class="patient-page-btn${pageNumber === currentPage ? ' active' : ''}" data-video-page="${pageNumber}" aria-label="Trang video ${pageNumber}"${pageNumber === currentPage ? ' aria-current="page"' : ''}>${pageNumber}</button>`;
      }).join('');

      pagination.innerHTML = `
        <button type="button" class="patient-page-btn patient-page-arrow" data-video-page="${currentPage - 1}" aria-label="Trang video trước"${currentPage === 1 ? ' disabled' : ''}><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
        ${pageButtons}
        <button type="button" class="patient-page-btn patient-page-arrow" data-video-page="${currentPage + 1}" aria-label="Trang video sau"${currentPage === totalPages ? ' disabled' : ''}><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>`;

      updateUrl(currentPage);

      if (shouldScroll) {
        const sectionHeading = grid.closest('section')?.querySelector('.section-header') || grid;
        sectionHeading.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    };

    pagination.addEventListener('click', event => {
      const button = event.target.closest('[data-video-page]');
      if (!button || button.disabled) return;
      renderPage(Number.parseInt(button.dataset.videoPage, 10), true);
    });

    renderPage(currentPage);
  });
}

/**
 * Enables touch swipe, trackpad scrolling and mouse dragging for facility
 * photos while keeping the gallery usable without JavaScript.
 */
function initFacilityCarousels() {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  document.querySelectorAll('[data-facility-carousel]').forEach(shell => {
    const track = shell.querySelector('[data-facility-gallery-track]');
    const slides = track ? Array.from(track.querySelectorAll('.facility-gallery-slide')) : [];
    if (!track || slides.length < 2 || shell.querySelector('.facility-gallery-controls')) return;

    const controls = document.createElement('div');
    controls.className = 'facility-gallery-controls';
    controls.setAttribute('role', 'group');
    controls.setAttribute('aria-label', 'Điều khiển thư viện ảnh');

    const createNavButton = (direction, label, icon) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = `facility-gallery-nav facility-gallery-${direction}`;
      button.setAttribute('aria-label', label);
      button.innerHTML = `<i class="fa-solid ${icon}" aria-hidden="true"></i>`;
      return button;
    };

    const previousButton = createNavButton('previous', 'Xem ảnh trước', 'fa-chevron-left');
    const nextButton = createNavButton('next', 'Xem ảnh tiếp theo', 'fa-chevron-right');
    const dots = document.createElement('div');
    dots.className = 'facility-gallery-dots';
    dots.setAttribute('role', 'group');
    dots.setAttribute('aria-label', 'Chọn ảnh');

    const dotButtons = slides.map((slide, index) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'facility-gallery-dot';
      dot.setAttribute('aria-label', `Xem ảnh ${index + 1} trên ${slides.length}`);
      dots.appendChild(dot);
      return dot;
    });

    const viewport = document.createElement('div');
    viewport.className = 'facility-gallery-viewport';
    track.insertAdjacentElement('beforebegin', viewport);
    viewport.appendChild(track);

    controls.append(previousButton, nextButton);
    viewport.appendChild(controls);
    shell.appendChild(dots);

    const status = document.createElement('p');
    status.className = 'facility-gallery-status';
    status.setAttribute('aria-live', 'polite');
    status.setAttribute('aria-atomic', 'true');
    shell.appendChild(status);

    let currentIndex = 0;
    let lastAnnouncedIndex = -1;
    let scrollFrame = null;
    let scrollSettledTimer = null;
    let dragState = null;

    const normalizeIndex = index => {
      const count = slides.length;
      return ((index % count) + count) % count;
    };
    const slideLeft = slide => Math.max(0, slide.offsetLeft - track.offsetLeft);

    const nearestSlideIndex = () => {
      const viewportCenter = track.scrollLeft + (track.clientWidth / 2);
      let nearestIndex = 0;
      let nearestDistance = Number.POSITIVE_INFINITY;

      slides.forEach((slide, index) => {
        const slideCenter = slideLeft(slide) + (slide.offsetWidth / 2);
        const distance = Math.abs(slideCenter - viewportCenter);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearestIndex = index;
        }
      });

      return nearestIndex;
    };

    const updateControls = (index, announce = false) => {
      currentIndex = normalizeIndex(index);
      previousButton.disabled = false;
      nextButton.disabled = false;

      dotButtons.forEach((dot, dotIndex) => {
        const active = dotIndex === currentIndex;
        dot.classList.toggle('active', active);
        if (active) dot.setAttribute('aria-current', 'true');
        else dot.removeAttribute('aria-current');
      });

      if (announce && currentIndex !== lastAnnouncedIndex) {
        status.textContent = `Đang xem ảnh ${currentIndex + 1} trên ${slides.length}`;
        lastAnnouncedIndex = currentIndex;
      }
    };

    const scrollToSlide = (index, announce = true) => {
      const targetIndex = normalizeIndex(index);
      const behavior = reducedMotion.matches ? 'auto' : 'smooth';
      const left = slideLeft(slides[targetIndex]);

      if (typeof track.scrollTo === 'function') track.scrollTo({ left, behavior });
      else track.scrollLeft = left;

      updateControls(targetIndex, announce);
    };

    previousButton.addEventListener('click', () => scrollToSlide(currentIndex - 1));
    nextButton.addEventListener('click', () => scrollToSlide(currentIndex + 1));
    dotButtons.forEach((dot, index) => {
      dot.addEventListener('click', () => scrollToSlide(index));
    });

    track.addEventListener('keydown', event => {
      if (event.target !== track) return;

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        scrollToSlide(currentIndex - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        scrollToSlide(currentIndex + 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        scrollToSlide(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        scrollToSlide(slides.length - 1);
      }
    });

    track.addEventListener('scroll', () => {
      if (!scrollFrame) {
        scrollFrame = requestAnimationFrame(() => {
          scrollFrame = null;
          updateControls(nearestSlideIndex());
        });
      }

      clearTimeout(scrollSettledTimer);
      scrollSettledTimer = setTimeout(() => {
        updateControls(nearestSlideIndex(), true);
      }, 140);
    }, { passive: true });

    track.addEventListener('pointerdown', event => {
      if (event.pointerType === 'touch' || event.button !== 0) return;
      dragState = {
        pointerId: event.pointerId,
        startX: event.clientX,
        startScrollLeft: track.scrollLeft,
        moved: false
      };
      track.classList.add('is-dragging');
      track.setPointerCapture?.(event.pointerId);
      track.focus({ preventScroll: true });
    });

    track.addEventListener('pointermove', event => {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      const distance = event.clientX - dragState.startX;
      if (Math.abs(distance) > 6) dragState.moved = true;
      if (!dragState.moved) return;
      event.preventDefault();
      track.scrollLeft = dragState.startScrollLeft - distance;
    });

    const finishDragging = (event, releaseCapture = true) => {
      if (!dragState || event.pointerId !== dragState.pointerId) return;
      const pointerId = dragState.pointerId;
      const moved = dragState.moved;
      dragState = null;
      track.classList.remove('is-dragging');

      if (releaseCapture) {
        try {
          track.releasePointerCapture?.(pointerId);
        } catch (_) {
          // Pointer capture can already be released by the browser on cancel.
        }
      }

      if (moved) scrollToSlide(nearestSlideIndex());
    };

    track.addEventListener('pointerup', finishDragging);
    track.addEventListener('pointercancel', finishDragging);
    track.addEventListener('lostpointercapture', event => finishDragging(event, false));
    track.addEventListener('dragstart', event => event.preventDefault());

    const refreshLayout = () => {
      const overflowing = track.scrollWidth > track.clientWidth + 2;
      shell.classList.toggle('is-overflowing', overflowing);
      updateControls(overflowing ? nearestSlideIndex() : 0);
    };

    if ('ResizeObserver' in window) {
      const resizeObserver = new ResizeObserver(refreshLayout);
      resizeObserver.observe(track);
    } else {
      window.addEventListener('resize', refreshLayout, { passive: true });
    }

    requestAnimationFrame(() => {
      refreshLayout();
      updateControls(0, true);
    });
  });
}

/**
 * Reveals team profiles gently as they enter the viewport. Cards remain fully
 * visible when JavaScript, IntersectionObserver or motion is unavailable.
 */
function initTeamProfileReveal() {
  const sections = document.querySelectorAll('[data-team-directory]');
  if (!sections.length) return;

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canObserve = 'IntersectionObserver' in window;

  sections.forEach(section => {
    const profiles = Array.from(section.querySelectorAll('[data-team-profile]'));
    if (!profiles.length) return;

    if (reduceMotion || !canObserve) {
      profiles.forEach(profile => profile.classList.add('is-visible'));
      return;
    }

    section.classList.add('is-reveal-ready');
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, {
      threshold: 0.12,
      rootMargin: '0px 0px -8% 0px'
    });

    profiles.forEach((profile, index) => {
      profile.style.setProperty('--team-reveal-delay', `${(index % 3) * 90}ms`);
      observer.observe(profile);
    });
  });
}

/* ==========================================================================
   1. HEADER & NAVIGATION
   ========================================================================== */
function initHeader() {
  const header = document.querySelector('.site-header');
  const desktopNav = header?.querySelector('.nav-menu');
  const headerActions = header?.querySelector('.header-actions');
  let mobileToggle = document.querySelector('.mobile-menu-toggle');

  if (headerActions && !mobileToggle) {
    headerActions.insertAdjacentHTML('beforeend', '<button type="button" class="mobile-menu-toggle" aria-label="Mở menu" aria-expanded="false" aria-controls="mobileNavDrawer"><i class="fa-solid fa-bars" aria-hidden="true"></i></button>');
    mobileToggle = headerActions.querySelector('.mobile-menu-toggle');
  }

  let mobileDrawer = document.querySelector('.mobile-nav-drawer');
  let mobileOverlay = document.querySelector('.mobile-drawer-overlay');

  if (header && mobileToggle && (!mobileDrawer || !mobileOverlay)) {
    const brand = header.querySelector('.brand-logo');
    const brandHtml = brand ? brand.outerHTML : '<strong>Phạm Bá Tuân</strong>';

    header.insertAdjacentHTML('afterend', `
      <div class="mobile-drawer-overlay"></div>
      <aside class="mobile-nav-drawer" id="mobileNavDrawer" aria-label="Menu điều hướng di động" aria-hidden="true">
        <div class="mobile-drawer-header">${brandHtml}<button type="button" class="mobile-drawer-close" aria-label="Đóng menu"><i class="fa-solid fa-xmark" aria-hidden="true"></i></button></div>
        <div class="mobile-drawer-links"></div>
      </aside>`);
    mobileDrawer = document.querySelector('.mobile-nav-drawer');
    mobileOverlay = document.querySelector('.mobile-drawer-overlay');
  }

  // Rebuild the mobile navigation from the desktop menu so every page has the
  // same hierarchy. Items with children stay collapsed until explicitly opened.
  const mobileLinks = mobileDrawer?.querySelector('.mobile-drawer-links');
  if (mobileLinks && desktopNav) {
    mobileLinks.innerHTML = Array.from(desktopNav.children).map((navItem, index) => {
      const parentLink = navItem.querySelector(':scope > .nav-link');
      if (!parentLink) return '';

      const submenuLinks = Array.from(navItem.querySelectorAll(':scope > .dropdown-menu > .dropdown-link'));
      const label = parentLink.textContent.trim();
      const isActive = parentLink.classList.contains('active');
      const parentCurrent = parentLink.getAttribute('aria-current');

      if (!submenuLinks.length) {
        return `<a href="${parentLink.getAttribute('href') || '#'}" class="mobile-drawer-link${isActive ? ' active' : ''}"${parentCurrent ? ` aria-current="${parentCurrent}"` : ''}><span>${label}</span><i class="fa-solid fa-chevron-right"></i></a>`;
      }

      const submenuId = `mobile-submenu-${index}`;
      const children = submenuLinks.map(link => {
        const childCurrent = link.getAttribute('aria-current');
        return `<a href="${link.getAttribute('href') || '#'}" class="mobile-drawer-sublink${link.classList.contains('active') ? ' active' : ''}"${childCurrent ? ` aria-current="${childCurrent}"` : ''}>${link.innerHTML}</a>`;
      }).join('');

      return `<div class="mobile-drawer-group${isActive ? ' active' : ''}">
        <div class="mobile-drawer-parent-row">
          <a href="${parentLink.getAttribute('href') || '#'}" class="mobile-drawer-parent-link${isActive ? ' active' : ''}"${parentCurrent ? ` aria-current="${parentCurrent}"` : ''}><span>${label}</span></a>
          <button class="mobile-drawer-parent" type="button" aria-label="Mở các mục con của ${label}" aria-expanded="false" aria-controls="${submenuId}"><i class="fa-solid fa-chevron-down" aria-hidden="true"></i></button>
        </div>
        <div class="mobile-drawer-submenu" id="${submenuId}" hidden>${children}</div>
      </div>`;
    }).join('');
  }

  const mobileClose = mobileDrawer?.querySelector('.mobile-drawer-close');

  // Sticky header shadow on scroll (fixed height, zero layout shift)
  window.addEventListener('scroll', () => {
    if (window.scrollY > 20) {
      header?.classList.add('scrolled');
    } else {
      header?.classList.remove('scrolled');
    }
  }, { passive: true });

  // Smooth scroll to top when clicking Trang Chủ link on the homepage
  const isHomePage = window.location.pathname.endsWith('index.html') || window.location.pathname.endsWith('/') || window.location.pathname === '';
  document.querySelectorAll('a[href="index.html"], a[href="./index.html"]').forEach(homeLink => {
    if (isHomePage) {
      homeLink.addEventListener('click', (e) => {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }
  });

  // Smooth in-page scrolling for internal hash links with header offset
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
      const targetId = this.getAttribute('href');
      if (targetId && targetId !== '#' && targetId.length > 1) {
        const targetElement = document.querySelector(targetId);
        if (targetElement) {
          e.preventDefault();
          const headerOffset = 112; // topbar (40px) + header (72px)
          const elementPosition = targetElement.getBoundingClientRect().top;
          const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

          window.scrollTo({
            top: offsetPosition,
            behavior: 'smooth'
          });
        }
      }
    });
  });

  // Mobile menu open / close
  const openDrawer = () => {
    mobileDrawer?.classList.add('open');
    mobileOverlay?.classList.add('active');
    mobileDrawer?.setAttribute('aria-hidden', 'false');
    mobileToggle?.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  };

  const closeDrawer = () => {
    mobileDrawer?.classList.remove('open');
    mobileOverlay?.classList.remove('active');
    mobileDrawer?.setAttribute('aria-hidden', 'true');
    mobileToggle?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  mobileToggle?.addEventListener('click', openDrawer);
  mobileClose?.addEventListener('click', closeDrawer);
  mobileOverlay?.addEventListener('click', closeDrawer);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDrawer();
  });

  document.querySelectorAll('.mobile-drawer-link').forEach(link => {
    link.addEventListener('click', closeDrawer);
  });

  document.querySelectorAll('.mobile-drawer-parent-link').forEach(link => {
    link.addEventListener('click', closeDrawer);
  });

  document.querySelectorAll('.mobile-drawer-sublink').forEach(link => {
    link.addEventListener('click', closeDrawer);
  });

  document.querySelectorAll('.mobile-drawer-parent').forEach(button => {
    button.addEventListener('click', () => {
      const submenu = document.getElementById(button.getAttribute('aria-controls'));
      const willOpen = button.getAttribute('aria-expanded') !== 'true';
      button.setAttribute('aria-expanded', String(willOpen));
      if (submenu) submenu.hidden = !willOpen;
    });
  });
}

/* ==========================================================================
   2. HERO CAROUSEL / SLIDER
   ========================================================================== */
function initHeroSlider() {
  const slides = document.querySelectorAll('.hero-slide');
  const prevBtn = document.querySelector('.hero-prev');
  const nextBtn = document.querySelector('.hero-next');
  const diseaseTabs = document.querySelectorAll('.disease-tab');

  if (!slides.length) return;

  let currentIndex = 0;
  let autoPlayInterval = null;

  const showSlide = (index) => {
    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === index);
    });
    diseaseTabs.forEach((tab, i) => {
      tab.classList.toggle('active', i === index);
      tab.setAttribute('aria-pressed', String(i === index));
    });
    currentIndex = index;
  };

  diseaseTabs.forEach((tab, i) => {
    tab.addEventListener('click', () => {
      showSlide(i);
      resetAutoPlay();
    });
  });

  const nextSlide = () => {
    let nextIndex = (currentIndex + 1) % slides.length;
    showSlide(nextIndex);
  };

  const prevSlide = () => {
    let prevIndex = (currentIndex - 1 + slides.length) % slides.length;
    showSlide(prevIndex);
  };

  nextBtn?.addEventListener('click', () => {
    nextSlide();
    resetAutoPlay();
  });

  prevBtn?.addEventListener('click', () => {
    prevSlide();
    resetAutoPlay();
  });

  const startAutoPlay = () => {
    autoPlayInterval = setInterval(nextSlide, 6500);
  };

  const resetAutoPlay = () => {
    if (autoPlayInterval) clearInterval(autoPlayInterval);
    startAutoPlay();
  };

  startAutoPlay();
}

/* ==========================================================================
   3. SERVICE TABS & FILTERING
   ========================================================================== */
function initServiceTabs() {
  const tabBtns = document.querySelectorAll('.service-tab-btn');
  const serviceCards = document.querySelectorAll('.service-card');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const filter = btn.getAttribute('data-filter');

      serviceCards.forEach(card => {
        const category = card.getAttribute('data-category');
        if (filter === 'all' || category === filter) {
          card.style.display = 'flex';
          card.style.animation = 'fadeInUp 0.4s ease';
        } else {
          card.style.display = 'none';
        }
      });
    });
  });
}

/* ==========================================================================
   4. PRICE LIST SEARCH & FILTER
   ========================================================================== */
function initPriceFilter() {
  const filterBtns = document.querySelectorAll('.price-filter-btn');
  const searchInput = document.getElementById('priceSearchInput');
  const priceRows = document.querySelectorAll('.pricing-table tbody tr');

  const filterPrices = () => {
    const activeBtn = document.querySelector('.price-filter-btn.active');
    const selectedCategory = activeBtn ? activeBtn.getAttribute('data-category') : 'all';
    const searchQuery = searchInput ? searchInput.value.toLowerCase().trim() : '';

    priceRows.forEach(row => {
      const rowCategory = row.getAttribute('data-category');
      const serviceName = row.querySelector('.pricing-name')?.textContent.toLowerCase() || '';
      const serviceDesc = row.querySelector('.pricing-desc')?.textContent.toLowerCase() || '';

      const matchCategory = (selectedCategory === 'all' || rowCategory === selectedCategory);
      const matchSearch = (serviceName.includes(searchQuery) || serviceDesc.includes(searchQuery));

      if (matchCategory && matchSearch) {
        row.style.display = '';
      } else {
        row.style.display = 'none';
      }
    });
  };

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      filterPrices();
    });
  });

  searchInput?.addEventListener('input', filterPrices);
}

/* ==========================================================================
   5. MODAL SYSTEM
   ========================================================================== */
function initModals() {
  const overlays = document.querySelectorAll('.modal-overlay');

  document.addEventListener('click', (e) => {
    const trigger = e.target.closest('[data-modal-target]');
    if (trigger) {
      const targetId = trigger.getAttribute('data-modal-target');
      const targetModal = document.getElementById(targetId);

      if (!targetModal) {
        if (targetId === 'bookingModal') {
          e.preventDefault();
          window.location.href = '/index.html#dat-lich';
          return;
        }
        if (targetId === 'searchModal') {
          e.preventDefault();
          window.location.href = '/pages/tin-tuc.html';
          return;
        }
        return;
      }

      e.preventDefault();
      const serviceName = trigger.getAttribute('data-service');
      const serviceSelect = targetModal.querySelector('[name="service"]');

      if (serviceSelect) {
        const contextualOption = serviceSelect.querySelector('[data-contextual-service]');
        if (contextualOption) contextualOption.remove();

        const requestedService = serviceName || 'Khám & Tư Vấn Tổng Quát YHCT';
        if (requestedService) {
          const existingOption = Array.from(serviceSelect.options)
            .find((option) => option.value === requestedService);
          if (!existingOption) {
            const option = new Option(requestedService, requestedService);
            option.dataset.contextualService = 'true';
            serviceSelect.add(option);
          }
          serviceSelect.value = requestedService;
        } else {
          serviceSelect.selectedIndex = 0;
        }
      }

      targetModal.classList.add('active');
      document.body.style.overflow = 'hidden';
      return;
    }

    const closeBtn = e.target.closest('.modal-close-btn, [data-modal-close]');
    if (closeBtn) {
      e.preventDefault();
      overlays.forEach(modal => modal.classList.remove('active'));
      document.body.style.overflow = '';
      return;
    }

    if (e.target.classList && e.target.classList.contains('modal-overlay')) {
      e.target.classList.remove('active');
      document.body.style.overflow = '';
    }
  });

  // Close with Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      overlays.forEach(modal => modal.classList.remove('active'));
      document.body.style.overflow = '';
    }
  });
}

/* ==========================================================================
   PRIVACY-SAFE MEASUREMENT
   Only sends page context and broad specialty categories to GTM. Names,
   telephone numbers, notes and other health details are never included.
   ========================================================================== */
function getSafeSpecialtyKey(value = '') {
  const normalized = String(value).normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();

  if (normalized.includes('tinh mach')) return 'suy_gian_tinh_mach';
  if (normalized.includes('hiem muon') || normalized.includes('sinh san')) return 'hiem_muon_nu';
  if (normalized.includes('xuong khop') || normalized.includes('cot song')) return 'co_xuong_khop';
  if (normalized.includes('benh u') || normalized.includes('ung thu') || normalized.includes('ho tro u')) return 'ho_tro_nguoi_benh_u';
  return 'yhct_tong_quat';
}

function getPageSpecialtyKey() {
  const path = window.location.pathname.toLowerCase();
  if (path.includes('suy-gian-tinh-mach')) return 'suy_gian_tinh_mach';
  if (path.includes('hiem-muon')) return 'hiem_muon_nu';
  if (path.includes('xuong-khop') || path.includes('co-xuong-khop')) return 'co_xuong_khop';
  if (path.includes('benh-u') || path.includes('ho-tro-nguoi-benh-u')) return 'ho_tro_nguoi_benh_u';
  return '';
}

function getSafeFormType(form) {
  const knownTypes = {
    quickBookingForm: 'quick_booking',
    modalBookingForm: 'modal_booking',
    consultationForm: 'specialty_consultation',
    contactPageForm: 'contact_booking'
  };
  return knownTypes[form?.id] || 'booking_form';
}

const FORM_PRIVACY_POLICY_VERSION = '2026-08-28';
const DEFAULT_TURNSTILE_SITE_KEY = '0x4AAAAAAEXLlfGx2T_qoq2O';
const ATTRIBUTION_FIELDS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'gclid',
  'fbclid'
];
const ATTRIBUTION_STORAGE_KEY = 'yhct_attribution_v1';
let cachedAttribution;
let turnstileApiPromise;

function sanitizeAttributionValue(value) {
  const normalized = String(value || '').trim().slice(0, 180);
  if (!normalized || !/^[A-Za-z0-9._~-]+$/.test(normalized)) return '';

  // Campaign parameters are never allowed to carry email addresses or common
  // Vietnamese mobile-number formats into the measurement layer.
  if (normalized.includes('@') || /(?:^|\D)(?:\+?84|0)(?:3|5|7|8|9)\d{8}(?:\D|$)/.test(normalized)) {
    return '';
  }

  return normalized;
}

function getPrivacySafeAttribution() {
  const canUseMeasurementStorage = window.PBTConsent?.hasMeasurementConsent?.() === true;
  if (cachedAttribution) {
    if (canUseMeasurementStorage && Object.keys(cachedAttribution).length) {
      try {
        window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(cachedAttribution));
      } catch {
        // Measurement must never block page interactions when storage is disabled.
      }
    }
    return { ...cachedAttribution };
  }

  let stored = {};
  if (canUseMeasurementStorage) {
    try {
      const parsed = JSON.parse(window.sessionStorage.getItem(ATTRIBUTION_STORAGE_KEY) || '{}');
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) stored = parsed;
    } catch {
      stored = {};
    }
  } else {
    try {
      window.sessionStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
    } catch {
      // A blocked storage API already prevents persistence.
    }
  }

  const query = new URLSearchParams(window.location.search);
  const attribution = {};
  ATTRIBUTION_FIELDS.forEach(field => {
    const currentValue = sanitizeAttributionValue(query.get(field));
    const storedValue = sanitizeAttributionValue(stored[field]);
    const value = currentValue || storedValue;
    if (value) attribution[field] = value;
  });

  cachedAttribution = attribution;
  try {
    if (canUseMeasurementStorage && Object.keys(attribution).length) {
      window.sessionStorage.setItem(ATTRIBUTION_STORAGE_KEY, JSON.stringify(attribution));
    }
  } catch {
    // Measurement must never block page interactions when storage is disabled.
  }

  return { ...attribution };
}

function createIdempotencyKey() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();

  if (window.crypto?.getRandomValues) {
    const bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0'));
    return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10).join('')}`;
  }

  return '';
}

function getTurnstileSiteKey() {
  const configuredKey = window.PBT_TURNSTILE_SITE_KEY
    || document.querySelector('meta[name="turnstile-site-key"]')?.content
    || DEFAULT_TURNSTILE_SITE_KEY;
  const normalized = String(configuredKey || '').trim();
  return /^[A-Za-z0-9_-]{10,100}$/.test(normalized) ? normalized : '';
}

function loadTurnstileApi() {
  if (window.turnstile?.render) return Promise.resolve(window.turnstile);
  if (turnstileApiPromise) return turnstileApiPromise;

  turnstileApiPromise = new Promise((resolve, reject) => {
    const resolveApi = () => {
      if (window.turnstile?.render) resolve(window.turnstile);
      else reject(new Error('TURNSTILE_API_UNAVAILABLE'));
    };
    const rejectApi = () => reject(new Error('TURNSTILE_SCRIPT_FAILED'));
    const existingScript = document.querySelector('script[data-pbt-turnstile-api]');

    if (existingScript) {
      existingScript.addEventListener('load', resolveApi, { once: true });
      existingScript.addEventListener('error', rejectApi, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.dataset.pbtTurnstileApi = 'true';
    script.addEventListener('load', resolveApi, { once: true });
    script.addEventListener('error', rejectApi, { once: true });
    document.head.appendChild(script);
  });

  return turnstileApiPromise;
}

function addTurnstileContainer(form, index) {
  const existing = form.querySelector('[data-booking-turnstile]');
  if (existing) return existing;

  const container = document.createElement('div');
  container.id = `bookingTurnstile-${form.id || index + 1}`;
  container.dataset.bookingTurnstile = 'true';
  container.style.margin = '14px 0';
  container.setAttribute('aria-label', 'Xác minh chống gửi tự động');
  container.innerHTML = '<span style="font-size:.82rem;color:var(--text-muted);">Đang tải bước xác minh an toàn…</span>';

  const submitButton = form.querySelector('button[type="submit"], input[type="submit"]');
  const anchor = submitButton?.closest('.form-group, .booking-submit-wrap') || submitButton;
  if (anchor?.parentNode) anchor.parentNode.insertBefore(container, anchor);
  else form.appendChild(container);

  return container;
}

function setTurnstileLoadError(container) {
  if (!container) return;
  container.innerHTML = '<span role="alert" style="font-size:.82rem;color:#B42318;">Chưa tải được bước xác minh. Vui lòng tải lại trang hoặc gọi 0865.666.261.</span>';
}

function renderTurnstileWidget(api, form, container, sitekey, action) {
  if (form.dataset.turnstileWidgetId) return;

  try {
    container.innerHTML = '';
    const widgetId = api.render(container, {
      sitekey,
      action,
      theme: 'auto',
      size: 'flexible',
      'response-field': false,
      callback: token => {
        const normalized = String(token || '');
        if (normalized && normalized.length <= 2048) form.dataset.turnstileToken = normalized;
        else delete form.dataset.turnstileToken;
      },
      'error-callback': () => {
        delete form.dataset.turnstileToken;
      },
      'expired-callback': () => {
        delete form.dataset.turnstileToken;
      },
      'timeout-callback': () => {
        delete form.dataset.turnstileToken;
      }
    });
    form.dataset.turnstileWidgetId = String(widgetId);
  } catch {
    setTurnstileLoadError(container);
  }
}

function renderTurnstileForBookingForms(forms) {
  const sitekey = getTurnstileSiteKey();
  if (!sitekey || !forms.length) return;

  const containers = forms.map((form, index) => ({
    form,
    container: addTurnstileContainer(form, index)
  }));

  void loadTurnstileApi().then(api => {
    containers.forEach(({ form, container }) => {
      renderTurnstileWidget(api, form, container, sitekey, 'appointment');
    });
  }).catch(() => {
    containers.forEach(({ container }) => {
      setTurnstileLoadError(container);
    });
  });
}

function addRecruitmentTurnstileContainer(form) {
  const existing = form.querySelector('[data-recruitment-turnstile]');
  if (existing) return existing;

  const container = document.createElement('div');
  container.id = 'recruitmentTurnstile';
  container.dataset.recruitmentTurnstile = 'true';
  container.style.margin = '14px 0';
  container.setAttribute('aria-label', 'Xác minh chống gửi tự động');
  container.innerHTML = '<span style="font-size:.82rem;color:var(--text-muted);">Đang tải bước xác minh an toàn…</span>';

  const submitButton = form.querySelector('button[type="submit"], input[type="submit"]');
  if (submitButton?.parentNode) submitButton.parentNode.insertBefore(container, submitButton);
  else form.appendChild(container);

  return container;
}

function renderTurnstileForRecruitmentForm(form) {
  const sitekey = getTurnstileSiteKey();
  if (!sitekey || !form) return;
  const container = addRecruitmentTurnstileContainer(form);
  void loadTurnstileApi().then(api => {
    renderTurnstileWidget(api, form, container, sitekey, 'recruitment');
  }).catch(() => {
    setTurnstileLoadError(container);
  });
}

function getTurnstileToken(form) {
  const callbackToken = String(form.dataset.turnstileToken || '');
  if (callbackToken && callbackToken.length <= 2048) return callbackToken;

  const widgetId = form.dataset.turnstileWidgetId;
  if (!widgetId || !window.turnstile?.getResponse) return '';

  try {
    const responseToken = String(window.turnstile.getResponse(widgetId) || '');
    return responseToken.length <= 2048 ? responseToken : '';
  } catch {
    return '';
  }
}

function resetTurnstileForForm(form) {
  delete form.dataset.turnstileToken;
  const widgetId = form.dataset.turnstileWidgetId;
  if (!widgetId || !window.turnstile?.reset) return;

  try {
    window.turnstile.reset(widgetId);
  } catch {
    // A form retry must remain possible even if the third-party widget was removed.
  }
}

function pushPrivacySafeEvent(eventName, parameters = {}) {
  if (!eventName || window.PBTConsent?.hasMeasurementConsent?.() !== true) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event: eventName,
    ...getPrivacySafeAttribution(),
    ...parameters
  });
}

function getFormSpecialtyKey(form) {
  const pageSpecialty = getPageSpecialtyKey();
  if (pageSpecialty) return pageSpecialty;
  return getSafeSpecialtyKey(form?.elements?.service?.value || '');
}

function initPrivacySafeTracking() {
  const pageSpecialty = getPageSpecialtyKey();
  window.addEventListener('pbt:consent-updated', event => {
    if (event.detail?.choice === 'all') {
      getPrivacySafeAttribution();
      return;
    }

    cachedAttribution = undefined;
    try {
      window.sessionStorage.removeItem(ATTRIBUTION_STORAGE_KEY);
    } catch {
      // A blocked storage API already prevents persistence.
    }
    clearArticleViewStorage();
  });

  if (window.PBTConsent?.hasMeasurementConsent?.() !== true) {
    clearArticleViewStorage();
  }

  if (pageSpecialty && window.location.pathname.includes('/chuyen-khoa')) {
    pushPrivacySafeEvent('view_specialty', { specialty: pageSpecialty });
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link) return;
    const href = link.getAttribute('href') || '';
    const location = link.closest('.site-header')
      ? 'header'
      : link.closest('.site-footer')
        ? 'footer'
        : link.closest('.floating-actions')
          ? 'floating_actions'
          : 'content';

    if (/^tel:/i.test(href)) {
      pushPrivacySafeEvent('click_phone', { link_location: location, specialty: pageSpecialty || 'yhct_tong_quat' });
    } else if (/zalo\.me|zaloapp\.com/i.test(href)) {
      pushPrivacySafeEvent('click_zalo', { link_location: location, specialty: pageSpecialty || 'yhct_tong_quat' });
    }
  });

  const startedForms = new WeakSet();
  document.addEventListener('focusin', event => {
    const form = event.target.closest('#quickBookingForm, #modalBookingForm, #consultationForm, #contactPageForm');
    if (!form || startedForms.has(form)) return;
    startedForms.add(form);
    pushPrivacySafeEvent('start_form', {
      form_type: getSafeFormType(form),
      specialty: getFormSpecialtyKey(form)
    });
  });
}

/* ==========================================================================
   6. APPOINTMENT BOOKING FORMS
   ========================================================================== */
function initBookingForms() {
  const quickBookingForm = document.getElementById('quickBookingForm');
  const modalBookingForm = document.getElementById('modalBookingForm');
  const consultationForm = document.getElementById('consultationForm');
  const contactPageForm = document.getElementById('contactPageForm');
  const bookingForms = [
    quickBookingForm,
    modalBookingForm,
    consultationForm,
    contactPageForm
  ].filter(Boolean);
  if (!bookingForms.length) return;

  const addSpamTrap = (form) => {
    if (form.elements.website) return;

    const honeypot = document.createElement('input');
    honeypot.type = 'text';
    honeypot.name = 'website';
    honeypot.tabIndex = -1;
    honeypot.autocomplete = 'off';
    honeypot.setAttribute('aria-hidden', 'true');
    honeypot.style.position = 'absolute';
    honeypot.style.left = '-10000px';
    honeypot.style.width = '1px';
    honeypot.style.height = '1px';
    form.appendChild(honeypot);
  };

  const addPrivacyConsent = (form, index) => {
    if (form.elements.privacyConsent) return;

    const consentId = `privacyConsent-${form.id || 'booking'}-${index + 1}`;
    const consent = document.createElement('div');
    consent.className = 'privacy-consent';
    consent.innerHTML = `
      <label for="${consentId}">
        <input type="checkbox" id="${consentId}" name="privacyConsent" value="accepted" required>
        <span>Tôi đồng ý để Phòng Chẩn trị sử dụng thông tin đã cung cấp nhằm liên hệ tư vấn và sắp xếp lịch khám theo <a href="/pages/chinh-sach-bao-mat.html" target="_blank" rel="noopener">Chính sách bảo mật</a>.</span>
      </label>
    `;

    const submitButton = form.querySelector('button[type="submit"], input[type="submit"]');
    const anchor = submitButton?.closest('.form-group, .booking-submit-wrap') || submitButton;
    if (anchor?.parentNode) anchor.parentNode.insertBefore(consent, anchor);
    else form.appendChild(consent);
  };

  const handleBooking = async (form, e) => {
    e.preventDefault();

    if (form.dataset.submitting === 'true') return;

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    const fullname = String(data.fullname || '').trim();
    const phone = String(data.phone || '').trim();
    const privacyConsent = data.privacyConsent === 'accepted';
    const honeypotValue = String(data.website || '').trim();

    if (honeypotValue) {
      form.reset();
      return;
    }

    if (!fullname || !phone) {
      showToast('Vui lòng điền đầy đủ Họ tên và Số điện thoại!', 'error');
      return;
    }

    if (!privacyConsent) {
      showToast('Vui lòng xác nhận đồng ý với Chính sách bảo mật trước khi gửi.', 'error');
      form.elements.privacyConsent?.focus();
      return;
    }

    const normalizedPhone = phone.replace(/[\s().-]/g, '');
    const phoneRegex = /^(?:\+?84|0)(?:3|5|7|8|9)\d{8}$/;
    if (!phoneRegex.test(normalizedPhone)) {
      showToast('Số điện thoại không hợp lệ. Vui lòng kiểm tra lại!', 'error');
      return;
    }

    const turnstileToken = getTurnstileToken(form);
    if (getTurnstileSiteKey() && !turnstileToken) {
      showToast('Vui lòng hoàn tất bước xác minh chống gửi tự động rồi thử lại.', 'error');
      return;
    }

    const idempotencyKey = form.dataset.idempotencyKey || createIdempotencyKey();
    form.dataset.idempotencyKey = idempotencyKey;

    const payload = {
      fullname,
      phone,
      service: String(data.service || 'Khám & Tư Vấn YHCT').trim(),
      date: String(data.date || '').trim(),
      time: String(data.time || '').trim(),
      note: String(data.note || data.symptoms || '').trim(),
      privacyConsent,
      privacyConsentAt: new Date().toISOString(),
      privacyPolicyVersion: FORM_PRIVACY_POLICY_VERSION,
      idempotencyKey,
      attribution: getPrivacySafeAttribution(),
      turnstileToken,
      website: honeypotValue
    };

    const submitButton = form.querySelector('button[type="submit"], input[type="submit"]');
    const originalButtonContent = submitButton
      ? (submitButton.tagName === 'INPUT' ? submitButton.value : submitButton.innerHTML)
      : '';
    const controller = new AbortController();
    const requestTimeout = window.setTimeout(() => controller.abort(), 30000);

    form.dataset.submitting = 'true';
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.setAttribute('aria-busy', 'true');
      if (submitButton.tagName === 'INPUT') {
        submitButton.value = 'Đang gửi lịch hẹn...';
      } else {
        submitButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang gửi lịch hẹn...';
      }
    }

    let serverErrorMessage = '';
    try {
      const requestHeaders = {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      };
      if (idempotencyKey) requestHeaders['Idempotency-Key'] = idempotencyKey;

      const response = await fetch('/api/appointments', {
        method: 'POST',
        credentials: 'same-origin',
        headers: requestHeaders,
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));

      if (result.pending) {
        const pendingReference = result.appointmentId
          ? ` mã ${String(result.appointmentId).slice(0, 80)}`
          : '';
        showToast(
          `Yêu cầu${pendingReference} đã được ghi nhận và đang chờ xử lý. Vui lòng không gửi lại; nếu cần hỗ trợ, hãy gọi 0865.666.261.`,
          'warning',
          9000
        );
        form.reset();
        delete form.dataset.idempotencyKey;

        const modal = form.closest('.modal-overlay');
        if (modal) {
          modal.classList.remove('active');
          document.body.style.overflow = '';
        }
        return;
      }

      if (!response.ok || !result.ok) {
        serverErrorMessage = typeof result.message === 'string'
          ? result.message.trim().slice(0, 300)
          : '';
        throw new Error('APPOINTMENT_DELIVERY_FAILED');
      }

      if (result.suppressed) {
        form.reset();
        delete form.dataset.idempotencyKey;
        return;
      }

      if (!result.appointmentId) throw new Error('APPOINTMENT_DELIVERY_FAILED');

      showToast(
        `Đã tiếp nhận yêu cầu! Mã tiếp nhận của Quý khách là ${result.appointmentId}. Phòng Chẩn trị sẽ liên hệ để xác nhận lịch.`,
        'success',
        7000
      );

      if (!result.duplicate) {
        pushPrivacySafeEvent('generate_lead', {
          appointment_id: String(result.appointmentId).slice(0, 80),
          form_type: getSafeFormType(form),
          specialty: getFormSpecialtyKey(form)
        });
      }

      form.reset();
      delete form.dataset.idempotencyKey;

      const modal = form.closest('.modal-overlay');
      if (modal) {
        modal.classList.remove('active');
        document.body.style.overflow = '';
      }
    } catch {
      showToast(
        serverErrorMessage || 'Chưa gửi được lịch hẹn. Vui lòng thử lại hoặc gọi hotline 0865.666.261.',
        'error',
        7000
      );
    } finally {
      window.clearTimeout(requestTimeout);
      delete form.dataset.submitting;
      resetTurnstileForForm(form);

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.removeAttribute('aria-busy');
        if (submitButton.tagName === 'INPUT') {
          submitButton.value = originalButtonContent;
        } else {
          submitButton.innerHTML = originalButtonContent;
        }
      }
    }
  };

  bookingForms.forEach((form, index) => {
    addSpamTrap(form);
    addPrivacyConsent(form, index);
    ['note', 'symptoms'].forEach(fieldName => {
      const field = form.elements.namedItem(fieldName);
      if (field && 'maxLength' in field) field.maxLength = 1800;
    });
    form.addEventListener('input', () => {
      if (form.dataset.submitting !== 'true') delete form.dataset.idempotencyKey;
    });
    form.addEventListener('submit', (event) => void handleBooking(form, event));
  });
  renderTurnstileForBookingForms(bookingForms);
}

/* ==========================================================================
   7. RECRUITMENT FORM
   ========================================================================== */
function initRecruitmentForm() {
  const form = document.getElementById('recruitmentForm');
  if (!form) return;

  if (!form.elements.website) {
    const honeypot = document.createElement('input');
    honeypot.type = 'text';
    honeypot.name = 'website';
    honeypot.tabIndex = -1;
    honeypot.autocomplete = 'off';
    honeypot.setAttribute('aria-hidden', 'true');
    honeypot.style.position = 'absolute';
    honeypot.style.left = '-10000px';
    honeypot.style.width = '1px';
    honeypot.style.height = '1px';
    form.appendChild(honeypot);
  }

  if (!form.elements.privacyConsent) {
    const consent = document.createElement('div');
    consent.className = 'privacy-consent';
    consent.innerHTML = `
      <label for="recruitmentPrivacyConsent">
        <input type="checkbox" id="recruitmentPrivacyConsent" name="privacyConsent" value="accepted" required>
        <span>Tôi đồng ý để Phòng Chẩn trị sử dụng thông tin hồ sơ nhằm liên hệ về tuyển dụng theo <a href="/pages/chinh-sach-bao-mat.html" target="_blank" rel="noopener">Chính sách bảo mật</a>.</span>
      </label>
    `;
    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) form.insertBefore(consent, submitButton);
    else form.appendChild(consent);
  }

  renderTurnstileForRecruitmentForm(form);
  form.addEventListener('input', () => {
    if (form.dataset.submitting !== 'true') {
      delete form.dataset.idempotencyKey;
      delete form.dataset.privacyConsentAt;
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.dataset.submitting === 'true') return;

    const formData = new FormData(form);
    const data = Object.fromEntries(formData.entries());
    const fullname = String(data.fullname || '').trim();
    const phone = String(data.phone || '').trim();
    const position = String(data.position || '').trim();
    const privacyConsent = data.privacyConsent === 'accepted';

    if (!fullname || !phone || !position) {
      showToast('Vui lòng điền đầy đủ họ tên, số điện thoại và vị trí ứng tuyển.', 'error');
      return;
    }

    if (!privacyConsent) {
      showToast('Vui lòng xác nhận đồng ý với Chính sách bảo mật trước khi gửi.', 'error');
      form.elements.privacyConsent?.focus();
      return;
    }

    const normalizedPhone = phone.replace(/[\s().-]/g, '');
    if (!/^(?:\+?84|0)(?:3|5|7|8|9)\d{8}$/.test(normalizedPhone)) {
      showToast('Số điện thoại không hợp lệ. Vui lòng kiểm tra lại!', 'error');
      form.elements.phone?.focus();
      return;
    }

    const turnstileToken = getTurnstileToken(form);
    if (getTurnstileSiteKey() && !turnstileToken) {
      showToast('Vui lòng hoàn tất bước xác minh chống gửi tự động rồi thử lại.', 'error');
      return;
    }

    const idempotencyKey = form.dataset.idempotencyKey || createIdempotencyKey();
    if (!idempotencyKey) {
      showToast('Trình duyệt chưa hỗ trợ tạo mã gửi an toàn. Vui lòng tải lại bằng trình duyệt mới hoặc gọi 0865.666.261.', 'error');
      return;
    }
    form.dataset.idempotencyKey = idempotencyKey;
    const privacyConsentAt = form.dataset.privacyConsentAt || new Date().toISOString();
    form.dataset.privacyConsentAt = privacyConsentAt;

    const payload = {
      fullname,
      phone,
      email: String(data.email || '').trim(),
      position,
      experience: String(data.experience || '').trim(),
      privacyConsent,
      privacyConsentAt,
      privacyPolicyVersion: FORM_PRIVACY_POLICY_VERSION,
      turnstileToken,
      website: String(data.website || '')
    };
    payload.idempotencyKey = idempotencyKey;

    const submitButton = form.querySelector('button[type="submit"]');
    const originalButtonContent = submitButton?.innerHTML || '';
    const controller = new AbortController();
    const requestTimeout = window.setTimeout(() => controller.abort(), 30000);

    form.dataset.submitting = 'true';
    if (submitButton) {
      submitButton.disabled = true;
      submitButton.setAttribute('aria-busy', 'true');
      submitButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang gửi thông tin...';
    }

    let serverErrorMessage = '';
    try {
      const requestHeaders = {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      };
      requestHeaders['Idempotency-Key'] = idempotencyKey;

      const response = await fetch('/api/recruitment', {
        method: 'POST',
        credentials: 'same-origin',
        headers: requestHeaders,
        body: JSON.stringify(payload),
        signal: controller.signal
      });
      const result = await response.json().catch(() => ({}));

      if (result.pending && result.applicationId) {
        showToast(
          `Hồ sơ mã ${String(result.applicationId).slice(0, 80)} đã được ghi nhận và đang chờ xử lý. Vui lòng không gửi lại; Phòng Chẩn trị sẽ chủ động liên hệ.`,
          'warning',
          9000
        );
        form.reset();
        delete form.dataset.idempotencyKey;
        delete form.dataset.privacyConsentAt;
        return;
      }

      if (!response.ok || !result.ok) {
        serverErrorMessage = typeof result.message === 'string'
          ? result.message.trim().slice(0, 300)
          : '';
        throw new Error('RECRUITMENT_DELIVERY_FAILED');
      }

      if (result.suppressed) {
        form.reset();
        delete form.dataset.idempotencyKey;
        delete form.dataset.privacyConsentAt;
        return;
      }

      if (!result.applicationId) throw new Error('RECRUITMENT_DELIVERY_FAILED');

      showToast(
        `Gửi thông tin ứng tuyển thành công! Mã hồ sơ: ${String(result.applicationId).slice(0, 80)}. Phòng Chẩn trị sẽ sớm liên hệ với bạn.`,
        'success',
        7000
      );
      form.reset();
      delete form.dataset.idempotencyKey;
      delete form.dataset.privacyConsentAt;
    } catch {
      showToast(
        serverErrorMessage || 'Chưa gửi được thông tin ứng tuyển. Vui lòng thử lại hoặc gọi hotline 0865.666.261.',
        'error',
        7000
      );
    } finally {
      window.clearTimeout(requestTimeout);
      delete form.dataset.submitting;
      resetTurnstileForForm(form);

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.removeAttribute('aria-busy');
        submitButton.innerHTML = originalButtonContent;
      }
    }
  });
}

/* ==========================================================================
   8. SMART SEARCH MODAL
   ========================================================================== */
function initSearch() {
  const searchInput = document.getElementById('globalSearchInput');
  const searchResults = document.getElementById('globalSearchResults');

  const defaultItems = [
    { title: 'Điều Trị Suy Giãn Tĩnh Mạch Chi Dưới', type: 'Chuyên khoa', link: '/chuyen-khoa/suy-gian-tinh-mach' },
    { title: 'Điều Trị Hiếm Muộn Nữ Bằng Y Học Cổ Truyền', type: 'Chuyên khoa', link: '/chuyen-khoa/hiem-muon-nu' },
    { title: 'Bệnh Lý Xương Khớp, Thoát Vị Đĩa Đệm & Thoái Hóa Khớp', type: 'Chuyên khoa', link: '/chuyen-khoa/co-xuong-khop' },
    { title: 'Hỗ Trợ Người Bệnh U & Nâng Cao Thể Trạng', type: 'Chuyên khoa', link: '/chuyen-khoa/ho-tro-nguoi-benh-u' },
    { title: 'Ông Phạm Bá Tuân - Người Khai Sinh Phòng Chẩn Trị YHCT', type: 'Đội ngũ', link: '/gioi-thieu/doi-ngu-y-khoa' },
    { title: 'Quy Trình Sắc Thuốc Thang Và Đóng Túi', type: 'Dược liệu', link: '/gioi-thieu/nguon-duoc-lieu' },
    { title: 'Bảng Giá Dịch Vụ Khám & Trị Liệu Niêm Yết', type: 'Bảng giá', link: '/#bang-gia' }
  ];

  searchInput?.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    if (!query) {
      if (searchResults) searchResults.innerHTML = '<p class="text-center" style="color: #888; padding: 20px;">Nhập từ khóa để tìm kiếm chuyên khoa, bài thuốc, bác sĩ...</p>';
      return;
    }

    const matches = defaultItems.filter(item => item.title.toLowerCase().includes(query) || item.type.toLowerCase().includes(query));

    if (searchResults) {
      if (matches.length > 0) {
        searchResults.innerHTML = matches.map(m => `
          <a href="${m.link}" class="search-result-item" style="display: flex; align-items: center; justify-content: space-between; padding: 12px 14px; border-bottom: 1px solid #EEE; color: #1E293B;">
            <div>
              <strong style="color: #0D4E3A; font-size: 0.92rem;">${m.title}</strong>
              <span style="display: block; font-size: 0.76rem; color: #64748B;">Phân loại: ${m.type}</span>
            </div>
            <i class="fa-solid fa-chevron-right" style="color: #C69A39; font-size: 0.8rem;"></i>
          </a>
        `).join('');

        searchResults.querySelectorAll('.search-result-item').forEach(item => {
          item.addEventListener('click', () => {
            document.getElementById('searchModal')?.classList.remove('active');
            document.body.style.overflow = '';
          });
        });
      } else {
        searchResults.innerHTML = '<p class="text-center" style="color: #888; padding: 20px;">Không tìm thấy kết quả phù hợp. Quý khách vui lòng thử từ khóa khác!</p>';
      }
    }
  });
}

/* ==========================================================================
   9. SCROLL TO TOP
   ========================================================================== */
function initScrollTop() {
  const scrollTopBtn = document.querySelector('.float-scroll-top');

  window.addEventListener('scroll', () => {
    if (window.scrollY > 350) {
      scrollTopBtn?.classList.add('visible');
    } else {
      scrollTopBtn?.classList.remove('visible');
    }
  });

  scrollTopBtn?.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

/* ==========================================================================
   10. FAQ ACCORDION
   ========================================================================== */
function initFaqAccordion() {
  const faqItems = document.querySelectorAll('.faq-item');

  faqItems.forEach(item => {
    const question = item.querySelector('.faq-question');
    question?.addEventListener('click', () => {
      const isOpen = item.classList.contains('active');
      faqItems.forEach(i => i.classList.remove('active'));
      if (!isOpen) item.classList.add('active');
    });
  });
}

/* ==========================================================================
   11. NEWS & ARTICLE RENDERING SYSTEM
   ========================================================================== */
function toArticleSlug(title) {
  return String(title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/&/g, ' va ')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const DEFAULT_NEWS_ARTICLES = [
  {
    id: 'sung-phu-mat-ca-chan-ve-chieu',
    slug: 'sung-phu-mat-ca-chan-ve-chieu',
    title: 'Sưng phù mắt cá chân về chiều: Nguyên nhân và khi nào cần đi khám?',
    category: 'Suy Giãn Tĩnh Mạch',
    categorySlug: 'suy-gian-tinh-mach',
    contentType: 'news',
    image: 'images/articles/sung-phu-mat-ca-chan-ve-chieu/anh-bia.png',
    summary: 'Sưng phù mắt cá chân về chiều có thể liên quan đến đứng lâu, tuần hoàn tĩnh mạch hoặc nhiều nguyên nhân khác. Tìm hiểu dấu hiệu và hướng chăm sóc theo Y học cổ truyền.',
    contentHtml: `
      <p class="article-lead"><strong>Sưng phù mắt cá chân về chiều</strong> là tình trạng khá thường gặp, đặc biệt ở những người phải đứng lâu, ngồi nhiều hoặc ít vận động. Mắt cá chân có thể sưng nhẹ sau một ngày làm việc, cảm giác chân nặng, căng tức hoặc để lại dấu lõm khi ấn vào vùng da bị phù.</p>
      <p>Trong một số trường hợp, tình trạng này có thể liên quan đến <strong>suy giãn tĩnh mạch chi dưới</strong>. Theo Y học cổ truyền, các biểu hiện ở chân có thể được xem xét trong mối liên hệ với khí huyết, kinh lạc và chức năng tạng phủ. Tuy nhiên, phù mắt cá chân cũng có thể xuất hiện do nhiều nguyên nhân khác, vì vậy cần đánh giá cụ thể trước khi lựa chọn phương pháp chăm sóc.</p>

      <h2>Sưng phù mắt cá chân về chiều là gì?</h2>
      <p>Sưng phù mắt cá chân là tình trạng dịch tích tụ tại các mô ở vùng bàn chân, cổ chân hoặc cẳng chân khiến khu vực này có biểu hiện sưng to hơn bình thường.</p>
      <p>Tình trạng thường dễ nhận thấy vào <strong>cuối ngày</strong>, nhất là sau khi:</p>
      <ul>
        <li>Đứng lâu.</li>
        <li>Ngồi lâu một tư thế.</li>
        <li>Đi lại nhiều.</li>
        <li>Ít vận động trong thời gian dài.</li>
      </ul>
      <p>Một số người có thể thấy hai bên mắt cá chân sưng nhẹ, da căng hơn hoặc cảm giác chân nặng và mỏi. Khi dùng ngón tay ấn vào vùng phù, đôi khi có thể xuất hiện dấu lõm trong thời gian ngắn.</p>
      <p>Nếu tình trạng sưng phù xuất hiện thường xuyên hoặc ngày càng tăng, không nên chỉ xem đó là biểu hiện do mệt mỏi mà cần tìm hiểu nguyên nhân.</p>

      <h2>Vì sao mắt cá chân thường sưng nhiều hơn vào buổi chiều?</h2>
      <p>Khi cơ thể ở tư thế đứng hoặc ngồi trong thời gian dài, máu từ chân trở về tim phải chống lại trọng lực.</p>
      <p>Ở người khỏe mạnh, hệ thống tĩnh mạch và các van tĩnh mạch phối hợp với sự co bóp của cơ chân để hỗ trợ đưa máu trở về tim. Khi khả năng hồi lưu tĩnh mạch bị ảnh hưởng, máu có thể ứ đọng ở chi dưới và góp phần gây cảm giác nặng chân, mỏi chân hoặc phù quanh mắt cá.</p>
      <p>Đây cũng là lý do một số người nhận thấy:</p>
      <p>Buổi sáng chân bình thường → càng về chiều mắt cá càng sưng → nghỉ ngơi hoặc kê cao chân thì giảm.</p>

      <h2>Sưng phù mắt cá chân về chiều có thể liên quan đến suy giãn tĩnh mạch</h2>
      <p>Suy giãn tĩnh mạch chi dưới là một trong những vấn đề có thể liên quan đến tình trạng chân nặng, mỏi, đau hoặc phù, đặc biệt khi triệu chứng xuất hiện rõ hơn sau một ngày đứng hoặc ngồi lâu.</p>
      <h3>Những dấu hiệu thường gặp</h3>
      <p>Ngoài sưng quanh mắt cá chân, người bệnh có thể nhận thấy:</p>
      <ul>
        <li>Chân nặng, mỏi vào cuối ngày.</li>
        <li>Cảm giác căng tức hoặc khó chịu ở chân.</li>
        <li>Đau hoặc mỏi khi đứng lâu.</li>
        <li>Tê, nóng hoặc cảm giác bồn chồn ở chân.</li>
        <li>Các tĩnh mạch nông nổi rõ hoặc ngoằn ngoèo.</li>
        <li>Phù chân tăng lên về chiều và giảm khi nghỉ ngơi.</li>
      </ul>
      <p>Không phải cứ sưng mắt cá chân là suy giãn tĩnh mạch. Vì vậy, việc đánh giá các triệu chứng đi kèm rất quan trọng.</p>

      <h2>Sưng phù mắt cá chân theo Y học cổ truyền</h2>
      <p>Trong Y học cổ truyền, một biểu hiện bệnh không chỉ được xem xét riêng lẻ mà thường được đánh giá dựa trên toàn trạng, triệu chứng đi kèm và thể bệnh của từng người.</p>
      <p>Các biểu hiện như chân nặng, phù, mỏi, đau hoặc cảm giác khó chịu ở chi dưới có thể được thầy thuốc xem xét trong mối liên hệ với khí huyết, kinh lạc và chức năng tạng phủ.</p>
      <h3>Khí huyết và sự lưu thông</h3>
      <p>Theo quan niệm Y học cổ truyền, khí huyết cần được vận hành thuận lợi để nuôi dưỡng và duy trì hoạt động bình thường của cơ thể.</p>
      <p>Khi sự vận hành bị ảnh hưởng, người bệnh có thể xuất hiện các biểu hiện như đau, mỏi, nặng chân hoặc cảm giác khó chịu ở chi dưới.</p>
      <h3>Tình trạng thủy dịch và chức năng tạng phủ</h3>
      <p>Trong Y học cổ truyền, tình trạng phù còn được xem xét liên quan đến sự vận hóa và phân bố thủy dịch trong cơ thể.</p>
      <p>Tuy nhiên, không thể chỉ dựa vào biểu hiện sưng mắt cá chân để xác định một thể bệnh Y học cổ truyền cụ thể. Thầy thuốc cần dựa vào nhiều yếu tố khác nhau để biện chứng và lựa chọn hướng chăm sóc phù hợp.</p>

      <h2>Y học cổ truyền có thể hỗ trợ như thế nào?</h2>
      <p>Tùy vào tình trạng và thể bệnh, Y học cổ truyền có thể áp dụng các phương pháp chăm sóc khác nhau.</p>
      <h3>Điều trị bằng thuốc Y học cổ truyền</h3>
      <p>Thầy thuốc có thể căn cứ vào thể trạng, triệu chứng, tình trạng khí huyết và các biểu hiện liên quan để lựa chọn phép điều trị phù hợp.</p>
      <p>Không nên tự ý mua thuốc Đông y hoặc sử dụng bài thuốc truyền miệng chỉ vì có triệu chứng phù chân.</p>
      <h3>Châm cứu và các phương pháp không dùng thuốc</h3>
      <p>Một số phương pháp Y học cổ truyền như châm cứu hoặc các kỹ thuật chăm sóc không dùng thuốc có thể được cân nhắc tùy trường hợp.</p>
      <p>Mục tiêu là hỗ trợ điều hòa cơ thể và cải thiện các triệu chứng phù hợp với tình trạng của từng người.</p>
      <p>Việc lựa chọn phương pháp cần được thực hiện sau khi thăm khám, thay vì áp dụng một cách giống nhau cho tất cả trường hợp.</p>

      <h2>Khi nào sưng mắt cá chân cần đi khám?</h2>
      <p>Không phải mọi trường hợp phù mắt cá chân đều nguy hiểm. Tuy nhiên, bạn nên đi khám nếu tình trạng:</p>
      <ul>
        <li>Sưng xuất hiện thường xuyên hoặc kéo dài.</li>
        <li>Sưng ngày càng tăng.</li>
        <li>Phù kèm đau, nặng hoặc mỏi chân kéo dài.</li>
        <li>Có tĩnh mạch nổi rõ, ngoằn ngoèo.</li>
        <li>Phù ảnh hưởng đến việc đi lại hoặc sinh hoạt.</li>
        <li>Chỉ một bên chân bị sưng mà không rõ nguyên nhân.</li>
      </ul>
      <h3>Cần đi khám ngay khi nào?</h3>
      <div class="article-warning">Nếu chân đột ngột sưng đau, đặc biệt là sưng một bên, hoặc kèm theo khó thở, đau ngực, choáng váng hay các triệu chứng bất thường khác, cần được đánh giá y tế kịp thời. Đây là những tình huống không nên tự điều trị tại nhà hoặc chỉ dựa vào các phương pháp Y học cổ truyền.</div>

      <h2>Làm gì để hạn chế sưng phù mắt cá chân về chiều?</h2>
      <p>Bên cạnh việc thăm khám khi cần thiết, bạn có thể chủ động chăm sóc đôi chân bằng một số thói quen đơn giản:</p>
      <h3>Hạn chế đứng hoặc ngồi quá lâu</h3>
      <p>Nếu công việc phải đứng nhiều, nên tranh thủ thay đổi tư thế và vận động nhẹ nhàng.</p>
      <p>Nếu phải ngồi lâu, nên đứng dậy đi lại sau những khoảng thời gian nhất định thay vì giữ nguyên một tư thế trong nhiều giờ.</p>
      <h3>Vận động chân thường xuyên</h3>
      <p>Các vận động nhẹ nhàng phù hợp có thể giúp tăng cường hoạt động của cơ chân và hạn chế việc duy trì một tư thế quá lâu.</p>
      <h3>Kê cao chân khi nghỉ ngơi</h3>
      <p>Sau một ngày làm việc, có thể nằm nghỉ và kê chân cao ở mức phù hợp để tạo cảm giác dễ chịu hơn cho đôi chân.</p>
      <h3>Duy trì cân nặng và lối sống phù hợp</h3>
      <p>Chế độ ăn cân bằng, vận động thường xuyên, ngủ đủ giấc và hạn chế các thói quen không tốt cho sức khỏe là những yếu tố quan trọng trong chăm sóc sức khỏe mạch máu nói chung.</p>

      <h2>Sưng phù mắt cá chân về chiều: Đừng bỏ qua dấu hiệu của đôi chân</h2>
      <p>Sưng mắt cá chân vào cuối ngày có thể chỉ là biểu hiện tạm thời sau khi đứng hoặc ngồi lâu. Tuy nhiên, nếu tình trạng lặp lại thường xuyên, kèm chân nặng, mỏi, đau hoặc xuất hiện các tĩnh mạch nổi rõ, bạn nên chủ động thăm khám để tìm nguyên nhân.</p>
      <p>Theo Y học cổ truyền, việc chăm sóc cần dựa trên thể trạng và biểu hiện cụ thể của từng người, không nên áp dụng một bài thuốc hay phương pháp cho tất cả trường hợp.</p>
      <h3>Thăm khám tại Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân</h3>
      <p>Tại Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân, người bệnh được thăm khám và đánh giá tình trạng theo phương pháp Y học cổ truyền, từ đó lựa chọn hướng chăm sóc phù hợp với từng trường hợp.</p>
      <p>Nếu bạn thường xuyên gặp tình trạng chân nặng mỏi về chiều, đau tức, tê mỏi, phù chân hoặc có tĩnh mạch nổi rõ, đừng nên chủ quan.</p>
      <div class="article-cta"><strong>Đặt lịch thăm khám và tư vấn</strong><p>Liên hệ Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân để được tư vấn và đặt lịch thăm khám.</p><a href="tel:0865666261" class="btn btn-gold"><i class="fa-solid fa-phone"></i> Gọi 0865.666.261</a></div>
    `,
    isDefault: true
  },
  {
    id: 'chan-nang-moi-ve-chieu-suy-gian-tinh-mach-yhct',
    slug: 'chan-nang-moi-ve-chieu-suy-gian-tinh-mach-yhct',
    title: 'Chân Càng Về Chiều Càng Nặng Mỏi – Y Học Cổ Truyền Lý Giải Tình Trạng Khí Huyết Ứ Trệ Thế Nào?',
    category: 'Suy Giãn Tĩnh Mạch',
    categorySlug: 'suy-gian-tinh-mach',
    contentType: 'news',
    image: 'images/articles/chan-nang-moi-ve-chieu-tham-kham-thuc-te.png',
    summary: 'Chân nặng mỏi, căng tức tăng về chiều có thể liên quan đến suy giãn tĩnh mạch. Tìm hiểu nguyên nhân, dấu hiệu và góc nhìn Y học cổ truyền về khí huyết ứ trệ.',
    contentHtml: `
      <p class="article-lead">Đây là tình trạng khá nhiều người gặp phải và thường bị nhầm với mệt mỏi thông thường. Tuy nhiên, nếu triệu chứng xuất hiện thường xuyên, đi kèm phù chân, đau tức, chuột rút hoặc các tĩnh mạch nổi rõ dưới da, bạn nên chú ý vì đây có thể là những biểu hiện liên quan đến suy giãn tĩnh mạch chi dưới.</p>
      <p>Dưới góc nhìn Y học cổ truyền, những biểu hiện như nặng chân, đau tức, tê mỏi có thể được xem xét liên quan đến khí huyết vận hành không thuận, khí trệ và huyết ứ. Việc tìm hiểu đúng nguyên nhân và thăm khám phù hợp sẽ giúp người bệnh có hướng chăm sóc sức khỏe tốt hơn.</p>
      <h2>Suy giãn tĩnh mạch là gì?</h2>
      <p>Suy giãn tĩnh mạch chi dưới là tình trạng các tĩnh mạch ở chân bị giãn và chức năng đưa máu từ chân trở về tim bị suy giảm.</p>
      <p>Bình thường, máu từ chi dưới được đưa ngược lên phía tim nhờ sự phối hợp của thành tĩnh mạch, van tĩnh mạch và hoạt động co bóp của cơ bắp chân. Khi van tĩnh mạch hoạt động không hiệu quả, máu có thể bị dồn và ứ lại ở vùng chân, tạo áp lực lên thành tĩnh mạch.</p>
      <p>Theo thời gian, người bệnh có thể nhận thấy các tĩnh mạch dưới da nổi rõ, ngoằn ngoèo hoặc xuất hiện cảm giác khó chịu ở chân.</p>
      <p>Một số triệu chứng thường gặp gồm:</p>
      <ul>
        <li>Chân nặng, mỏi, đặc biệt vào cuối ngày.</li>
        <li>Đau hoặc căng tức vùng bắp chân.</li>
        <li>Cảm giác nóng, rát hoặc ngứa ở chân.</li>
        <li>Phù nhẹ vùng cổ chân, bàn chân.</li>
        <li>Chuột rút, đặc biệt vào ban đêm.</li>
        <li>Tĩnh mạch nổi xanh hoặc tím dưới da.</li>
        <li>Da vùng chân có thể thay đổi màu sắc khi tình trạng tiến triển.</li>
      </ul>
      <p>Không phải cứ đau mỏi chân là suy giãn tĩnh mạch. Tuy nhiên, tình trạng nặng mỏi tăng dần về chiều và giảm khi nghỉ ngơi là biểu hiện đáng lưu ý.</p>
      <h2>Vì sao chân càng về chiều càng nặng mỏi?</h2>
      <p>Một trong những đặc điểm khiến nhiều người nhận biết vấn đề ở tĩnh mạch là triệu chứng thường rõ hơn vào cuối ngày.</p>
      <p>Khi đứng hoặc ngồi trong thời gian dài, chân phải chịu tác động của trọng lực. Máu từ chi dưới cần được đưa ngược lên tim, vì vậy hệ thống tĩnh mạch phải hoạt động liên tục để hỗ trợ quá trình này.</p>
      <p>Nếu chức năng tĩnh mạch bị suy giảm, máu có thể lưu thông chậm hơn và dễ ứ đọng ở vùng chân. Sau nhiều giờ làm việc, tình trạng này có thể khiến người bệnh cảm thấy:</p>
      <p>Nặng chân → mỏi chân → căng tức → khó chịu hoặc đau.</p>
      <p>Một số người còn nhận thấy cổ chân hoặc bàn chân hơi phù vào cuối ngày, trong khi buổi sáng tình trạng này giảm đi.</p>
      <p>Đặc biệt, người làm công việc phải đứng lâu, ngồi nhiều, ít vận động hoặc thường xuyên di chuyển trong thời gian dài có thể dễ nhận thấy các triệu chứng này hơn.</p>
      <h2>Những yếu tố nào làm tình trạng chân nặng mỏi dễ xuất hiện?</h2>
      <p>Không chỉ suy giảm chức năng tĩnh mạch, một số thói quen và yếu tố sinh hoạt cũng có thể khiến tình trạng khó chịu ở chân rõ hơn.</p>
      <h3>Đứng lâu</h3>
      <p>Giáo viên, nhân viên bán hàng, nhân viên phục vụ, thợ làm tóc hoặc những người phải đứng nhiều giờ mỗi ngày thường dễ cảm thấy chân nặng và mỏi vào cuối ngày.</p>
      <h3>Ngồi lâu</h3>
      <p>Ngồi làm việc liên tục trong nhiều giờ khiến cơ chân ít hoạt động. Nếu không thường xuyên thay đổi tư thế và vận động, cảm giác nặng chân có thể xuất hiện.</p>
      <h3>Ít vận động</h3>
      <p>Lối sống ít vận động có thể ảnh hưởng đến hoạt động của hệ tuần hoàn và khiến cơ bắp chân ít tham gia hỗ trợ đưa máu trở về tim.</p>
      <h3>Thừa cân</h3>
      <p>Trọng lượng cơ thể lớn có thể làm tăng áp lực lên chi dưới và hệ thống tĩnh mạch.</p>
      <h3>Tuổi tác</h3>
      <p>Theo thời gian, thành tĩnh mạch và hệ thống van tĩnh mạch có thể thay đổi, làm tăng nguy cơ xuất hiện các vấn đề về tĩnh mạch.</p>
      <h3>Mang thai</h3>
      <p>Trong thai kỳ, sự thay đổi nội tiết, tăng thể tích máu và áp lực của tử cung lên các mạch máu vùng chậu có thể khiến phụ nữ dễ gặp tình trạng giãn tĩnh mạch hơn.</p>
      <h2>Y học cổ truyền lý giải tình trạng chân nặng mỏi thế nào?</h2>
      <p>Y học cổ truyền quan niệm “khí hành thì huyết hành”. Khí có vai trò thúc đẩy sự vận hành của huyết trong cơ thể. Khi khí vận hành thuận lợi, huyết cũng được lưu thông.</p>
      <p>Ngược lại, khi khí cơ không thông hoặc huyết vận hành không thuận, có thể xuất hiện tình trạng khí trệ, huyết ứ.</p>
      <p>Trong trường hợp có biểu hiện đau tức, nặng chân, tê mỏi hoặc khó chịu tại vùng chi dưới, thầy thuốc Y học cổ truyền có thể xem xét sự liên quan của khí huyết và các yếu tố khác dựa trên toàn bộ biểu hiện của người bệnh.</p>
      <p>Tuy nhiên, khí huyết ứ trệ là khái niệm thuộc lý luận Y học cổ truyền, không phải tên gọi tương đương với suy giãn tĩnh mạch trong y học hiện đại.</p>
      <p>Vì vậy, không nên chỉ dựa vào một triệu chứng để tự kết luận mình bị “huyết ứ” hay tự mua thuốc điều trị.</p>
      <h2>Khí huyết ứ trệ có thể biểu hiện như thế nào?</h2>
      <p>Tùy thể trạng, người có biểu hiện khí huyết vận hành không thuận có thể xuất hiện:</p>
      <ul>
        <li>Đau tức tại một vùng.</li>
        <li>Cảm giác nặng hoặc tê mỏi.</li>
        <li>Đau có tính chất cố định.</li>
        <li>Da có thể thay đổi màu sắc ở một số trường hợp.</li>
        <li>Triệu chứng khó chịu tăng lên sau khi ít vận động hoặc giữ một tư thế lâu.</li>
      </ul>
      <p>Trong Y học cổ truyền, thầy thuốc sẽ không chỉ dựa vào triệu chứng đau chân mà còn xem xét nhiều yếu tố khác như sắc mặt, giọng nói, hơi thở, chất lưỡi, rêu lưỡi, mạch, giấc ngủ, ăn uống, đại tiểu tiện và tình trạng toàn thân.</p>
      <p>Đây là cơ sở để thực hiện biện chứng luận trị, thay vì áp dụng một phương pháp giống nhau cho tất cả người bệnh.</p>
      <h2>Dấu hiệu suy giãn tĩnh mạch cần chú ý</h2>
      <p>Bạn nên quan sát đôi chân nếu thường xuyên xuất hiện một hoặc nhiều biểu hiện sau:</p>
      <h3>Chân nặng và mỏi vào cuối ngày</h3>
      <p>Đây là triệu chứng khá phổ biến. Ban đầu có thể chỉ xuất hiện sau một ngày đứng hoặc ngồi lâu, sau đó có thể xảy ra thường xuyên hơn.</p>
      <h3>Phù vùng cổ chân</h3>
      <p>Cổ chân hoặc bàn chân có thể xuất hiện tình trạng phù nhẹ, đặc biệt vào cuối ngày.</p>
      <h3>Tĩnh mạch nổi dưới da</h3>
      <p>Các đường tĩnh mạch màu xanh hoặc tím có thể nổi rõ hơn, ngoằn ngoèo hoặc tạo thành mạng lưới dưới da.</p>
      <h3>Chuột rút về đêm</h3>
      <p>Một số người có thể thường xuyên bị chuột rút hoặc cảm giác căng cơ ở chân vào ban đêm.</p>
      <h3>Ngứa hoặc thay đổi da</h3>
      <p>Khi tình trạng kéo dài, vùng da quanh chân có thể xuất hiện thay đổi như khô, ngứa hoặc đổi màu.</p>
      <p>Nếu các triệu chứng ngày càng rõ hoặc ảnh hưởng đến sinh hoạt, người bệnh nên được thăm khám để xác định nguyên nhân.</p>
      <h2>Chăm sóc đôi chân khi thường xuyên bị nặng mỏi</h2>
      <p>Bên cạnh việc thăm khám, một số thay đổi trong sinh hoạt có thể giúp đôi chân dễ chịu hơn.</p>
      <h3>Không đứng hoặc ngồi quá lâu</h3>
      <p>Nếu công việc yêu cầu ngồi nhiều, hãy chủ động đứng dậy, đi lại và vận động nhẹ sau một khoảng thời gian.</p>
      <p>Ngược lại, nếu phải đứng lâu, nên thay đổi tư thế và tranh thủ nghỉ ngơi khi có thể.</p>
      <h3>Tăng cường vận động phù hợp</h3>
      <p>Đi bộ và các bài vận động nhẹ phù hợp với thể trạng có thể giúp cơ bắp chân hoạt động tốt hơn.</p>
      <p>Không nhất thiết phải tập luyện với cường độ cao. Điều quan trọng là duy trì vận động đều đặn và phù hợp.</p>
      <h3>Kê cao chân khi nghỉ</h3>
      <p>Khi nghỉ ngơi, có thể kê chân cao hơn một chút để tạo cảm giác dễ chịu, đặc biệt sau một ngày phải đứng hoặc đi lại nhiều.</p>
      <h3>Duy trì cân nặng hợp lý</h3>
      <p>Nếu đang thừa cân, kiểm soát cân nặng thông qua chế độ ăn uống và vận động phù hợp có thể giúp giảm áp lực lên đôi chân.</p>
      <h3>Hạn chế tự điều trị</h3>
      <p>Không nên tự ý sử dụng thuốc, thuốc ngâm chân hoặc các bài thuốc truyền miệng khi chưa biết rõ nguyên nhân gây đau mỏi.</p>
      <h2>Y học cổ truyền hỗ trợ chăm sóc suy giãn tĩnh mạch như thế nào?</h2>
      <p>Trong Y học cổ truyền, phương pháp chăm sóc được lựa chọn dựa trên thể bệnh và tình trạng cụ thể của từng người.</p>
      <p>Tùy trường hợp, thầy thuốc có thể cân nhắc các phương pháp như:</p>
      <ul>
        <li>Châm cứu: tác động vào các huyệt vị phù hợp theo tình trạng người bệnh.</li>
        <li>Xoa bóp, bấm huyệt: hỗ trợ thư giãn cơ và tạo cảm giác dễ chịu tại vùng chân.</li>
        <li>Thuốc Y học cổ truyền: được lựa chọn theo thể bệnh, không áp dụng một bài thuốc chung cho tất cả mọi người.</li>
        <li>Điều chỉnh sinh hoạt: kết hợp vận động, nghỉ ngơi và chăm sóc cơ thể phù hợp.</li>
      </ul>
      <p>Mục tiêu của Y học cổ truyền là đánh giá tổng thể cơ thể và điều chỉnh theo nguyên tắc biện chứng luận trị.</p>
      <p>Nếu đang được điều trị suy giãn tĩnh mạch bằng y học hiện đại, người bệnh cũng nên trao đổi với bác sĩ và thầy thuốc trước khi kết hợp thêm phương pháp khác.</p>
      <h2>Khi nào cần đi khám?</h2>
      <p>Bạn nên chủ động thăm khám nếu tình trạng chân nặng mỏi:</p>
      <ul>
        <li>Xuất hiện thường xuyên.</li>
        <li>Tăng dần theo thời gian.</li>
        <li>Kèm phù cổ chân hoặc bàn chân.</li>
        <li>Có các tĩnh mạch nổi rõ dưới da.</li>
        <li>Gây đau hoặc ảnh hưởng đến giấc ngủ.</li>
        <li>Xuất hiện thay đổi bất thường trên da.</li>
      </ul>
      <div class="article-warning"><strong>Dấu hiệu cần khám sớm:</strong> Nếu một chân đột ngột sưng, đau, nóng hoặc đỏ, đặc biệt khi các triệu chứng xuất hiện nhanh, cần được đánh giá y tế sớm. Không nên tự điều trị theo Y học cổ truyền tại nhà trong tình huống này.</div>
      <h2>Thăm khám suy giãn tĩnh mạch tại Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân</h2>
      <p>Chân nặng mỏi về chiều có thể là biểu hiện của nhiều vấn đề khác nhau. Việc xác định đúng nguyên nhân sẽ giúp người bệnh lựa chọn hướng chăm sóc phù hợp thay vì chỉ xử lý triệu chứng tạm thời.</p>
      <p>Tại Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân, người bệnh được thăm khám và đánh giá theo phương pháp Y học cổ truyền, xem xét thể trạng cùng các biểu hiện cụ thể để tư vấn hướng chăm sóc phù hợp.</p>
      <p>Tùy tình trạng, thầy thuốc có thể cân nhắc các phương pháp Y học cổ truyền như châm cứu, xoa bóp bấm huyệt và thuốc Y học cổ truyền.</p>
      <p>Nếu bạn thường xuyên gặp tình trạng chân nặng mỏi về chiều, đau tức, tê mỏi, phù chân hoặc có tĩnh mạch nổi rõ, đừng nên chủ quan.</p>
      <div class="article-cta"><strong>Đặt lịch thăm khám và tư vấn</strong><p>Nếu bạn thường xuyên gặp tình trạng chân nặng mỏi về chiều, đau tức, tê mỏi, phù chân hoặc có tĩnh mạch nổi rõ, hãy liên hệ Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân để được tư vấn và đặt lịch thăm khám.</p><a href="tel:0865666261" class="btn btn-gold"><i class="fa-solid fa-phone"></i> Gọi 0865.666.261</a></div>
    `,
    isDefault: true
  },
  {
    id: 'hiem-muon-nu-nguyen-nhan-dieu-tri-y-hoc-co-truyen',
    slug: 'hiem-muon-nu-nguyen-nhan-dieu-tri-y-hoc-co-truyen',
    title: 'Hiếm Muộn Nữ: Nguyên Nhân, Cách Điều Trị Và Phòng Ngừa Theo Y Học Cổ Truyền',
    category: 'Hiếm Muộn Nữ',
    categorySlug: 'hiem-muon',
    contentType: 'news',
    image: 'images/articles/hiem-muon-nu-yhct/anh-bia.png',
    summary: 'Tìm hiểu nguyên nhân hiếm muộn nữ, các yếu tố ảnh hưởng đến khả năng mang thai và phương pháp hỗ trợ điều trị, phòng ngừa theo Y học cổ truyền.',
    contentHtml: `
      <p class="article-lead">Hiếm muộn nữ là vấn đề khiến nhiều chị em lo lắng khi mong muốn có con nhưng chưa đạt được. Nguyên nhân có thể liên quan đến rối loạn phóng noãn, nội tiết, buồng trứng, vòi trứng, tử cung, lạc nội mạc hoặc do tuổi tác.</p>
      <p>Bên cạnh y học hiện đại, Y học cổ truyền có cách tiếp cận dựa trên thể trạng, khí huyết, kinh nguyệt và chức năng tạng phủ của từng người. Việc xác định nguyên nhân và lựa chọn phương pháp phù hợp là yếu tố quan trọng trong quá trình chăm sóc sức khỏe sinh sản.</p>

      <h2>Hiếm muộn nữ là gì?</h2>
      <p>Hiếm muộn là tình trạng không có thai sau một thời gian dài quan hệ tình dục đều đặn mà không sử dụng biện pháp tránh thai.</p>
      <p>Khả năng mang thai của nữ giới phụ thuộc vào nhiều yếu tố như quá trình phóng noãn, chất lượng trứng, sự thông thoáng của vòi trứng, tình trạng tử cung và nội tiết tố.</p>
      <p>Vì vậy, khi gặp khó khăn trong việc mang thai, việc tìm đúng nguyên nhân hiếm muộn là bước quan trọng trước khi lựa chọn phương pháp điều trị.</p>

      <h2>Nguyên nhân hiếm muộn nữ</h2>
      <h3>Rối loạn phóng noãn</h3>
      <p>Rối loạn phóng noãn là một trong những nguyên nhân thường gặp. Khi trứng không phát triển hoặc không rụng đều đặn, khả năng thụ thai có thể bị ảnh hưởng.</p>
      <p>Một số biểu hiện thường gặp:</p>
      <ul>
        <li>Kinh nguyệt không đều.</li>
        <li>Chu kỳ kinh kéo dài.</li>
        <li>Kinh thưa hoặc vô kinh.</li>
        <li>Khó xác định thời điểm rụng trứng.</li>
      </ul>
      <p>Hội chứng buồng trứng đa nang (PCOS) cũng có thể liên quan đến tình trạng rối loạn phóng noãn.</p>

      <h3>Tắc hoặc tổn thương vòi trứng</h3>
      <p>Vòi trứng là nơi trứng và tinh trùng có thể gặp nhau để thụ tinh. Khi vòi trứng bị tắc hoặc bị tổn thương, quá trình thụ tinh có thể bị ảnh hưởng.</p>
      <p>Một số nguyên nhân có thể liên quan tới viêm nhiễm vùng chậu, bệnh lây truyền qua đường tình dục, phẫu thuật vùng chậu hoặc lạc nội mạc tử cung.</p>

      <h3>Bệnh lý tử cung và lạc nội mạc tử cung</h3>
      <p>Một số bất thường ở tử cung như u xơ, polyp hoặc dị dạng tử cung có thể ảnh hưởng đến khả năng làm tổ của phôi.</p>
      <p>Lạc nội mạc tử cung cũng có thể gây đau bụng kinh, đau vùng chậu và ảnh hưởng đến khả năng sinh sản ở một số phụ nữ.</p>

      <h3>Rối loạn nội tiết tố và tuổi tác</h3>
      <p>Nội tiết tố có vai trò quan trọng trong chu kỳ kinh nguyệt và quá trình phóng noãn. Rối loạn nội tiết tố có thể khiến kinh nguyệt thay đổi và ảnh hưởng tới khả năng sinh sản của phụ nữ.</p>
      <p>Bên cạnh đó, khả năng sinh sản của phụ nữ có xu hướng giảm theo tuổi do số lượng và chất lượng trứng thay đổi theo thời gian.</p>

      <h2>Điều trị hiếm muộn nữ theo Y học cổ truyền</h2>
      <p>Điều trị theo Y học cổ truyền chú trọng nguyên tắc biện chứng luận trị, dựa trên thể bệnh và tình trạng cụ thể của từng người.</p>

      <h3>Thuốc Y học cổ truyền</h3>
      <p>Tùy trường hợp, thầy thuốc có thể lựa chọn các phép điều trị như điều hòa kinh nguyệt, bổ ích khí huyết, điều dưỡng Thận, sơ Can lý khí hoặc các phương pháp phù hợp với thể bệnh.</p>
      <div class="article-warning">Không nên tự mua thuốc hoặc sử dụng bài thuốc truyền miệng để điều trị hiếm muộn.</div>

      <h3>Châm cứu và phương pháp không dùng thuốc</h3>
      <p>Châm cứu và một số phương pháp Y học cổ truyền có thể được sử dụng nhằm hỗ trợ điều hòa cơ thể, cải thiện một số triệu chứng và giảm căng thẳng.</p>
      <p>Trong một số trường hợp, Y học cổ truyền có thể được cân nhắc kết hợp với y học hiện đại. Người bệnh không nên tự ý thay thế phương pháp điều trị chuyên khoa đang được chỉ định.</p>

      <h2>Phòng ngừa hiếm muộn ở nữ</h2>
      <p>Không phải mọi trường hợp hiếm muộn đều có thể phòng ngừa. Tuy nhiên, phụ nữ có thể chủ động bảo vệ sức khỏe sinh sản bằng cách:</p>
      <ul>
        <li>Duy trì cân nặng phù hợp.</li>
        <li>Ăn uống cân bằng, đầy đủ dinh dưỡng.</li>
        <li>Tập luyện thường xuyên.</li>
        <li>Không hút thuốc, hạn chế rượu bia.</li>
        <li>Ngủ đủ giấc và giữ tinh thần thoải mái.</li>
        <li>Quan hệ tình dục an toàn.</li>
        <li>Điều trị sớm các bệnh lý phụ khoa.</li>
        <li>Theo dõi những thay đổi bất thường của chu kỳ kinh nguyệt.</li>
      </ul>

      <h2>Khi nào nên đi khám hiếm muộn?</h2>
      <p>Nếu đã quan hệ tình dục đều đặn, không sử dụng biện pháp tránh thai nhưng chưa mang thai sau <strong>12 tháng</strong>, phụ nữ nên được đánh giá khả năng sinh sản.</p>
      <p>Nên đi khám sớm hơn nếu có kinh nguyệt không đều, vô kinh, đau bụng kinh dữ dội, tiền sử lạc nội mạc tử cung, bệnh lý vùng chậu hoặc những bất thường liên quan đến sức khỏe sinh sản.</p>

      <h2>Thăm khám hiếm muộn nữ tại Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân</h2>
      <p>Hiếm muộn nữ có nhiều nguyên nhân và mỗi người có thể có thể trạng, biểu hiện khác nhau. Vì vậy, thay vì tự tìm và sử dụng các bài thuốc trên mạng, chị em nên được thăm khám để đánh giá cụ thể.</p>
      <p>Tại <strong>Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân</strong>, người bệnh được thăm khám theo phương pháp Y học cổ truyền, đánh giá tình trạng cơ thể và các biểu hiện liên quan để có hướng chăm sóc phù hợp.</p>
      <div class="article-cta"><strong>Đặt lịch thăm khám và tư vấn</strong><p>Nếu bạn đang gặp tình trạng <strong>kinh nguyệt không đều, khó thụ thai hoặc mong con trong thời gian dài</strong>, hãy liên hệ Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân để được tư vấn và đặt lịch thăm khám.</p><a href="tel:0865666261" class="btn btn-gold"><i class="fa-solid fa-phone"></i> Gọi 0865.666.261</a></div>
    `,
    isDefault: true
  },
  {
    id: 'benh-xuong-khop-theo-y-hoc-co-truyen-nguyen-nhan-the-benh-va-cach-phong-ngua',
    slug: 'benh-xuong-khop-theo-y-hoc-co-truyen-nguyen-nhan-the-benh-va-cach-phong-ngua',
    title: 'Bệnh Xương Khớp Theo Y Học Cổ Truyền: Nguyên Nhân, Thể Bệnh Và Cách Phòng Ngừa',
    category: 'Cơ Xương Khớp',
    categorySlug: 'co-xuong-khop',
    contentType: 'news',
    image: 'images/articles/xuong-khop-yhct/anh-bia.png',
    summary: 'Tìm hiểu bệnh xương khớp theo Y học cổ truyền, các yếu tố Phong – Hàn – Thấp, những thể bệnh thường gặp và cách chăm sóc, phòng ngừa phù hợp.',
    contentHtml: `
      <h2>Tổng quan về bệnh xương khớp theo Y học cổ truyền</h2>
      <p class="article-lead">Đau nhức, cứng khớp, tê mỏi hoặc hạn chế vận động là những vấn đề thường gặp ở hệ cơ xương khớp, có thể xuất hiện tại cổ, vai gáy, lưng, đầu gối, cổ tay và nhiều vị trí khác.</p>
      <p>Theo Y học cổ truyền (YHCT), các biểu hiện đau, tê, nặng, co duỗi khó khăn thường được xem xét trong phạm vi chứng Tý. “Tý” mang ý nghĩa bế tắc, thường được lý giải là sự lưu thông khí huyết trong kinh lạc bị trở ngại.</p>
      <p>Trong quá trình biện chứng, thầy thuốc có thể xem xét các yếu tố như Phong, Hàn, Thấp, khí huyết, kinh lạc và tình trạng tạng phủ.</p>
      <div class="article-note"><strong>Lưu ý:</strong> Chứng Tý trong YHCT không tương đương với một bệnh danh cụ thể của y học hiện đại. Không nên tự chẩn đoán thể bệnh chỉ dựa vào triệu chứng.</div>

      <h2>Nguyên nhân đau xương khớp theo YHCT</h2>
      <h3>Phong – Hàn – Thấp</h3>
      <p>Phong, Hàn và Thấp là những yếu tố thường được đề cập khi YHCT phân tích chứng Tý:</p>
      <ul>
        <li><strong>Phong:</strong> đau có tính chất thay đổi, vị trí đau có thể di chuyển.</li>
        <li><strong>Hàn:</strong> đau tương đối cố định, có thể buốt và tăng khi gặp lạnh.</li>
        <li><strong>Thấp:</strong> cảm giác nặng nề, đau âm ỉ, tê và vận động kém linh hoạt.</li>
      </ul>
      <p>Các yếu tố này có thể kết hợp với nhau nên biểu hiện ở mỗi người không hoàn toàn giống nhau.</p>

      <h3>Chính khí và khí huyết</h3>
      <p>YHCT cũng quan tâm đến thể trạng và sự cân bằng bên trong cơ thể. Theo quan niệm “Thận chủ cốt, sinh tủy”, Thận có mối liên hệ với xương và tủy. Trong biện chứng, yếu tố Thận hư có thể được xem xét ở người đau mỏi lưng gối kéo dài, yếu sức hoặc triệu chứng tái diễn.</p>
      <p>Khí huyết cũng được xem xét trong quá trình đánh giá. Tuy nhiên, đau lưng hay đau đầu gối không đồng nghĩa với Thận hư mà cần kết hợp nhiều dấu hiệu khác để nhận định.</p>

      <h3>Lao thương và sinh hoạt</h3>
      <p>Chấn thương, mang vác nặng, vận động quá sức, ngồi hoặc đứng lâu, ít vận động và duy trì một tư thế trong thời gian dài đều có thể ảnh hưởng đến hệ cơ xương khớp.</p>

      <h2>Các thể bệnh xương khớp thường gặp theo YHCT</h2>
      <p>Dựa trên biểu hiện nổi bật, chứng Tý có thể được phân thành nhiều thể:</p>
      <div class="pricing-table-wrapper">
        <table class="pricing-table">
          <thead><tr><th>Thể bệnh</th><th>Biểu hiện thường gặp</th></tr></thead>
          <tbody>
            <tr><td><strong>Phong Tý (Hành Tý)</strong></td><td>Đau thay đổi vị trí, có thể di chuyển giữa các khớp.</td></tr>
            <tr><td><strong>Hàn Tý (Thống Tý)</strong></td><td>Đau cố định, cảm giác lạnh, đau tăng khi gặp lạnh.</td></tr>
            <tr><td><strong>Thấp Tý (Trứ Tý)</strong></td><td>Đau âm ỉ, nặng nề, tê, vận động kém linh hoạt.</td></tr>
            <tr><td><strong>Nhiệt Tý</strong></td><td>Khớp có thể sưng, nóng, đỏ và đau rõ.</td></tr>
            <tr><td><strong>Can Thận hư</strong></td><td>Đau mỏi kéo dài, thường thuộc nhóm biểu hiện hư chứng.</td></tr>
          </tbody>
        </table>
      </div>
      <p>Đây là cách phân loại theo lý luận YHCT nhằm giúp người đọc hiểu khái quát về chứng Tý, không dùng để tự chẩn đoán hoặc tự mua thuốc điều trị.</p>

      <h2>Cách chăm sóc xương khớp</h2>
      <p>Chăm sóc xương khớp nên kết hợp giữa vận động, sinh hoạt, dinh dưỡng và nghỉ ngơi.</p>

      <h3>Giữ ấm và vận động phù hợp</h3>
      <p>Khi thời tiết lạnh hoặc thay đổi, nên giữ ấm vùng cổ, vai gáy, lưng và các khớp; hạn chế tiếp xúc kéo dài với môi trường lạnh, ẩm.</p>
      <p>Có thể duy trì các hình thức vận động nhẹ nhàng như đi bộ, giãn cơ, Yoga, Thái Cực Quyền, Bát Đoạn Cẩm hoặc các bài vận động khớp phù hợp.</p>
      <div class="article-note"><strong>Nguyên tắc:</strong> Vừa sức → đều đặn → tăng dần → không cố chịu đau.</div>
      <p>Nếu khớp đang sưng nhiều, đau cấp hoặc vận động khiến triệu chứng tăng rõ rệt, nên dừng tập và tìm tư vấn chuyên môn.</p>

      <h3>Điều chỉnh tư thế</h3>
      <p>Người phải ngồi hoặc đứng lâu nên thường xuyên thay đổi tư thế, đứng lên đi lại và điều chỉnh bàn ghế phù hợp. Hạn chế cúi cổ, khom lưng kéo dài và chú ý tư thế khi nâng vật nặng.</p>

      <h3>Chườm ấm</h3>
      <p>Chườm ấm có thể giúp thư giãn và giảm cảm giác khó chịu trong một số trường hợp đau mỏi.</p>
      <p>Khi chườm cần kiểm tra nhiệt độ, tránh nguồn nhiệt quá nóng và không chườm lên vùng da tổn thương.</p>
      <div class="article-warning">Không tự chườm nóng lên vùng khớp đang sưng, nóng hoặc đỏ rõ rệt khi chưa xác định nguyên nhân.</div>

      <h2>Dinh dưỡng hỗ trợ sức khỏe xương khớp</h2>
      <p>Nên duy trì chế độ ăn cân bằng với:</p>
      <ul>
        <li>Rau xanh và trái cây.</li>
        <li>Thực phẩm giàu protein.</li>
        <li>Thực phẩm cung cấp canxi.</li>
        <li>Cá, các loại đậu và hạt.</li>
        <li>Uống đủ nước.</li>
      </ul>
      <p>Nên hạn chế rượu bia, thuốc lá, đồ uống nhiều đường, thực phẩm quá mặn và thực phẩm chế biến sẵn.</p>
      <p>Không có một loại thực phẩm riêng lẻ nào có thể thay thế việc điều trị bệnh.</p>

      <h2>Thảo dược YHCT và chăm sóc xương khớp</h2>
      <p>Một số vị thuốc thường xuất hiện trong các bài thuốc liên quan đến chứng Tý và đau mỏi xương khớp như Đỗ trọng, Ngưu tất, Độc hoạt, Tang ký sinh, Thiên niên kiện và Dây đau xương.</p>
      <p>Tuy nhiên, mỗi người có thể có thể bệnh và thể trạng khác nhau. Việc sử dụng thuốc YHCT cần dựa trên biện chứng luận trị và tình trạng cụ thể của người bệnh.</p>
      <div class="article-warning">Không nên tự mua và phối hợp thuốc YHCT, vì có thể gây tác dụng không mong muốn, tương tác với thuốc khác hoặc làm chậm quá trình xác định nguyên nhân gây bệnh.</div>

      <h2>Khi nào đau xương khớp cần đi khám?</h2>
      <p>Nên đi khám nếu xuất hiện:</p>
      <ul>
        <li>Khớp sưng, nóng, đỏ rõ rệt.</li>
        <li>Đau dữ dội hoặc tăng nhanh.</li>
        <li>Đau sau chấn thương.</li>
        <li>Không thể vận động hoặc chịu lực bình thường.</li>
        <li>Đau kéo dài hoặc tái phát thường xuyên.</li>
        <li>Đau kèm sốt.</li>
        <li>Tê yếu tay chân.</li>
        <li>Khả năng vận động bị ảnh hưởng rõ rệt.</li>
      </ul>
      <p>Thăm khám giúp xác định nguyên nhân và lựa chọn hướng chăm sóc phù hợp thay vì chỉ xử lý triệu chứng tại nhà.</p>

      <h2>YHCT thăm khám bệnh xương khớp như thế nào?</h2>
      <p>YHCT thường đánh giá người bệnh theo tổng thể. Thầy thuốc có thể tìm hiểu vị trí và tính chất cơn đau, thời gian xuất hiện, yếu tố làm đau tăng hoặc giảm, khả năng vận động, thể trạng và các triệu chứng đi kèm.</p>
      <p>Ngoài ra, lưỡi và mạch cũng có thể được xem xét theo phương pháp YHCT. Từ những thông tin này, thầy thuốc tiến hành biện chứng luận trị để lựa chọn phương pháp phù hợp.</p>
      <div class="article-note">Hai người cùng đau đầu gối chưa chắc có cùng thể bệnh và chưa chắc phù hợp với cùng một phương pháp điều trị.</div>

      <h2>Câu hỏi thường gặp</h2>
      <h3>Bệnh xương khớp theo YHCT có phải lúc nào cũng do Phong – Hàn – Thấp?</h3>
      <p>Không. YHCT còn xem xét khí huyết, kinh lạc, thể trạng và tình trạng tạng phủ. Cần thăm khám để xác định thể bệnh cụ thể.</p>
      <h3>Đau khớp khi trời lạnh có phải Hàn Tý?</h3>
      <p>Không thể kết luận chỉ dựa vào triệu chứng này. Cần xem xét thêm tính chất cơn đau và các biểu hiện đi kèm.</p>
      <h3>Đang đau xương khớp có nên tập thể dục không?</h3>
      <p>Có thể vận động nhẹ nhàng nếu phù hợp với tình trạng cơ thể. Không nên cố tập khi đau cấp, khớp sưng nhiều hoặc vận động khiến cơn đau tăng rõ rệt.</p>
      <h3>Có nên tự mua thuốc Đông y điều trị đau xương khớp?</h3>
      <p>Không nên. Thuốc YHCT cần được lựa chọn dựa trên thể bệnh, thể trạng và tình trạng sức khỏe cụ thể.</p>

      <h2>Kết luận</h2>
      <p>Bệnh xương khớp theo Y học cổ truyền thường được xem xét trong phạm vi chứng Tý, với các yếu tố như Phong – Hàn – Thấp, khí huyết, kinh lạc và thể trạng.</p>
      <p>Việc chăm sóc xương khớp nên kết hợp vận động phù hợp, điều chỉnh tư thế, ăn uống cân bằng, nghỉ ngơi và thăm khám khi có dấu hiệu bất thường.</p>
      <p>Người bệnh không nên tự xác định thể bệnh hoặc sử dụng thuốc dựa trên thông tin trên internet. Khi triệu chứng kéo dài, tái phát hoặc ảnh hưởng đến vận động, nên được thăm khám để tìm nguyên nhân và lựa chọn hướng điều trị phù hợp.</p>
      <div class="article-warning"><strong>Lưu ý y khoa:</strong> Nội dung mang tính chất tham khảo, không thay thế chẩn đoán hoặc chỉ định điều trị trực tiếp. Người bệnh nên tham khảo bác sĩ hoặc thầy thuốc có chuyên môn trước khi sử dụng thuốc, bài thuốc hoặc phương pháp điều trị YHCT.</div>
    `,
    isDefault: true
  },
  {
    id: 'suy-gian-tinh-mach-theo-y-hoc-co-truyen',
    title: 'Suy Giãn Tĩnh Mạch Dưới Góc Nhìn Y Học Cổ Truyền: Nguyên Nhân, Biểu Hiện Và Cách Chăm Sóc',
    category: 'Suy Giãn Tĩnh Mạch',
    categorySlug: 'suy-gian-tinh-mach',
    contentType: 'news',
    image: 'images/articles/suy-gian-tinh-mach-yhct/anh-bia-v2.jpg',
    summary: 'Tìm hiểu suy giãn tĩnh mạch dưới góc nhìn Y học cổ truyền, các biểu hiện thường gặp và cách vận động, chăm sóc chân phù hợp tại nhà.',
    contentHtml: `
      <p class="article-lead">Suy giãn tĩnh mạch thường biểu hiện bằng cảm giác chân nặng mỏi, tê bì, chuột rút về đêm, phù mắt cá hoặc những đường tĩnh mạch xanh tím nổi rõ dưới da.</p>
      <p>Trong khi Y học hiện đại tập trung đánh giá hoạt động của hệ thống tĩnh mạch và van tĩnh mạch, <strong>Y học cổ truyền (YHCT)</strong> tiếp cận các biểu hiện này thông qua sự vận hành của khí huyết, kinh lạc và chức năng tạng phủ.</p>

      <h2>Suy giãn tĩnh mạch là gì?</h2>
      <p>Tĩnh mạch ở chân có nhiệm vụ đưa máu trở về tim. Hệ thống van bên trong tĩnh mạch giúp duy trì dòng máu theo một chiều và hạn chế máu chảy ngược xuống dưới.</p>
      <p>Khi chức năng của hệ thống này suy giảm, máu có thể ứ lại nhiều hơn tại chi dưới. Theo thời gian, áp lực trong tĩnh mạch tăng lên khiến các tĩnh mạch nông trở nên giãn và nhìn thấy rõ hơn dưới da.</p>
      <p>Một số biểu hiện thường gặp:</p>
      <ul>
        <li>Chân nặng và mỏi vào cuối ngày.</li>
        <li>Căng tức bắp chân sau khi đứng lâu.</li>
        <li>Tê bì hoặc châm chích.</li>
        <li>Chuột rút vào ban đêm.</li>
        <li>Phù bàn chân, mắt cá chân.</li>
        <li>Xuất hiện các đường tĩnh mạch xanh, tím.</li>
        <li>Tĩnh mạch nổi ngoằn ngoèo trên bề mặt da.</li>
      </ul>

      <h2>Suy giãn tĩnh mạch dưới góc nhìn Y học cổ truyền</h2>
      <p>YHCT xem xét các biểu hiện ở chân trong mối liên hệ với <strong>khí huyết, kinh lạc và chức năng tạng phủ</strong>. Tùy biểu hiện và thể trạng của từng người, thầy thuốc sẽ tiến hành biện chứng để lựa chọn hướng chăm sóc phù hợp.</p>

      <h3>Khí huyết ứ trệ</h3>
      <p>Theo lý luận YHCT, khí có vai trò thúc đẩy sự vận hành của huyết. Khi khí cơ không thông hoặc khí suy yếu, sự vận hành của huyết có thể bị ảnh hưởng.</p>
      <p>Người bệnh có thể xuất hiện các biểu hiện như nặng chân, đau tức, tê bì, châm chích hoặc cảm giác khó chịu tăng lên sau khi đứng, ngồi lâu.</p>

      <h3>Tỳ – Thận hư suy và tình trạng phù chân</h3>
      <p>Theo YHCT, Tỳ có liên quan đến vận hóa thủy thấp, trong khi Thận liên quan đến quá trình điều hòa thủy dịch. Khi chức năng vận hóa suy giảm, người bệnh có thể xuất hiện cảm giác chân nặng hoặc phù chi dưới, đặc biệt rõ hơn vào cuối ngày.</p>

      <h3>Lao lực, đứng hoặc ngồi quá lâu</h3>
      <p>Những người phải đứng bán hàng, làm việc tại dây chuyền, ngồi văn phòng nhiều giờ hoặc ít vận động thường dễ xuất hiện cảm giác nặng và căng chân vào cuối ngày. Dưới góc nhìn YHCT, duy trì một tư thế quá lâu cũng được xem xét trong mối liên hệ với sự vận hành khí huyết tại chi dưới.</p>

      <h3>Hàn thấp và thấp nhiệt</h3>
      <p>YHCT còn xem xét các yếu tố như hàn, thấp hoặc thấp nhiệt tùy theo biểu hiện cụ thể của từng người. Không phải người suy giãn tĩnh mạch nào cũng thuộc cùng một thể. Vì vậy, việc sử dụng phương pháp YHCT cần dựa trên <strong>biện chứng từng trường hợp</strong>.</p>

      <h2>Các biểu hiện suy giãn tĩnh mạch thường gặp qua từng mức độ</h2>
      <h3>Giai đoạn sớm – chân nặng mỏi, tê bì</h3>
      <ul>
        <li>Nặng, mỏi chân vào chiều tối.</li>
        <li>Tê bì hoặc châm chích.</li>
        <li>Cảm giác kiến bò dưới da.</li>
        <li>Chuột rút bắp chân về đêm.</li>
        <li>Căng tức sau khi đứng hoặc ngồi lâu.</li>
      </ul>

      <h3>Giai đoạn tiến triển – tĩnh mạch nổi rõ và phù chân</h3>
      <p>Các đường tĩnh mạch xanh hoặc tím bắt đầu nổi rõ hơn, đặc biệt tại cẳng chân, bắp chân hoặc quanh mắt cá. Một số người còn xuất hiện phù bàn chân hoặc mắt cá vào cuối ngày, tất và dép để lại vết hằn rõ trên da.</p>

      <h3>Giai đoạn nặng – da và mô vùng chân thay đổi</h3>
      <ul>
        <li>Da cẳng chân sẫm màu.</li>
        <li>Da khô hoặc ngứa.</li>
        <li>Mô dưới da thay đổi.</li>
        <li>Tổn thương quanh mắt cá.</li>
        <li>Vết loét lâu lành.</li>
      </ul>
      <div class="article-warning">Khi xuất hiện những biểu hiện này, người bệnh nên đi khám thay vì chỉ áp dụng các mẹo chăm sóc tại nhà.</div>

      <h2>6 cách chăm sóc chân người suy giãn tĩnh mạch tại nhà</h2>
      <h3>1. Tập nhón gót và co – duỗi cổ chân</h3>
      <p>Nhón hai gót chân lên rồi từ từ hạ xuống khoảng 15–20 lần. Với người ngồi làm việc nhiều, có thể kết hợp xoay, co và duỗi cổ chân định kỳ.</p>
      <h3>2. Kê cao chân khi nghỉ ngơi</h3>
      <p>Sau một ngày đứng hoặc ngồi nhiều, có thể nằm nghỉ và kê chân ở vị trí thoải mái để giảm cảm giác nặng chân.</p>
      <h3>3. Tránh đứng hoặc ngồi liên tục quá lâu</h3>
      <p>Nên chủ động thay đổi tư thế, đi lại hoặc vận động nhẹ sau mỗi khoảng thời gian ngồi hay đứng kéo dài.</p>
      <h3>4. Xoa bóp chân nhẹ nhàng</h3>
      <p>Nếu massage để thư giãn, thao tác nên nhẹ nhàng và tránh ấn, bóp hoặc day mạnh trực tiếp lên những búi tĩnh mạch đang nổi phồng.</p>
      <h3>5. Ngâm chân bằng thảo dược</h3>
      <p>Gừng, lá lốt hoặc ngải cứu là những nguyên liệu thường được sử dụng trong các mẹo ngâm chân dân gian. Nếu áp dụng, nên sử dụng nước ấm dễ chịu và không ngâm bằng nước quá nóng. Ngâm chân chủ yếu mang tính hỗ trợ thư giãn, <strong>không có nghĩa là có thể làm mất những tĩnh mạch đã giãn</strong>.</p>
      <h3>6. Day bấm huyệt theo Y học cổ truyền</h3>
      <p>Một số huyệt thường được nhắc đến trong chăm sóc chi dưới theo YHCT gồm Túc tam lý, Âm lăng tuyền và Dũng tuyền. Việc lựa chọn huyệt và kỹ thuật tác động nên căn cứ vào thể trạng và biểu hiện của từng người.</p>

      <h2>Một số thảo dược thường được nhắc đến trong Y học cổ truyền</h2>
      <h3>Hoa hòe</h3>
      <p>Hoa hòe là vị thuốc quen thuộc trong YHCT và có chứa rutin. Việc sử dụng cần căn cứ vào mục đích và tình trạng cụ thể.</p>
      <h3>Đương quy</h3>
      <p>Đương quy thường xuất hiện trong các bài thuốc YHCT liên quan đến huyết. Không nên chỉ vì chân nặng mỏi hoặc nổi gân xanh mà tự ý sử dụng kéo dài.</p>
      <h3>Đan sâm</h3>
      <p>Đan sâm là một vị thuốc được sử dụng trong một số bài thuốc YHCT liên quan đến huyết ứ. Người đang sử dụng thuốc điều trị khác cần thận trọng và nên tham khảo người có chuyên môn trước khi dùng.</p>

      <h2>Khi nào người suy giãn tĩnh mạch nên đi khám?</h2>
      <p>Bạn nên chủ động kiểm tra nếu thường xuyên xuất hiện:</p>
      <ul>
        <li>Nặng mỏi chân vào cuối ngày.</li>
        <li>Phù mắt cá hoặc bàn chân tái diễn.</li>
        <li>Tê bì, căng tức chân.</li>
        <li>Chuột rút thường xuyên.</li>
        <li>Tĩnh mạch xanh tím ngày càng rõ.</li>
        <li>Tĩnh mạch nổi ngoằn ngoèo.</li>
        <li>Da cẳng chân thay đổi màu sắc.</li>
        <li>Có vết thương hoặc vết loét lâu lành.</li>
      </ul>
      <div class="article-warning">Đặc biệt, nếu <strong>một chân đột ngột sưng, nóng, đỏ hoặc đau rõ rệt</strong>, không nên tự massage hay chườm nóng mà cần được đánh giá y tế.</div>

      <h2>Chăm sóc suy giãn tĩnh mạch theo YHCT cần phù hợp với từng người</h2>
      <p>Suy giãn tĩnh mạch không chỉ là vấn đề thẩm mỹ do những đường gân xanh xuất hiện dưới da. Dưới góc nhìn YHCT, những biểu hiện như <strong>nặng chân, tê bì, đau tức và phù chi dưới</strong> được xem xét kết hợp với khí huyết, kinh lạc, tạng phủ và thể trạng của từng người.</p>
      <p>Thay vì tự áp dụng một bài thuốc hoặc mẹo dân gian trong thời gian dài, người có triệu chứng thường xuyên nên được thăm khám và đánh giá cụ thể.</p>
      <div class="article-cta"><strong>Đặt lịch thăm khám và tư vấn</strong><p>Tại Phòng Chẩn trị YHCT Phạm Bá Tuân, người bệnh có thể được thăm khám tình trạng, đánh giá các biểu hiện theo YHCT và tư vấn hướng chăm sóc phù hợp.</p><a href="tel:0865666261" class="btn btn-gold"><i class="fa-solid fa-phone"></i> Gọi 0865.666.261</a></div>
    `,
    isDefault: true
  },
  {
    id: 'chan-nang-moi-nen-chuom-nong-hay-lanh',
    title: 'Chân Nặng Mỏi Cuối Ngày Nên Chườm Nóng Hay Chườm Lạnh?',
    category: 'Suy Giãn Tĩnh Mạch',
    categorySlug: 'suy-gian-tinh-mach',
    image: 'images/articles/chan-nang-moi/anh-bia-v2.jpg',
    summary: 'Chân nặng mỏi cuối ngày nên chườm nóng hay chườm lạnh? Tìm hiểu khi nào nên chườm ấm, khi nào có thể chườm mát và những dấu hiệu cần lưu ý.',
    contentHtml: `
      <p class="article-lead">Sau một ngày đứng lâu, ngồi nhiều hoặc vận động liên tục, nhiều người có thể thấy chân nặng mỏi, căng tức, đặc biệt là vùng bắp chân hoặc mắt cá. Chườm nóng hay chườm lạnh là cách chăm sóc tại nhà thường được nghĩ tới, nhưng hai phương pháp không giống nhau và không phải trường hợp nào cũng phù hợp để chườm nóng.</p>

      <h2>Vì sao chân nặng mỏi vào cuối ngày?</h2>
      <p>Cảm giác nặng mỏi chân có thể xuất hiện khi cơ bắp hoạt động nhiều, đứng lâu hoặc duy trì một tư thế trong thời gian dài. Nếu chỉ xuất hiện sau một ngày hoạt động nhiều và cải thiện khi nghỉ ngơi, nguyên nhân có thể là sự mệt mỏi của cơ bắp và chân phải chịu tải lâu.</p>
      <p>Tuy nhiên, nặng mỏi chân cũng có thể là một biểu hiện thường gặp ở người có vấn đề về tĩnh mạch. Trong suy giãn tĩnh mạch, hệ thống van tĩnh mạch hoạt động không hiệu quả có thể làm máu khó trở về tim và dễ ứ đọng ở chi dưới. Người bệnh có thể cảm thấy chân nặng, mỏi, căng tức hoặc phù sau khi đứng lâu.</p>
      <p>Chỉ dựa vào cảm giác nặng mỏi không thể xác định một người có suy giãn tĩnh mạch hay không; cần xem xét thêm các dấu hiệu đi kèm và tình trạng cụ thể.</p>

      <h2>Chân nặng mỏi nên chườm nóng hay chườm lạnh?</h2>
      <p>Không có một lựa chọn duy nhất phù hợp với tất cả trường hợp. Chườm ấm thường phù hợp hơn khi khó chịu liên quan đến căng cứng cơ sau vận động, còn chườm mát có thể tạo cảm giác dễ chịu tạm thời khi vùng chân nóng hoặc khó chịu.</p>
      <div class="article-note"><strong>Lưu ý:</strong> Chườm nóng hoặc lạnh chỉ hỗ trợ giảm khó chịu trong một số trường hợp, không điều trị nguyên nhân gây suy giãn tĩnh mạch.</div>

      <h3>Chườm nóng phù hợp khi nào?</h3>
      <img src="../images/articles/chan-nang-moi/chuom-am.jpg" alt="Chườm ấm giúp thư giãn cơ bắp khi chân nặng mỏi" class="article-content-image">
      <p>Chườm ấm có thể giúp cơ bắp thư giãn và tạo cảm giác dễ chịu khi chân mỏi hoặc căng cứng sau một ngày vận động. Nếu khó chịu chủ yếu giống tình trạng mỏi cơ, có thể dùng khăn ấm hoặc túi chườm với mức nhiệt vừa phải.</p>
      <p>Nên kiểm tra nhiệt độ trước khi đặt lên da và dùng một lớp khăn mỏng để hạn chế tiếp xúc trực tiếp với nguồn nhiệt. Không chườm ở nhiệt độ quá cao hoặc kéo dài khi da bắt đầu đỏ rát, nóng bỏng hay khó chịu.</p>
      <p>Không nên xem chườm nóng là cách “làm tan” hoặc điều trị suy giãn tĩnh mạch. Nhiệt độ cao có thể làm mạch máu giãn ra và khiến cảm giác nặng, nóng hoặc khó chịu rõ hơn. Nếu chân đang sưng, nóng, đỏ hoặc đau mà chưa rõ nguyên nhân, không nên tự ý chườm nóng hay ngâm nước quá nóng.</p>

      <h3>Khi nào có thể chườm lạnh?</h3>
      <img src="../images/articles/chan-nang-moi/chuom-mat.jpg" alt="Chườm mát vùng chân khó chịu" class="article-content-image">
      <p>Chườm mát có thể giúp giảm cảm giác nóng và khó chịu tạm thời ở vùng chân sau một ngày dài. Nếu dùng túi chườm lạnh, nên bọc bằng khăn mềm trước khi tiếp xúc với da; không đặt đá trực tiếp lên da và không chườm quá lâu tại một vị trí.</p>
      <p>Đối với người thường xuyên nặng chân, phù chân hoặc có tĩnh mạch nổi rõ, chườm lạnh chỉ giúp dễ chịu trong thời gian ngắn. Điều quan trọng vẫn là đánh giá nguyên nhân.</p>

      <h2>Nếu chân nặng mỏi do đứng hoặc ngồi lâu thì nên làm gì?</h2>
      <p>Thay đổi tư thế và vận động nhẹ trong ngày có thể hữu ích hơn việc chỉ chờ đến cuối ngày rồi chườm:</p>
      <ul>
        <li>Thay đổi tư thế thường xuyên, tránh đứng hoặc ngồi bất động quá lâu.</li>
        <li>Sau một khoảng thời gian ngồi làm việc, nên đứng dậy và đi lại nhẹ nhàng.</li>
        <li>Co – duỗi cổ chân để vận động nhóm cơ bắp chân.</li>
        <li>Khi nghỉ ngơi, có thể kê chân ở tư thế thoải mái.</li>
        <li>Duy trì hoạt động phù hợp như đi bộ.</li>
        <li>Chủ động tạo những khoảng vận động ngắn trong ngày.</li>
        <li>Hạn chế ngâm chân hoặc tiếp xúc nguồn nhiệt quá nóng trong thời gian dài.</li>
      </ul>

      <h2>Người suy giãn tĩnh mạch có nên chườm nóng không?</h2>
      <p>Nếu đã được chẩn đoán suy giãn tĩnh mạch, không nên coi chườm nóng là phương pháp điều trị. Nhiệt độ cao có thể làm mạch máu giãn ra và khiến một số người cảm thấy chân nóng, nặng hoặc khó chịu hơn.</p>
      <p>Nên hạn chế ngâm chân nước rất nóng, xông nóng hoặc chườm nóng kéo dài. Nếu muốn dùng nhiệt để thư giãn cơ, hãy chọn mức ấm vừa phải và theo dõi phản ứng cơ thể. Khi xuất hiện sưng, nóng, đỏ, đau hoặc triệu chứng bất thường, nên ngừng và tìm kiếm đánh giá y tế.</p>

      <h2>Dưới góc nhìn Y học cổ truyền</h2>
      <img src="../images/articles/chan-nang-moi/anh-bia.png" alt="Chườm nóng hay chườm lạnh dưới góc nhìn Y học cổ truyền" class="article-content-image">
      <p>Trong Y học cổ truyền, tình trạng nặng mỏi hoặc khó chịu ở chân không được đánh giá chỉ dựa trên một triệu chứng riêng lẻ. Thầy thuốc có thể xem xét biểu hiện tại chân kết hợp tình trạng toàn thân, thể trạng và các yếu tố liên quan để đưa ra hướng đánh giá phù hợp.</p>
      <p>Các phương pháp như xoa bóp, ngâm chân hoặc chườm thảo dược có thể được cân nhắc tùy tình trạng cụ thể. Ngâm chân với gừng, ngải cứu hoặc chườm thảo dược có thể tạo cảm giác thư giãn ở một số người, nhưng không thay thế thăm khám khi triệu chứng kéo dài, tái diễn hoặc đi kèm dấu hiệu bất thường.</p>
      <p>Đặc biệt, khi chân đang sưng, nóng, đỏ hoặc đau chưa rõ nguyên nhân, cần thận trọng với việc tự ngâm nước nóng, chườm nóng hoặc xoa bóp mạnh tại nhà.</p>

      <h2>Khi nào nặng mỏi chân cần đi kiểm tra?</h2>
      <p>Nên chủ động thăm khám nếu tình trạng xuất hiện thường xuyên, kéo dài hoặc ngày càng rõ hơn, đặc biệt khi đi kèm:</p>
      <ul>
        <li>Phù chân hoặc phù vùng mắt cá thường xuyên.</li>
        <li>Tĩnh mạch xanh hoặc tím nổi rõ dưới da.</li>
        <li>Tĩnh mạch nổi ngoằn ngoèo và ngày càng nhiều.</li>
        <li>Căng tức hoặc đau chân kéo dài.</li>
        <li>Da vùng cẳng chân có thay đổi bất thường.</li>
        <li>Triệu chứng thường xuyên tăng lên vào cuối ngày.</li>
      </ul>

      <h3>Một chân đột ngột sưng đau cần đặc biệt lưu ý</h3>
      <div class="article-warning">Nếu một chân đột ngột sưng, đau, nóng hoặc đỏ, không nên tự chườm nóng, chườm lạnh hay xoa bóp tại nhà. Những triệu chứng xuất hiện đột ngột ở một bên chân có thể liên quan đến vấn đề cần được đánh giá y tế sớm.</div>

      <h2>Đừng chỉ xử lý cảm giác nặng mỏi</h2>
      <p>Chườm nóng hay chườm lạnh có thể giảm khó chịu trong một số trường hợp nhưng không điều trị nguyên nhân. Chăm sóc đôi chân đúng cách nên bắt đầu từ thay đổi tư thế, duy trì vận động phù hợp và theo dõi dấu hiệu bất thường.</p>
      <p>Nếu chân nặng mỏi thường xuyên tái diễn, đặc biệt khi đi kèm phù, căng tức hoặc tĩnh mạch nổi rõ, người bệnh nên được thăm khám và đánh giá cụ thể.</p>
      <div class="article-cta"><strong>Thăm khám và tư vấn tình trạng suy giãn tĩnh mạch</strong><p>Nếu bạn thường xuyên nặng mỏi, căng tức, phù chân hoặc tĩnh mạch nổi rõ, có thể đến Phòng Chẩn trị YHCT Phạm Bá Tuân để được thăm khám và tư vấn hướng chăm sóc phù hợp.</p><a href="tel:0865666261" class="btn btn-gold"><i class="fa-solid fa-phone"></i> Gọi 0865.666.261</a></div>

      <h2>Câu hỏi thường gặp</h2>
      <h3>Chân nặng mỏi cuối ngày nên chườm nóng hay chườm lạnh?</h3>
      <p>Nếu chân chủ yếu mỏi và căng cơ sau vận động, chườm ấm có thể giúp thư giãn. Nếu chân nóng hoặc khó chịu, chườm mát có thể giảm triệu chứng tạm thời. Nếu chân sưng, nóng, đỏ hoặc đau bất thường, không nên tự lựa chọn cách chườm mà cần tìm hiểu nguyên nhân.</p>
      <h3>Suy giãn tĩnh mạch có nên chườm nóng không?</h3>
      <p>Không nên dùng nhiệt độ quá cao hoặc chườm nóng kéo dài. Nhiệt có thể làm mạch máu giãn ra và khiến cảm giác nóng, nặng chân rõ hơn ở một số người.</p>
      <h3>Đứng lâu khiến chân nặng mỏi phải làm sao?</h3>
      <p>Nên thay đổi tư thế thường xuyên, đi lại nhẹ nhàng, co – duỗi cổ chân và duy trì vận động phù hợp. Nếu thường xuyên tái diễn hoặc xuất hiện phù, tĩnh mạch nổi rõ, nên đi kiểm tra.</p>
      <h3>Khi nào nặng mỏi chân cần đi khám?</h3>
      <p>Nên kiểm tra nếu triệu chứng kéo dài, thường xuyên tái diễn hoặc đi kèm phù chân, tĩnh mạch nổi ngoằn ngoèo, đau hay thay đổi da vùng cẳng chân. Nếu một chân đột ngột sưng, đau, nóng hoặc đỏ, cần được đánh giá y tế sớm.</p>
    `,
    isDefault: true
  },
  {
    id: 'phan-hoi-ba-dung-suy-gian-tinh-mach',
    slug: 'ba-dung-ke-lai-hanh-trinh-dieu-tri-suy-gian-tinh-mach',
    title: 'Bà Dung Kể Lại Hành Trình Điều Trị Suy Giãn Tĩnh Mạch',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: 'https://i.ytimg.com/vi/udN2m06jvTA/hqdefault.jpg',
    summary: 'Bà Dung kể lại hành trình thăm khám, điều trị và những thay đổi bản thân tự ghi nhận trong quá trình theo dõi tình trạng suy giãn tĩnh mạch.',
    content: `Trong video, bà Dung kể lại hành trình thăm khám và điều trị tình trạng suy giãn tĩnh mạch, cùng những thay đổi mà bản thân tự ghi nhận trong quá trình theo dõi sức khỏe.

Nội dung phản ánh trải nghiệm cá nhân của một người bệnh cụ thể. Tình trạng sức khỏe và mức độ thay đổi có thể khác nhau ở mỗi người; người có biểu hiện đau, nặng chân, phù, chuột rút hoặc nổi tĩnh mạch nên được thăm khám và tư vấn phù hợp.`,
    youtubeUrl: 'https://youtu.be/udN2m06jvTA',
    isDefault: true
  },
  {
    id: 'phan-hoi-chu-hoan-suy-gian-tinh-mach',
    slug: 'chu-hoan-chia-se-cam-nhan-ve-suy-gian-tinh-mach',
    title: 'Chú Hoan Chia Sẻ Cảm Nhận Về Suy Giãn Tĩnh Mạch',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/naRVJMEhY3k.jpg',
    summary: 'Chú Hoan chia sẻ cảm nhận cá nhân trong quá trình chăm sóc và theo dõi tình trạng suy giãn tĩnh mạch.',
    content: `Trong video, chú Hoan chia sẻ cảm nhận cá nhân trong quá trình chăm sóc và theo dõi tình trạng suy giãn tĩnh mạch.

Nội dung phản ánh trải nghiệm của một người bệnh cụ thể. Tình trạng sức khỏe và mức độ thay đổi có thể khác nhau ở mỗi người; người có biểu hiện đau, nặng chân, phù, chuột rút hoặc nổi tĩnh mạch nên được thăm khám và tư vấn phù hợp.`,
    youtubeUrl: 'https://youtu.be/naRVJMEhY3k',
    isDefault: true
  },
  {
    id: 'phan-hoi-co-thuy-suy-gian-tinh-mach',
    slug: 'co-thuy-chia-se-cam-nhan-ve-tinh-trang-suy-gian-tinh-mach',
    title: 'Cô Thúy Chia Sẻ Cảm Nhận Về Tình Trạng Suy Giãn Tĩnh Mạch',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: 'https://i.ytimg.com/vi/c_HhJYVMUfY/hqdefault.jpg',
    summary: 'Cô Thúy chia sẻ cảm nhận thực tế của bản thân trong quá trình chăm sóc và theo dõi tình trạng suy giãn tĩnh mạch.',
    content: `Trong video, cô Thúy chia sẻ cảm nhận thực tế của bản thân trong quá trình chăm sóc và theo dõi tình trạng suy giãn tĩnh mạch.

Nội dung phản ánh trải nghiệm cá nhân do người bệnh trực tiếp chia sẻ. Tình trạng sức khỏe và mức độ thay đổi có thể khác nhau ở mỗi người; người có biểu hiện đau, nặng chân, phù, chuột rút hoặc nổi tĩnh mạch nên được thăm khám và tư vấn phù hợp.`,
    youtubeUrl: 'https://youtu.be/c_HhJYVMUfY',
    isDefault: true
  },
  {
    id: 'phan-hoi-co-hoi-suy-gian-tinh-mach',
    slug: 'co-hoi-chia-se-cam-nhan-sau-qua-trinh-dieu-tri-suy-gian-tinh-mach',
    title: 'Cô Hợi Chia Sẻ Cảm Nhận Sau Quá Trình Điều Trị Suy Giãn Tĩnh Mạch',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/vDJ_64R8djI.jpg',
    summary: 'Cô Hợi chia sẻ trải nghiệm cá nhân và những thay đổi tự cảm nhận ở đôi chân trong quá trình chăm sóc suy giãn tĩnh mạch.',
    content: `Trong video, cô Hợi chia sẻ trải nghiệm thực tế của bản thân trong quá trình điều trị và chăm sóc tình trạng suy giãn tĩnh mạch tại Phòng Chẩn trị YHCT Phạm Bá Tuân.

Cô kể lại cảm nhận cá nhân về tình trạng nặng chân và những thay đổi tự ghi nhận trong quá trình theo dõi sức khỏe. Đây là câu chuyện của một người bệnh cụ thể; kết quả có thể khác nhau tùy tình trạng và cơ địa của mỗi người.`,
    youtubeUrl: 'https://youtu.be/vDJ_64R8djI',
    isDefault: true
  },
  {
    id: 'phan-hoi-co-thu-duy-tien-suy-gian-tinh-mach',
    slug: 'co-thu-duy-tien-ha-nam-chia-se-tham-kham-suy-gian-tinh-mach',
    title: 'Cô Thu (Duy Tiên, Hà Nam) Chia Sẻ Hành Trình Thăm Khám Suy Giãn Tĩnh Mạch',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/VrLosx950RU.jpg',
    summary: 'Cô Thu tại Duy Tiên, Hà Nam chia sẻ trải nghiệm cá nhân trong quá trình thăm khám và theo dõi tình trạng xương khớp kết hợp suy giãn tĩnh mạch.',
    content: `Cô Thu tại Duy Tiên, Hà Nam chia sẻ trải nghiệm cá nhân trong quá trình thăm khám và theo dõi đồng thời tình trạng xương khớp và suy giãn tĩnh mạch tại Phòng Chẩn trị YHCT Phạm Bá Tuân.

Video ghi lại trực tiếp cảm nhận của cô về quá trình được tư vấn, chăm sóc và theo dõi tại phòng khám. Đây là câu chuyện của một người bệnh cụ thể; trải nghiệm và mức độ thay đổi có thể khác nhau ở mỗi người.`,
    youtubeUrl: 'https://youtu.be/VrLosx950RU',
    isDefault: true
  },
  {
    id: 'phan-hoi-bac-khoi-suy-gian-tinh-mach',
    slug: 'bac-khoi-chia-se-trai-nghiem-thuc-te-suy-gian-tinh-mach',
    title: 'Bác Khôi Chia Sẻ Trải Nghiệm Thực Tế Khi Chăm Sóc Suy Giãn Tĩnh Mạch',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/PBk4HmkHk8Y.jpg',
    summary: 'Bác Khôi trực tiếp chia sẻ trải nghiệm cá nhân trong quá trình quan tâm, thăm khám và chăm sóc tình trạng suy giãn tĩnh mạch.',
    content: `Trong video, bác Khôi trực tiếp chia sẻ trải nghiệm thực tế của bản thân trong quá trình quan tâm, thăm khám và chăm sóc tình trạng suy giãn tĩnh mạch tại Phòng Chẩn trị YHCT Phạm Bá Tuân.

Nội dung phản ánh cảm nhận cá nhân do người bệnh tự thuật. Tình trạng sức khỏe và mức độ thay đổi có thể khác nhau ở mỗi người; người có biểu hiện đau, nặng chân, phù, chuột rút hoặc nổi tĩnh mạch nên được thăm khám và tư vấn phù hợp.`,
    youtubeUrl: 'https://youtu.be/PBk4HmkHk8Y',
    isDefault: true
  },
  {
    id: 'phan-hoi-bac-phan-ha-nam-suy-gian-tinh-mach-sau',
    slug: 'bac-phan-ha-nam-chia-se-suy-gian-tinh-mach-sau',
    title: 'Bác Phấn (67 Tuổi, Hà Nam) Chia Sẻ Về Suy Giãn Tĩnh Mạch Sâu',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/oMpv6Oz0GbM.jpg',
    summary: 'Bác Phấn, 67 tuổi tại Hà Nam, kể lại những khó khăn do tình trạng đau nhức, co cứng và căng tức chân ảnh hưởng đến sinh hoạt.',
    content: `Bác Phấn, 67 tuổi tại Hà Nam, kể lại trải nghiệm cá nhân khi tình trạng đau nhức, co cứng và căng tức chân ảnh hưởng đến việc đi lại và sinh hoạt hằng ngày.

Trong video, bác chia sẻ quá trình tìm hiểu, thăm khám và theo dõi sức khỏe tại Phòng Chẩn trị YHCT Phạm Bá Tuân, cùng những thay đổi do bản thân tự cảm nhận trong thời gian chăm sóc.`,
    youtubeUrl: 'https://youtu.be/oMpv6Oz0GbM',
    isDefault: true
  },
  {
    id: 'phan-hoi-do-thi-hoa-gia-lai-suy-gian-tinh-mach',
    slug: 'chi-do-thi-hoa-gia-lai-chia-se-suy-gian-tinh-mach',
    title: 'Chị Đỗ Thị Hòa (51 Tuổi, Gia Lai) Chia Sẻ Về Suy Giãn Tĩnh Mạch',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/logo-pham-ba-tuan.png',
    summary: 'Chị Đỗ Thị Hòa tại Gia Lai chia sẻ trải nghiệm chăm sóc tình trạng chân sưng, đau nhức, tê và khó khăn khi đi lại.',
    content: `Chị Đỗ Thị Hòa, 51 tuổi tại Gia Lai, chia sẻ rằng tình trạng chân sưng, đau nhức, tê và khó khăn khi đi lại đã ảnh hưởng đến sinh hoạt thường ngày.

Theo lời chị, sau quá trình thăm khám và chăm sóc tại Phòng Chẩn trị YHCT Phạm Bá Tuân, chị tự nhận thấy các biểu hiện dần thay đổi và việc đi lại thuận tiện hơn. Nội dung này phản ánh trải nghiệm cá nhân do chị chia sẻ.`,
    isDefault: true
  },
  {
    id: 'phan-hoi-pham-viet-thanh-ho-tro-the-trang',
    slug: 'bac-pham-viet-thanh-chia-se-ho-tro-the-trang-sau-dieu-tri-k-phoi',
    title: 'Bác Phạm Viết Thành Chia Sẻ Quá Trình Hỗ Trợ Thể Trạng Sau Điều Trị K Phổi',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'ho-tro-nguoi-benh-u',
    image: '/images/video-thumbnails/ZAiXaWDun9Q.jpg',
    summary: 'Bác Phạm Viết Thành kể lại trải nghiệm cá nhân trong quá trình chăm sóc và hỗ trợ thể trạng sau điều trị K phổi.',
    content: `Bác Phạm Viết Thành kể lại trải nghiệm cá nhân khi tìm đến chương trình chăm sóc và hỗ trợ thể trạng sau điều trị K phổi tại Phòng Chẩn trị YHCT Phạm Bá Tuân.

Những thay đổi được nêu trong video là cảm nhận do người bệnh tự thuật, không phải kết luận về hiệu quả điều trị và không thay thế việc theo dõi chuyên khoa ung bướu.`,
    youtubeUrl: 'https://youtu.be/ZAiXaWDun9Q',
    isDefault: true
  },
  {
    id: 'phan-hoi-chi-van-hanh-trinh-tim-con',
    slug: 'chi-van-chia-se-cam-nhan-va-hy-vong-tren-hanh-trinh-tim-con',
    title: 'Chị Vân Chia Sẻ Cảm Nhận Và Hy Vọng Trên Hành Trình Tìm Con',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'hiem-muon',
    image: '/images/video-thumbnails/ovApYuw0-5Y.jpg',
    summary: 'Chị Vân chia sẻ cảm nhận cá nhân và những hy vọng của mình trong hành trình tìm con.',
    content: `Trong video, chị Vân chia sẻ cảm nhận cá nhân và những hy vọng của mình trong hành trình tìm con.

Đây là trải nghiệm cá nhân do chị trực tiếp chia sẻ. Nguyên nhân hiếm muộn và hướng chăm sóc cần được thăm khám, đánh giá và tư vấn riêng cho từng trường hợp bởi người hành nghề phù hợp.`,
    youtubeUrl: 'https://youtu.be/ovApYuw0-5Y?si=STcaS1EG68p7F76W',
    isDefault: true
  },
  {
    id: 'phan-hoi-hai-chi-em-thanh-hoa-hiem-muon',
    slug: 'hai-chi-em-thanh-hoa-chia-se-hanh-trinh-hiem-muon',
    title: 'Hai Chị Em Tại Thanh Hóa Chia Sẻ Hành Trình Hiếm Muộn',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'hiem-muon',
    image: '/images/video-thumbnails/xk1sB-nDe2I.jpg',
    summary: 'Hai chị em tại Thanh Hóa kể lại trải nghiệm trong hành trình tìm con và những vấn đề sức khỏe từng được thông báo.',
    content: `Trong video, hai chị em tại Thanh Hóa kể lại trải nghiệm thực tế trong hành trình tìm con. Theo lời chia sẻ, cả hai từng gặp tình trạng liên quan đến tắc vòi trứng; một trường hợp kèm dính buồng tử cung.

Video ghi lại hành trình thăm khám, chăm sóc sức khỏe và niềm vui khi hai chị đón con. Đây là trải nghiệm cá nhân do người tham gia trực tiếp chia sẻ; nguyên nhân hiếm muộn, hướng chăm sóc và kết quả có thể khác nhau ở mỗi người.`,
    youtubeUrl: 'https://youtu.be/xk1sB-nDe2I',
    isDefault: true
  },
  {
    id: 'phan-hoi-chi-yen-hanh-trinh-tim-con',
    slug: 'chi-yen-chia-se-nhung-kho-khan-trong-hanh-trinh-tim-con',
    title: 'Chị Yến Chia Sẻ Những Khó Khăn Trong Hành Trình Tìm Con',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'hiem-muon',
    image: '/images/video-thumbnails/Nw2WBJ7wLgw.jpg',
    summary: 'Chị Yến chia sẻ những khó khăn và áp lực từ gia đình trong hành trình tìm con.',
    content: `Trong video, chị Yến chia sẻ những khó khăn và áp lực từ gia đình trong hành trình tìm con.

Đây là trải nghiệm cá nhân do chị trực tiếp chia sẻ. Nguyên nhân hiếm muộn và hướng chăm sóc cần được đánh giá riêng cho từng trường hợp bởi người hành nghề phù hợp.`,
    youtubeUrl: 'https://youtu.be/Nw2WBJ7wLgw',
    isDefault: true
  },
  {
    id: 'phan-hoi-chi-hoa-thai-nguyen-hiem-muon',
    slug: 'chi-hoa-thai-nguyen-chia-se-hanh-trinh-sau-4-nam-hiem-muon',
    title: 'Chị Hoa (Thái Nguyên) Chia Sẻ Hành Trình Sau 4 Năm Hiếm Muộn',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'hiem-muon',
    image: '/images/video-thumbnails/a-jSbPSmweQ.jpg',
    summary: 'Chị Hoa tại Thái Nguyên kể lại hành trình mong con, chăm sóc sức khỏe và trải nghiệm cá nhân sau bốn năm hiếm muộn.',
    content: `Trong video, chị Hoa tại Thái Nguyên kể lại thời gian mong con, việc từng được thông báo tắc hai bên vòi trứng và hành trình chăm sóc sức khỏe trước khi có em bé.

Đây là trải nghiệm cá nhân do chị trực tiếp chia sẻ. Nguyên nhân hiếm muộn và hướng chăm sóc cần được đánh giá riêng cho từng trường hợp bởi người hành nghề phù hợp.`,
    youtubeUrl: 'https://youtu.be/a-jSbPSmweQ',
    isDefault: true
  },
  {
    id: 'phan-hoi-anh-phu-quynh-khanh-hoa-phuc-hoi-van-dong',
    slug: 'anh-phu-quynh-khanh-hoa-chia-se-phuc-hoi-van-dong-sau-tai-bien',
    title: 'Anh Phú Quỳnh (Khánh Hòa) Chia Sẻ Quá Trình Phục Hồi Vận Động Sau Tai Biến',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'phuc-hoi-van-dong',
    image: '/images/logo-pham-ba-tuan.png',
    summary: 'Anh Phú Quỳnh tại Khánh Hòa chia sẻ trải nghiệm cá nhân trong quá trình tập luyện và theo dõi phục hồi vận động sau tai biến.',
    content: `Anh Phú Quỳnh tại Khánh Hòa chia sẻ tình trạng yếu nửa người và khó khăn trong sinh hoạt sau tai biến, khi nhiều hoạt động hằng ngày cần người thân hỗ trợ.

Theo lời anh, trong quá trình chăm sóc kết hợp tập luyện phục hồi vận động, anh tự ghi nhận những thay đổi về cảm giác và khả năng cử động. Phục hồi sau tai biến cần được theo dõi theo chỉ định chuyên môn và kết quả có thể khác nhau ở mỗi người.`,
    isDefault: true
  },
  {
    id: 'phan-hoi-vi-manh-dung-suy-gian-tinh-mach-sau',
    title: 'Bác Vi Mạnh Dũng (Bắc Giang) Chia Sẻ Hành Trình Vượt Qua Suy Giãn Tĩnh Mạch Sâu & Huyết Khối',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/YW_2BND4bAQ.jpg',
    summary: 'Bác Vi Mạnh Dũng (72 tuổi, Bắc Giang) chia sẻ về hành trình 7 năm bị suy giãn tĩnh mạch sâu hành hạ và sự phục hồi sau điều trị.',
    content: `Trong video, Bác Vi Mạnh Dũng (72 tuổi, Bắc Giang) chia sẻ về hành trình 7 năm bị suy giãn tĩnh mạch sâu hành hạ. Sau khi điều trị, chân bác đã hết sưng phù, không còn lạnh, dứt hẳn các cơn chuột rút đêm và đi lại nhẹ nhàng hơn.

Video ghi lại cảm nhận trực tiếp của người bệnh về quá trình thăm khám và chăm sóc sức khỏe tại Phòng Chẩn trị YHCT Phạm Bá Tuân.`,
    youtubeUrl: 'https://youtu.be/YW_2BND4bAQ',
    isDefault: true
  },
  {
    id: 'phan-hoi-pham-thi-uyen-suy-gian-tinh-mach',
    title: 'Cô Phạm Thị Uyên (Thái Bình) Chia Sẻ Hành Trình Cải Thiện Suy Giãn Tĩnh Mạch',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/Nep0B4HqH8o.jpg',
    summary: 'Cô Phạm Thị Uyên tại Thái Bình chia sẻ trải nghiệm chăm sóc sức khỏe và những thay đổi của đôi chân trong quá trình sử dụng Cao Tuần Mạch Linh.',
    content: `Trong video, cô Phạm Thị Uyên tại Thái Bình chia sẻ câu chuyện thực tế của mình trong quá trình chăm sóc tình trạng suy giãn tĩnh mạch.

Theo lời chia sẻ của cô Uyên, những biểu hiện ở chân đã ảnh hưởng đến sinh hoạt hằng ngày và khiến cô quan tâm hơn đến việc theo dõi sức khỏe tuần hoàn. Sau khi tìm hiểu, cô lựa chọn sử dụng Cao Tuần Mạch Linh và tuân thủ hướng dẫn trong quá trình sử dụng.

Video ghi lại cảm nhận trực tiếp của cô Uyên về những thay đổi mà bản thân nhận thấy. Đây là trải nghiệm cá nhân của người sử dụng, giúp những người đang quan tâm đến suy giãn tĩnh mạch có thêm nguồn thông tin tham khảo.

Phòng Chẩn trị Y học Cổ truyền Phạm Bá Tuân khuyến nghị người có biểu hiện đau, nặng chân, phù, chuột rút hoặc nổi tĩnh mạch nên được thăm khám để xác định tình trạng cụ thể và nhận tư vấn phù hợp. Hiệu quả chăm sóc có thể khác nhau tùy cơ địa, mức độ bệnh và quá trình tuân thủ của mỗi người.`,
    youtubeUrl: 'https://youtu.be/Nep0B4HqH8o?si=j_5nlRRPmp3ajik4',
    isDefault: true
  },
  {
    id: 'phan-hoi-pham-thi-lieu-suy-gian-tinh-mach',
    title: 'Cô Phạm Thị Liễu (Hải Phòng) Chia Sẻ Trải Nghiệm Với Cao Tuần Mạch Linh',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/zEXE40EyIUQ.jpg',
    summary: 'Cô Phạm Thị Liễu tại Hải Phòng chia sẻ trải nghiệm cá nhân trong quá trình chăm sóc tình trạng suy giãn tĩnh mạch với Cao Tuần Mạch Linh.',
    content: `Trong video, cô Phạm Thị Liễu tại Hải Phòng chia sẻ về tình trạng suy giãn tĩnh mạch và những ảnh hưởng của các biểu hiện ở chân đối với sinh hoạt thường ngày.

Cô Liễu kể lại quá trình tìm hiểu và sử dụng Cao Tuần Mạch Linh, đồng thời chia sẻ những thay đổi mà bản thân cảm nhận được trong thời gian chăm sóc sức khỏe.

Đây là trải nghiệm cá nhân được cô Liễu chia sẻ trực tiếp. Người có biểu hiện đau, nặng chân, phù, chuột rút hoặc nổi tĩnh mạch nên thăm khám để được đánh giá tình trạng và tư vấn phù hợp. Hiệu quả có thể khác nhau tùy cơ địa và mức độ bệnh của mỗi người.`,
    youtubeUrl: 'https://youtu.be/zEXE40EyIUQ?si=1kKRPXpbTz0PgRAP',
    isDefault: true
  },
  {
    id: 'phan-hoi-thich-dam-sen-suy-gian-tinh-mach',
    title: 'Thầy Thích Đàm Sen (Chùa Thiên Phúc, Thái Bình) Chia Sẻ Về Suy Giãn Tĩnh Mạch',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/JCM9sD2S6gk.jpg',
    summary: 'Thầy Thích Đàm Sen tại chùa Thiên Phúc, Thái Bình chia sẻ trải nghiệm chăm sóc suy giãn tĩnh mạch và quá trình sử dụng Cao Tuần Mạch Linh.',
    content: `Video ghi lại chia sẻ của thầy Thích Đàm Sen tại chùa Thiên Phúc, Thái Bình về tình trạng suy giãn tĩnh mạch và quá trình chăm sóc sức khỏe của bản thân.

Thầy chia sẻ những khó khăn gặp phải trong sinh hoạt, lý do lựa chọn Cao Tuần Mạch Linh và những thay đổi được bản thân ghi nhận trong quá trình sử dụng.

Nội dung video là cảm nhận thực tế của người sử dụng, được đăng tải nhằm cung cấp thêm thông tin tham khảo. Mỗi trường hợp cần được thăm khám và tư vấn riêng; kết quả có thể khác nhau tùy tình trạng sức khỏe và quá trình tuân thủ.`,
    youtubeUrl: 'https://youtu.be/JCM9sD2S6gk?si=6adlk38nMjjoJFvA',
    isDefault: true
  },
  {
    id: 'phan-hoi-nsnd-lan-huong-cao-tuan-mach-linh',
    title: 'NSND Lan Hương Chia Sẻ Lý Do Lựa Chọn Cao Tuần Mạch Linh',
    category: 'Chia Sẻ Người Bệnh',
    categorySlug: 'cau-chuyen-benh-nhan',
    feedbackCategory: 'suy-gian-tinh-mach',
    image: '/images/video-thumbnails/EFlUTz0b1y0.jpg',
    summary: 'NSND Lan Hương chia sẻ những yếu tố khiến bà quan tâm và lựa chọn Cao Tuần Mạch Linh trong quá trình chăm sóc sức khỏe đôi chân.',
    content: `Trong video, NSND Lan Hương chia sẻ sự quan tâm của mình đối với việc chăm sóc sức khỏe tuần hoàn và lý do lựa chọn Cao Tuần Mạch Linh.

Những chia sẻ trong video giúp người xem hiểu thêm về góc nhìn của người sử dụng khi tìm hiểu sản phẩm, cách duy trì thói quen chăm sóc đôi chân và theo dõi những thay đổi của cơ thể.

Đây là chia sẻ mang tính trải nghiệm cá nhân, không thay thế cho chẩn đoán hoặc hướng dẫn điều trị. Người có dấu hiệu bất thường ở tĩnh mạch nên đến cơ sở y tế để được thăm khám và tư vấn phù hợp.`,
    youtubeUrl: 'https://youtu.be/EFlUTz0b1y0',
    isDefault: true
  },
  {
    id: 'post-1',
    slug: '5-huyet-vang-giam-dau-co-vai-gay-va-cot-song-ngay-tai-nha-chi-voi-10-phut-moi-ngay',
    title: '5 Huyệt Thường Được Nhắc Đến Khi Chăm Sóc Cổ Vai Gáy Tại Nhà',
    category: 'Cơ Xương Khớp',
    categorySlug: 'co-xuong-khop',
    image: 'images/articles/5-huyet-vang-co-vai-gay/anh-bia-v2.jpg',
    summary: 'Giới thiệu vị trí tham khảo của các huyệt Phong Trì, Kiên Tỉnh, Hợp Cốc cùng những nguyên tắc an toàn khi tự chăm sóc cổ vai gáy.',
    contentHtml: `
      <p class="article-lead">Đau cổ vai gáy, căng cứng vùng cổ hoặc nặng mỏi hai vai là tình trạng thường gặp ở người ngồi máy tính lâu, sử dụng điện thoại nhiều hoặc thường xuyên duy trì một tư thế. Trong Y học cổ truyền, <strong>bấm huyệt cổ vai gáy</strong> là một phương pháp không dùng thuốc thường được sử dụng nhằm hỗ trợ thư giãn cơ và giảm cảm giác đau mỏi.</p>
      <p>Vậy đau cổ vai gáy bấm huyệt nào? Dưới đây là 5 huyệt thường được sử dụng và những lưu ý quan trọng khi tự chăm sóc tại nhà.</p>

      <h2>Tại sao ngồi nhiều dễ đau cổ vai gáy?</h2>
      <p>Khi làm việc trước máy tính, lái xe hoặc cúi đầu sử dụng điện thoại trong thời gian dài, các nhóm cơ vùng cổ và vai phải duy trì một tư thế liên tục.</p>
      <p>Tình trạng này có thể khiến bạn:</p>
      <ul>
        <li>Căng cứng vùng gáy.</li>
        <li>Nặng và mỏi hai vai.</li>
        <li>Khó chịu khi quay hoặc cúi cổ.</li>
        <li>Đau vùng cổ sau một ngày làm việc.</li>
        <li>Cảm thấy phải xoa bóp vai gáy mới dễ chịu.</li>
      </ul>
      <p>Đau cổ vai gáy không phải lúc nào cũng đơn thuần do căng cơ. Một số trường hợp có thể liên quan đến chấn thương, thoái hóa cột sống cổ, kích thích rễ thần kinh hoặc vấn đề khác. Nếu đau kéo dài hoặc kèm <strong>tê tay, yếu tay, đau lan từ cổ xuống cánh tay</strong>, nên chủ động thăm khám để xác định nguyên nhân.</p>

      <h2>Bấm huyệt cổ vai gáy có tác dụng gì?</h2>
      <p>Theo Y học cổ truyền, bấm huyệt sử dụng lực từ ngón tay hoặc bàn tay tác động lên các huyệt vị và vùng mô mềm nhất định. Khi được thực hiện phù hợp, phương pháp này có thể hỗ trợ:</p>
      <ul>
        <li>Thư giãn vùng cơ đang căng cứng.</li>
        <li>Giảm cảm giác nặng và mỏi vùng cổ vai.</li>
        <li>Tạo cảm giác dễ chịu sau thời gian làm việc kéo dài.</li>
        <li>Hỗ trợ vận động vùng cổ vai gáy thoải mái hơn ở một số trường hợp.</li>
      </ul>
      <div class="article-note"><strong>Lưu ý:</strong> Bấm huyệt nên được xem là phương pháp hỗ trợ, không thay thế việc chẩn đoán và điều trị nguyên nhân gây đau.</div>

      <h2>5 huyệt thường được sử dụng khi chăm sóc cổ vai gáy</h2>

      <h3>1. Huyệt Phong Trì – vùng sau gáy</h3>
      <img src="../images/articles/bam-huyet-co-vai-gay/phong-tri.webp" alt="Vị trí huyệt Phong Trì vùng sau gáy" class="article-content-image article-acupoint-image">
      <p><strong>Vị trí:</strong> Huyệt Phong Trì nằm ở vùng lõm phía sau gáy, gần chân tóc và ở hai bên vùng cơ cổ. Đây là huyệt thường được nhắc đến khi chăm sóc các vấn đề liên quan đến vùng đầu, cổ và gáy.</p>
      <p><strong>Cách tác động:</strong> Dùng đầu ngón tay day nhẹ theo chuyển động tròn. Lực vừa phải, tạo cảm giác căng tức dễ chịu nhưng không gây đau nhói.</p>
      <p><strong>Lưu ý:</strong> Không cố ấn thật sâu và tránh tác động mạnh vào phía trước hoặc hai bên cổ.</p>

      <h3>2. Huyệt Kiên Tỉnh – vùng vai</h3>
      <img src="../images/articles/bam-huyet-co-vai-gay/kien-tinh.jpg" alt="Vị trí huyệt Kiên Tỉnh vùng vai" class="article-content-image article-acupoint-image">
      <p><strong>Vị trí:</strong> Huyệt nằm ở vùng cơ vai, nơi nhiều người thường cảm thấy căng cứng sau khi ngồi làm việc lâu. Đây cũng là khu vực chúng ta thường vô thức đưa tay lên xoa khi mỏi vai.</p>
      <p><strong>Cách tác động:</strong> Day nhẹ vùng cơ quanh huyệt bằng ngón tay, đồng thời thả lỏng hai vai và hít thở chậm. Nếu vai đang sưng, bầm tím hoặc đau dữ dội sau chấn thương, không nên tự day ấn.</p>

      <h3>3. Huyệt Hợp Cốc – vùng bàn tay</h3>
      <img src="../images/articles/bam-huyet-co-vai-gay/hop-coc.jpg" alt="Vị trí huyệt Hợp Cốc ở bàn tay" class="article-content-image article-acupoint-image">
      <p><strong>Vị trí:</strong> Huyệt Hợp Cốc nằm ở vùng giữa ngón cái và ngón trỏ. Khi tự chăm sóc, có thể dùng ngón cái của tay đối diện tác động với lực vừa phải.</p>
      <p>Không cần bấm đến mức đau. Cảm giác đau nhiều không đồng nghĩa với hiệu quả tốt hơn.</p>
      <div class="article-warning"><strong>Lưu ý:</strong> Phụ nữ mang thai không nên tự ý tác động huyệt Hợp Cốc khi chưa được người có chuyên môn hướng dẫn.</div>

      <h3>4. Huyệt Kiên Ngoại Du – vùng lưng trên</h3>
      <img src="../images/articles/bam-huyet-co-vai-gay/kien-ngoai-du.jpg" alt="Vị trí huyệt Kiên Ngoại Du vùng lưng trên" class="article-content-image article-acupoint-image">
      <p>Huyệt Kiên Ngoại Du nằm ở vùng lưng trên, phía trong khu vực bả vai. Đây là vùng cơ dễ chịu áp lực khi ngồi lâu hoặc duy trì tư thế không phù hợp.</p>
      <p>Do huyệt nằm phía sau lưng và tương đối khó tự xác định chính xác, <strong>không nên cố tìm bằng cách ấn mạnh quanh bả vai</strong>. Nếu cần tác động huyệt này, nên được thầy thuốc hoặc người có chuyên môn hướng dẫn trực tiếp.</p>

      <h3>5. Huyệt Đại Chùy – vùng giao giữa cổ và lưng</h3>
      <img src="../images/articles/bam-huyet-co-vai-gay/dai-chuy.jpg" alt="Vị trí huyệt Đại Chùy tại vùng giao giữa cổ và lưng" class="article-content-image article-acupoint-image">
      <p>Huyệt Đại Chùy nằm tại khu vực giao giữa cổ và phần lưng trên. Trong Y học cổ truyền, đây là vị trí thường được nhắc đến khi chăm sóc vùng cổ gáy.</p>
      <p>Do nằm gần cột sống cổ, thao tác tại đây cần nhẹ nhàng. <strong>Không dùng khuỷu tay, dụng cụ cứng hoặc lực mạnh tác động trực tiếp lên đốt sống.</strong></p>

      <h2>Cách bấm huyệt cổ vai gáy tại nhà trong khoảng 10 phút</h2>
      <div class="article-note"><strong>Nguyên tắc:</strong> Nhẹ – Chậm – Đúng vị trí – Không cố chịu đau.</div>
      <h3>Bước 1: Thả lỏng</h3>
      <p>Ngồi ở tư thế thoải mái, giữ lưng tương đối thẳng và thả lỏng hai vai. Hít vào chậm và thở ra từ từ.</p>
      <h3>Bước 2: Làm ấm cổ vai gáy</h3>
      <p>Dùng hai bàn tay xoa nhẹ vùng vai và gáy khoảng 1–2 phút. Không bóp hoặc vặn cổ mạnh.</p>
      <h3>Bước 3: Tác động những huyệt dễ tiếp cận</h3>
      <p>Có thể ưu tiên các vị trí dễ tiếp cận hơn theo thứ tự <strong>Phong Trì → Kiên Tỉnh → Hợp Cốc</strong>. Day nhẹ từng vùng trong thời gian ngắn rồi chuyển sang vị trí tiếp theo. Nếu xuất hiện đau nhói, chóng mặt, buồn nôn hoặc cảm giác bất thường, hãy dừng lại.</p>
      <h3>Bước 4: Vận động cổ nhẹ nhàng</h3>
      <p>Sau khi thư giãn, có thể cúi, ngẩng và xoay cổ nhẹ trong phạm vi cảm thấy thoải mái. Không cố bẻ hoặc vặn cổ để tạo tiếng “rắc”.</p>

      <h2>4 sai lầm khi tự bấm huyệt cổ vai gáy</h2>
      <h3>Bấm càng đau càng tốt</h3>
      <p>Bấm huyệt không đồng nghĩa với việc phải chịu đau. Nếu đau nhói hoặc đau tăng lên khi tác động, nên giảm lực hoặc dừng lại.</p>
      <h3>Bẻ cổ sau khi bấm huyệt</h3>
      <p>Không nên tự xoay hoặc bẻ mạnh vùng cổ, đặc biệt khi đang đau hoặc chưa xác định được nguyên nhân.</p>
      <h3>Bấm vào vùng đang chấn thương</h3>
      <p>Không tự day ấn nếu vùng cổ hoặc vai đang sưng, bầm tím hay đau dữ dội sau va chạm.</p>
      <h3>Ngày nào cũng bấm nhưng không tìm nguyên nhân</h3>
      <p>Nếu ngày nào cũng phải xoa bóp hoặc bấm huyệt mới dễ chịu nhưng sau đó cơn đau lại xuất hiện, vấn đề có thể không còn đơn thuần là mỏi cơ. Điều quan trọng hơn là xác định nguyên nhân.</p>

      <h2>Đau cổ vai gáy khi nào cần đi khám?</h2>
      <p>Nên chủ động kiểm tra nếu:</p>
      <ul>
        <li>Đau kéo dài hoặc ngày càng tăng.</li>
        <li>Đau tái phát thường xuyên.</li>
        <li>Đau từ cổ lan xuống vai hoặc cánh tay.</li>
        <li>Tê hoặc châm chích ở tay.</li>
        <li>Tay yếu hoặc khả năng cầm nắm giảm.</li>
        <li>Đau xuất hiện sau tai nạn, ngã hoặc chấn thương.</li>
      </ul>
      <div class="article-warning">Nếu đau cổ xuất hiện đột ngột kèm yếu liệt, khó nói, khó đi lại, đau đầu dữ dội hoặc biểu hiện thần kinh bất thường, cần được đánh giá y tế khẩn cấp thay vì tiếp tục tự bấm huyệt.</div>

      <h2>Đau cổ vai gáy dưới góc nhìn Y học cổ truyền</h2>
      <p>Dưới góc nhìn Y học cổ truyền, đau và hạn chế vận động vùng cổ vai gáy được xem xét dựa trên tổng thể biểu hiện, thể trạng và tình trạng của từng người. Hai người cùng đau một vị trí chưa chắc được áp dụng một phương pháp giống nhau.</p>
      <p>Sau khi thăm khám và biện chứng, các phương pháp như <strong>châm cứu, bấm huyệt, xoa bóp hoặc cứu ngải</strong> có thể được cân nhắc tùy trường hợp. Việc lựa chọn huyệt và cách tác động cần phù hợp với tình trạng cụ thể thay vì áp dụng một “công thức 5 huyệt” cho tất cả mọi người.</p>

      <h2>10 phút bấm huyệt mỗi ngày có hết đau cổ vai gáy không?</h2>
      <p><strong>Không thể khẳng định như vậy.</strong> Khoảng 10 phút thư giãn, vận động nhẹ và chăm sóc vùng cổ vai gáy có thể giúp một số người cảm thấy dễ chịu hơn, nhưng không thay thế việc điều trị nguyên nhân.</p>
      <p>Nếu đau liên quan đến thoái hóa, chấn thương, chèn ép thần kinh hoặc bệnh lý khác, cần được đánh giá và có hướng xử trí phù hợp.</p>

      <h2>Câu hỏi thường gặp</h2>
      <h3>Bấm huyệt có hết đau cổ vai gáy không?</h3>
      <p>Bấm huyệt có thể hỗ trợ thư giãn và giảm cảm giác đau mỏi ở một số người, nhưng không đảm bảo loại bỏ cơn đau trong mọi trường hợp.</p>
      <h3>Đau cổ vai gáy bấm huyệt nào?</h3>
      <p>Một số huyệt thường được nhắc đến gồm Phong Trì, Kiên Tỉnh, Hợp Cốc, Kiên Ngoại Du và Đại Chùy. Việc lựa chọn huyệt nên tùy theo tình trạng và tốt nhất được người có chuyên môn hướng dẫn.</p>
      <h3>Có thể tự bấm huyệt cổ vai gáy ở nhà không?</h3>
      <p>Có thể tác động nhẹ vào một số vị trí dễ tiếp cận khi đã biết cách xác định. Tuy nhiên, không nên dùng lực mạnh hoặc cố ấn sâu vào vùng cổ.</p>
      <h3>Ngồi máy tính nhiều bị đau cổ vai gáy phải làm sao?</h3>
      <p>Ngoài việc thư giãn vùng cơ, nên điều chỉnh vị trí màn hình, tư thế ngồi, tránh giữ cổ ở một tư thế quá lâu và đứng dậy vận động định kỳ.</p>

      <h2>Đừng chỉ “bấm cho hết đau”</h2>
      <p>Bấm huyệt có thể là một phương pháp hỗ trợ chăm sóc cổ vai gáy, nhưng <strong>đau tái diễn chính là điều cần được quan tâm</strong>. Nếu thường xuyên đau cổ vai gáy, cứng cổ hoặc đau lan xuống vai hay cánh tay, nên thăm khám thay vì liên tục tự xử lý triệu chứng tại nhà.</p>
      <div class="article-cta"><strong>Thăm khám và tư vấn tình trạng cổ vai gáy</strong><p>Phòng Chẩn trị YHCT Phạm Bá Tuân thực hiện thăm khám và tư vấn theo Y học cổ truyền, từ đó cân nhắc phương pháp chăm sóc phù hợp với tình trạng cụ thể của từng người.</p><a href="tel:0865666261" class="btn btn-gold"><i class="fa-solid fa-phone"></i> Gọi 0865.666.261</a></div>
    `,
    isDefault: true
  },
  {
    id: 'post-2',
    title: 'Chân Nổi Gân Xanh Có Nên Chườm Ngải Cứu Rang Muối?',
    category: 'Mẹo Dân Gian',
    categorySlug: 'suy-gian-tinh-mach',
    image: 'images/chuyen-khoa-suy-gian-tinh-mach-v2.jpg',
    summary: 'Chân nổi gân xanh có nên chườm ngải cứu rang muối? Tìm hiểu cách chườm đúng, thời gian thực hiện và những trường hợp không nên chườm nóng.',
    contentHtml: `
      <p>Chân nổi gân xanh kèm <strong>nặng mỏi, căng tức vào cuối ngày</strong> khiến nhiều người tìm đến các mẹo dân gian như chườm ngải cứu rang muối. Đây là cách chăm sóc quen thuộc, sử dụng hơi ấm từ ngải cứu và muối rang để tạo cảm giác thư giãn.</p>
      <p>Tuy nhiên, nếu những đường gân xanh là <strong>tĩnh mạch đang giãn</strong>, liệu có nên chườm nóng trực tiếp lên chân? Và chườm ngải cứu rang muối thế nào để tránh làm chân khó chịu hơn?</p>

      <h2>Ngải cứu rang muối là mẹo dân gian như thế nào?</h2>
      <p>Ngải cứu là loại thảo dược quen thuộc trong đời sống và Y học cổ truyền. Trong dân gian, lá ngải cứu thường được rang cùng muối hạt, sau đó bọc trong khăn hoặc túi vải để chườm ấm.</p>
      <p>Phương pháp này chủ yếu tận dụng <strong>nhiệt ấm để tạo cảm giác thư giãn vùng cơ đang căng mỏi</strong>. Tuy nhiên, đây chỉ là biện pháp chăm sóc hỗ trợ, không phải phương pháp làm các tĩnh mạch đã giãn co lại.</p>

      <h3>Chuẩn bị ngải cứu rang muối</h3>
      <ul><li>1 nắm ngải cứu tươi.</li><li>Khoảng 100–200 g muối hạt.</li><li>1 khăn sạch hoặc túi vải.</li></ul>
      <h3>Cách rang ngải cứu với muối để chườm</h3>
      <p>Ngải cứu rửa sạch và để ráo nước, sau đó đảo trên lửa nhỏ. Khi lá nóng và giảm bớt độ ẩm, cho muối hạt vào rang cùng rồi đặt hỗn hợp vào túi vải hoặc khăn sạch.</p>
      <div class="article-note"><strong>Lưu ý:</strong> Luôn kiểm tra nhiệt độ bằng tay trước khi chườm. Túi chườm chỉ nên ấm và dễ chịu, không gây bỏng rát.</div>

      <h2>Chườm ngải cứu rang muối có tác dụng gì với chân nặng mỏi?</h2>
      <p>Sau một ngày phải đứng lâu, đi lại nhiều hoặc duy trì một tư thế, vùng cơ bắp chân có thể trở nên căng và mỏi. Nhiệt ấm từ túi chườm có thể giúp vùng cơ thư giãn và tạo cảm giác dễ chịu hơn.</p>
      <blockquote><strong>Chân cảm thấy dễ chịu hơn không đồng nghĩa với việc tĩnh mạch giãn đã được điều trị.</strong></blockquote>
      <p>Ngải cứu rang muối không nên được quảng bá hoặc sử dụng với mục đích “làm tan gân xanh”, “co tĩnh mạch” hay phục hồi van tĩnh mạch.</p>

      <h2>Chân nổi gân xanh có nên chườm ngải cứu rang muối?</h2>
      <p>Nếu chân chỉ mỏi cơ thông thường sau vận động, chườm ấm vừa phải có thể được sử dụng để thư giãn. Nhưng nếu đã xuất hiện <strong>tĩnh mạch xanh tím nổi rõ, tĩnh mạch ngoằn ngoèo hoặc được chẩn đoán suy giãn tĩnh mạch</strong>, cần thận trọng với nhiệt độ.</p>
      <h3>Không chườm quá nóng lên vùng tĩnh mạch nổi</h3>
      <p>Nhiệt làm mạch máu giãn ra. Vì vậy, không nên đặt túi ngải cứu rang muối còn quá nóng trực tiếp lên vùng có tĩnh mạch nổi rõ. Nếu sử dụng để thư giãn, chỉ nên dùng ở <strong>mức nhiệt ấm dễ chịu</strong>.</p>
      <h3>Không day ấn mạnh vào búi tĩnh mạch</h3>
      <p>Không vừa chườm nóng vừa ấn, miết hoặc xoa bóp mạnh những đường tĩnh mạch nổi. Nếu muốn thư giãn vùng cơ chân, thao tác cần nhẹ nhàng và tránh tác động mạnh trực tiếp vào vùng tĩnh mạch.</p>

      <h2>Chườm ngải cứu rang muối bao lâu là phù hợp?</h2>
      <p>Với mục đích thư giãn thông thường, có thể bắt đầu khoảng <strong>10–15 phút</strong>. Nếu túi chườm quá nóng, nên chờ nguội hoặc bọc thêm một lớp khăn.</p>
      <p>Nên dừng lại nếu xuất hiện nóng rát da, đau tăng, chân khó chịu hơn, da đỏ nhiều hoặc cảm giác bất thường tại vùng chườm. Không nên đặt túi chườm lên chân rồi ngủ quên.</p>

      <h2>Khi nào không nên chườm nóng chân?</h2>
      <h3>Một chân đột ngột sưng, đau, nóng hoặc đỏ</h3>
      <p>Nếu một bên chân đột ngột sưng rõ hơn bên còn lại, đồng thời xuất hiện đau, nóng hoặc đỏ, không nên tự chườm nóng hoặc xoa bóp mạnh. Tình trạng này cần được đánh giá y tế.</p>
      <h3>Da chân đang có tổn thương</h3>
      <p>Không chườm trực tiếp lên vùng da đang viêm, trầy xước, có vết thương, loét hoặc dấu hiệu nhiễm trùng.</p>
      <h3>Chân đau bất thường chưa rõ nguyên nhân</h3>
      <p>Nếu đau xuất hiện đột ngột, tăng nhanh hoặc khác hẳn những lần mỏi chân thông thường, nên tìm nguyên nhân trước thay vì tiếp tục áp dụng mẹo dân gian.</p>

      <h2>Chân nặng mỏi cuối ngày nên làm gì ngoài chườm ngải cứu?</h2>
      <h3>Kê cao chân khi nghỉ ngơi</h3><p>Khi nằm nghỉ, có thể kê chân cao ở tư thế thoải mái.</p>
      <h3>Co – duỗi cổ chân</h3><p>Khi phải ngồi lâu, hãy kéo mũi chân về phía cơ thể rồi duỗi ra để cơ bắp chân hoạt động.</p>
      <h3>Đi lại sau thời gian ngồi hoặc đứng lâu</h3><p>Nên chủ động đi lại và vận động nhẹ định kỳ thay vì giữ nguyên một tư thế trong nhiều giờ.</p>

      <h2>Chườm ngải cứu rang muối dưới góc nhìn Y học cổ truyền</h2>
      <p>Trong Y học cổ truyền, ngải cứu được sử dụng trong nhiều phương pháp chăm sóc khác nhau. Tuy nhiên, YHCT không chỉ nhìn vào một biểu hiện như “nổi gân xanh” để lựa chọn phương pháp.</p>
      <p>Thầy thuốc có thể xem xét <strong>tình trạng tại chân, các biểu hiện đi kèm, thể trạng và sức khỏe tổng thể</strong> trước khi biện chứng theo từng trường hợp. Ngải cứu rang muối nên được hiểu là mẹo chăm sóc hỗ trợ thư giãn, không phải bài thuốc áp dụng giống nhau cho tất cả người bị suy giãn tĩnh mạch.</p>

      <h2>Khi nào chân nổi gân xanh nên đi thăm khám?</h2>
      <p>Nên chủ động kiểm tra khi tĩnh mạch nổi đi kèm:</p>
      <ul><li>Chân thường xuyên nặng mỏi vào cuối ngày.</li><li>Phù vùng mắt cá hoặc cẳng chân.</li><li>Căng tức hoặc đau chân.</li><li>Chuột rút thường xuyên.</li><li>Tĩnh mạch ngày càng nổi rõ, phồng hoặc ngoằn ngoèo.</li><li>Da vùng cẳng chân có thay đổi bất thường.</li></ul>
      <div class="article-warning">Nếu một chân đột ngột <strong>sưng – đau – nóng – đỏ</strong>, không nên tiếp tục thử các mẹo chườm hoặc xoa bóp tại nhà.</div>

      <h2>Đừng cố chườm nóng để “làm tan gân xanh”</h2>
      <p>Ngải cứu rang muối có thể được sử dụng với mục đích làm ấm và thư giãn vùng cơ mỏi. Nhưng với người có tĩnh mạch nổi rõ hoặc suy giãn tĩnh mạch, điều quan trọng là <strong>không chườm quá nóng, không tác động mạnh lên búi tĩnh mạch và không xem đây là phương pháp điều trị bệnh</strong>.</p>
      <div class="article-cta"><strong>Thăm khám và tư vấn tình trạng suy giãn tĩnh mạch</strong><p>Nếu chân thường xuyên nặng mỏi, phù, căng tức hoặc tĩnh mạch ngày càng nổi rõ, Phòng Chẩn trị YHCT Phạm Bá Tuân có thể thăm khám và tư vấn hướng chăm sóc phù hợp theo từng trường hợp.</p><a href="tel:0865666261" class="btn btn-gold"><i class="fa-solid fa-phone"></i> Gọi 0865.666.261</a></div>
    `,
    isDefault: true
  },
  {
    id: 'bi-quyet-ngam-chan-thao-duoc-hoang-cung-dan-hoa-quy-nguyen',
    title: 'Bí Quyết Ngâm Chân Thảo Dược Hoàng Cung Dẫn Hỏa Quy Nguyên',
    category: 'Dưỡng Sinh YHCT',
    categorySlug: 'duong-sinh',
    topicSlug: 'suy-gian-tinh-mach',
    contentType: 'health-guide',
    image: 'images/thao-duoc-tuoi.png',
    summary: 'Kỹ thuật ngâm chân đúng cách với gừng tươi, ngải cứu và muối hạt giúp thư giãn, lưu thông khí huyết và hỗ trợ giấc ngủ.',
    contentHtml: `
      <p class="article-lead">Ngâm chân thảo dược là một phương pháp dưỡng sinh quen thuộc trong Y học cổ truyền, thường được thực hiện vào buổi tối để làm ấm bàn chân và tạo cảm giác thư giãn.</p>
      <h2>Chuẩn bị nước ngâm chân thảo dược</h2>
      <p>Có thể sử dụng gừng tươi, ngải cứu và một lượng vừa phải muối hạt. Nước ngâm nên ấm dễ chịu, không quá nóng để tránh gây kích ứng hoặc bỏng da.</p>
      <h2>Cách ngâm chân phù hợp</h2>
      <p>Ngâm chân trong khoảng 15–20 phút, giữ mực nước phù hợp và lau khô chân sau khi ngâm. Người có tổn thương da, giảm cảm giác ở chân hoặc bệnh lý nền nên tham khảo người có chuyên môn trước khi áp dụng.</p>
      <h2>Lưu ý khi dưỡng sinh tại nhà</h2>
      <p>Ngâm chân mang tính hỗ trợ thư giãn, không thay thế việc thăm khám hoặc điều trị khi có triệu chứng kéo dài hay bất thường.</p>
    `,
    isDefault: true
  }
];

function clearArticleViewStorage() {
  try {
    for (let index = window.localStorage.length - 1; index >= 0; index -= 1) {
      const key = window.localStorage.key(index);
      if (key?.startsWith('yhct_article_read_')) window.localStorage.removeItem(key);
    }
  } catch {
    // Consent withdrawal cleanup is best effort when storage is unavailable.
  }
}

function createConsentGatedArticleViewRegistrar({
  articleId,
  endpoint,
  repeatWindowMs,
  applyCount
}) {
  let registrationStarted = false;
  let requestController = null;
  const storageKey = `yhct_article_read_${articleId}`;
  const hasMeasurementConsent = () => (
    window.PBTConsent?.hasMeasurementConsent?.() === true
  );

  const register = async () => {
    if (!articleId || registrationStarted || !hasMeasurementConsent()) return false;
    registrationStarted = true;

    try {
      if (!hasMeasurementConsent()) return false;
      const lastReadAt = Number(window.localStorage.getItem(storageKey) || 0);
      if (Date.now() - lastReadAt < repeatWindowMs) return false;
      if (lastReadAt) window.localStorage.removeItem(storageKey);
    } catch {
      // When storage is unavailable, the consented request may still proceed once.
    }

    if (!hasMeasurementConsent()) return false;
    const controller = new AbortController();
    requestController = controller;

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ articleId }),
        signal: controller.signal
      });
      const payload = await response.json();
      if (!response.ok || !payload?.ok || !hasMeasurementConsent()) return false;

      if (typeof applyCount === 'function') applyCount(payload.views);
      try {
        if (hasMeasurementConsent()) {
          window.localStorage.setItem(storageKey, String(Date.now()));
        }
      } catch {
        // The server-side count is authoritative even when browser storage is unavailable.
      }
      return true;
    } catch {
      return false;
    } finally {
      if (requestController === controller) requestController = null;
    }
  };

  const stopIfConsentDenied = () => {
    if (!hasMeasurementConsent()) {
      requestController?.abort();
    }
  };

  return Object.freeze({
    register,
    stopIfConsentDenied,
    hasStarted: () => registrationStarted
  });
}

function initNewsSystem() {
  const newsContainer = document.getElementById('newsListContainer');
  const homeNewsContainer = document.getElementById('homeNewsListContainer');
  const patientStoryContainer = document.getElementById('patientStoryPostsContainer');
  const patientStorySection = document.getElementById('patientStoryPostsSection');
  const diseaseFilterPills = document.querySelectorAll('[data-news-topic]');
  const searchInput = document.getElementById('newsSearchInput');
  const newsHubParams = new URLSearchParams(window.location.search);


  const allArticles = [...DEFAULT_NEWS_ARTICLES];
  const resolveArticleAsset = path => {
    if (!path || /^(https?:|data:|blob:|\/)/.test(path)) return path;
    return `/${path.replace(/^\.\//, '')}`;
  };
  const articleSlug = article => String(article.slug || toArticleSlug(article.title));
  const articleUrl = article => isPatientStory(article)
    ? `/chia-se-nguoi-benh/${article.feedbackCategory || 'khac'}/${articleSlug(article)}/`
    : `/bai-viet/${articleSlug(article)}/`;
  const articleYoutubeId = article => {
    const value = String(article.youtubeUrl || '').trim();
    const match = value.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/))([A-Za-z0-9_-]{6,20})/);
    return match?.[1] || '';
  };
  const articleVideoMarkup = article => {
    const videoId = articleYoutubeId(article);
    if (!videoId) return '';
    return `
      <section class="article-feedback-video" aria-label="Video chia sẻ người bệnh">
        <div class="video-embed-wrapper">
          <iframe data-external-src="https://www.youtube-nocookie.com/embed/${videoId}" title="Video: ${article.title}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>
        </div>
      </section>`;
  };
  const ARTICLE_VIEW_ENDPOINT = '/api/article-views';
  const ARTICLE_VIEW_REPEAT_WINDOW_MS = 12 * 60 * 60 * 1000;
  const articleViewId = article => articleSlug(article);
  const formatArticleViews = count => new Intl.NumberFormat('vi-VN').format(
    Math.max(0, Number(count) || 0)
  );
  const articleViewMarkup = article => `
    <span class="article-view-count" data-article-view="${articleViewId(article)}">
      <i class="fa-regular fa-eye" aria-hidden="true"></i>
      <span class="article-view-number">—</span> lượt đọc
    </span>
  `;
  const applyArticleViewCounts = counts => {
    if (!counts || typeof counts !== 'object') return;

    document.querySelectorAll('[data-article-view]').forEach(element => {
      const articleId = element.dataset.articleView;
      if (!Object.prototype.hasOwnProperty.call(counts, articleId)) return;

      const numberElement = element.querySelector('.article-view-number');
      if (numberElement) numberElement.textContent = formatArticleViews(counts[articleId]);
    });
  };
  const loadArticleViewCounts = async articles => {
    const articleIds = [...new Set((articles || []).map(articleViewId).filter(Boolean))];
    if (!articleIds.length) return;

    try {
      const response = await fetch(`${ARTICLE_VIEW_ENDPOINT}?ids=${encodeURIComponent(articleIds.join(','))}`, {
        credentials: 'same-origin',
        headers: { Accept: 'application/json' }
      });
      const payload = await response.json();
      if (response.ok && payload?.ok) applyArticleViewCounts(payload.counts);
    } catch {
      // Giữ dấu “—” khi bộ đếm tạm thời không truy cập được; tuyệt đối không hiện số giả.
    }
  };
  const isPatientStory = article => {
    const category = (article.category || '').toLowerCase();
    const categorySlug = (article.categorySlug || '').toLowerCase();
    return category === 'chia sẻ người bệnh'
      || category.includes('bệnh nhân')
      || category.includes('người bệnh')
      || categorySlug.includes('benh-nhan')
      || categorySlug.includes('nguoi-benh');
  };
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
    return healthGuideSlugs.has((article.categorySlug || '').toLowerCase())
      || article.id === 'chan-nang-moi-nen-chuom-nong-hay-lanh'
      || /^post-[1-2]$/.test(article.id || '');
  };
  const hasArticleContent = article => [article.contentHtml, article.content].some(value => (
    String(value || '')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;|&#160;/gi, ' ')
      .trim()
  ));
  const getArticleSection = article => {
    if (isPatientStory(article)) return 'feedback';
    if (isHealthGuide(article)) return 'guide';
    return 'news';
  };
  const isNewsArticle = article => !isPatientStory(article) && !isHealthGuide(article);
  const getArticleTopic = article => {
    const categorySlug = String(article.topicSlug || article.categorySlug || '').trim().toLowerCase();
    const genericSlugs = new Set(['kien-thuc', 'tin-tuc', 'bai-viet']);
    const rawTopic = !categorySlug || genericSlugs.has(categorySlug)
      ? toArticleSlug(article.category || '')
      : categorySlug;
    const aliases = {
      'xuong-khop': 'co-xuong-khop',
      'benh-u': 'ho-tro-u'
    };

    return aliases[rawTopic] || rawTopic;
  };
  const getRelatedArticles = currentArticle => {
    const relatedArticleLimit = 4;
    const relatedArticles = [];
    const currentKey = articleSlug(currentArticle);
    const currentTopic = getArticleTopic(currentArticle);
    const currentSection = getArticleSection(currentArticle);
    const seenKeys = new Set([currentKey]);

    const addArticle = candidate => {
      const candidateKey = articleSlug(candidate);
      if (!candidateKey || seenKeys.has(candidateKey) || !hasArticleContent(candidate)) return;

      seenKeys.add(candidateKey);
      relatedArticles.push(candidate);
    };

    // Ưu tiên bài vừa cùng khu vực vừa cùng nhóm bệnh/chuyên mục.
    if (currentTopic) {
      allArticles
        .filter(candidate => (
          getArticleSection(candidate) === currentSection
          && getArticleTopic(candidate) === currentTopic
        ))
        .forEach(addArticle);
    }

    // Sau đó lấy thêm bài cùng chủ đề, kể cả khi nằm ở khu vực nội dung khác.
    if (currentTopic && relatedArticles.length < relatedArticleLimit) {
      allArticles
        .filter(candidate => getArticleTopic(candidate) === currentTopic)
        .forEach(addArticle);
    }

    // Nếu vẫn chưa đủ, bổ sung bài trong cùng khu vực Tin tức hoặc Chia sẻ người bệnh.
    if (relatedArticles.length < relatedArticleLimit) {
      allArticles
        .filter(candidate => getArticleSection(candidate) === currentSection)
        .forEach(addArticle);
    }

    // Luôn cố gắng đủ bốn thẻ bằng các bài có nội dung ở khu vực khác.
    if (relatedArticles.length < relatedArticleLimit) {
      allArticles.forEach(addArticle);
    }

    return relatedArticles.slice(0, relatedArticleLimit);
  };

  // Render function for News Page
  const renderNews = (topic = '', query = '') => {
    if (!newsContainer) return;

    // Tất cả bài chuyên môn nằm trong một mục Tin tức và được chia theo bốn nhóm bệnh.
    let filtered = allArticles.filter(article => (
      !isPatientStory(article)
      && (isHealthGuide(article) || isNewsArticle(article))
    ));

    if (topic) filtered = filtered.filter(article => getArticleTopic(article) === topic);

    if (query) {
      filtered = filtered.filter(p => p.title.toLowerCase().includes(query) || p.summary.toLowerCase().includes(query));
    }

    if (filtered.length === 0) {
      newsContainer.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 60px 20px; background: #FFF; border-radius: 12px; border: 1px solid var(--border-color);">
          <i class="fa-solid fa-newspaper" style="font-size: 3rem; color: #CBD5E1; margin-bottom: 16px;"></i>
          <h4 style="color: var(--primary-dark); margin-bottom: 8px;">${query || topic ? 'Không tìm thấy bài viết phù hợp' : 'Chưa có bài viết mới'}</h4>
          <p style="color: var(--text-muted);">${query || topic ? 'Nhóm này chưa có bài viết. Quý khách vui lòng chọn nhóm bệnh hoặc từ khóa khác.' : 'Các bài viết mới của phòng khám sẽ được cập nhật tại đây.'}</p>
        </div>
      `;
      return;
    }

    newsContainer.innerHTML = filtered.map(article => `
      <div class="news-card" data-id="${article.id}">
        <div class="news-img">
          <img src="${resolveArticleAsset(article.image) || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80'}" alt="${article.title}">
        </div>
        <div class="news-body">
          <div class="news-meta-row">
            <span class="news-cat">${article.category}</span>
          </div>
          <h4>
            <a href="${articleUrl(article)}">${article.title}</a>
          </h4>
          <p>${article.summary}</p>
          <div class="news-card-actions">
            <a href="${articleUrl(article)}" class="news-readmore">
              Đọc tiếp <i class="fa-solid fa-arrow-right"></i>
            </a>
            ${article.youtubeUrl ? `
              <a href="${article.youtubeUrl}" class="news-youtube-link" target="_blank" rel="noopener noreferrer">
                <i class="fa-brands fa-youtube"></i> Xem video
              </a>
            ` : ''}
            ${articleViewMarkup(article)}
          </div>
        </div>
      </div>
    `).join('');
    loadArticleViewCounts(filtered);
  };

  // Render on Homepage (show top 3 recent)
  const renderHomeNews = () => {
    if (!homeNewsContainer) return;
    const topArticles = allArticles.filter(article => !isPatientStory(article)).slice(0, 3);
    homeNewsContainer.innerHTML = topArticles.map(article => `
      <div class="news-card">
        <div class="news-img">
          <img src="${resolveArticleAsset(article.image)}" alt="${article.title}">
        </div>
        <div class="news-body">
          <span class="news-cat">${article.category}</span>
          <h4><a href="${articleUrl(article)}">${article.title}</a></h4>
          <p>${article.summary}</p>
          <a href="${articleUrl(article)}" class="news-readmore">
            Đọc tiếp <i class="fa-solid fa-arrow-right"></i>
          </a>
          ${article.youtubeUrl ? `
            <a href="${article.youtubeUrl}" class="news-youtube-link" target="_blank" rel="noopener noreferrer">
              <i class="fa-brands fa-youtube"></i> Xem video YouTube
            </a>
          ` : ''}
        </div>
      </div>
    `).join('');
  };

  const renderPatientStories = () => {
    if (!patientStoryContainer || !patientStorySection) return;
    const stories = allArticles.filter(isPatientStory);

    patientStorySection.style.display = stories.length ? 'block' : 'none';
    if (!stories.length) {
      patientStoryContainer.innerHTML = '';
      return;
    }
    patientStoryContainer.innerHTML = stories.map(article => `
      <article class="news-card">
        <div class="news-img">
          <img src="${resolveArticleAsset(article.image)}" alt="${article.title}">
        </div>
        <div class="news-body">
          <span class="news-cat">Chia Sẻ Người Bệnh</span>
          <h4><a href="${articleUrl(article)}">${article.title}</a></h4>
          <p>${article.summary}</p>
          <div class="news-card-actions">
            <a href="${articleUrl(article)}" class="news-readmore">Đọc bài <i class="fa-solid fa-arrow-right"></i></a>
            ${article.youtubeUrl ? `<a href="${article.youtubeUrl}" class="news-youtube-link" target="_blank" rel="noopener noreferrer"><i class="fa-brands fa-youtube"></i> Xem video</a>` : ''}
          </div>
        </div>
      </article>
    `).join('');
  };

  const requestedTopic = newsHubParams.get('nhom');
  const availableTopics = [...diseaseFilterPills]
    .map(pill => pill.dataset.newsTopic)
    .filter(topic => topic && topic !== 'all');
  let activeNewsTopic = availableTopics.includes(requestedTopic) ? requestedTopic : '';

  if (newsContainer && newsHubParams.has('loai')) {
    const normalizedNewsUrl = new URL(window.location.href);
    normalizedNewsUrl.searchParams.delete('loai');
    if (!activeNewsTopic) normalizedNewsUrl.searchParams.delete('nhom');
    history.replaceState(null, '', `${normalizedNewsUrl.pathname}${normalizedNewsUrl.search}${normalizedNewsUrl.hash}`);
  }

  const currentNewsQuery = () => searchInput?.value.toLowerCase().trim() || '';
  const renderActiveNewsFilters = () => {
    diseaseFilterPills.forEach(pill => {
      const pillTopic = pill.dataset.newsTopic === 'all' ? '' : pill.dataset.newsTopic;
      const isActive = pillTopic === activeNewsTopic;
      pill.classList.toggle('active', isActive);
      if (isActive) pill.setAttribute('aria-current', 'page');
      else pill.removeAttribute('aria-current');
    });

    renderNews(activeNewsTopic, currentNewsQuery());
  };

  diseaseFilterPills.forEach(pill => {
    pill.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      activeNewsTopic = pill.dataset.newsTopic === 'all' ? '' : (pill.dataset.newsTopic || '');
      renderActiveNewsFilters();
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.delete('loai');
      if (activeNewsTopic) nextUrl.searchParams.set('nhom', activeNewsTopic);
      else nextUrl.searchParams.delete('nhom');
      history.replaceState(null, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
    });
  });

  // Search input event
  searchInput?.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase().trim();
    renderNews(activeNewsTopic, query);
  });

  const renderArticleDetail = () => {
    const container = document.getElementById('articleDetailContainer');
    if (!container) return;

    const queryArticleId = new URLSearchParams(window.location.search).get('id');
    const staticArticleId = container.dataset.articleId;
    const pathMatch = window.location.pathname.match(/\/(?:bai-viet|chia-se-nguoi-benh\/[^/]+)\/([^/]+)\/?$/);
    const requestedArticleKey = queryArticleId || (pathMatch ? decodeURIComponent(pathMatch[1]) : null) || staticArticleId;
    const article = allArticles.find(item => item.id === requestedArticleKey || articleSlug(item) === requestedArticleKey);

    if (!article) {
      container.innerHTML = `
        <div class="article-not-found">
          <i class="fa-regular fa-file-lines"></i>
          <h2>Không tìm thấy bài viết</h2>
          <p>Bài viết có thể đã được di chuyển hoặc đường dẫn không còn hợp lệ.</p>
        </div>`;
      return;
    }

    // Chuẩn hóa liên kết cũ sang URL dễ đọc theo đúng slug của bài.
    const canonicalArticleUrl = articleUrl(article);
    if (window.history?.replaceState && (queryArticleId || window.location.pathname !== canonicalArticleUrl)) {
      window.history.replaceState({}, '', canonicalArticleUrl);
    }

    // Giữ người đọc ở đúng nhóm bệnh khi tất cả bài chuyên môn dùng chung mục Tin tức.
    const feedbackNav = document.getElementById('articleFeedbackNav');
    const articleContentNav = document.getElementById('articleContentNav');
    const newsTopicNavs = document.querySelectorAll('[data-article-news-topic]');
    const backLink = document.getElementById('articleBackLink');
    const articleSection = getArticleSection(article);
    const isArticleHubArticle = articleSection === 'guide' || articleSection === 'news';
    const articleNewsTopic = isArticleHubArticle ? getArticleTopic(article) : '';

    feedbackNav?.classList.toggle('active', articleSection === 'feedback');
    articleContentNav?.classList.toggle('active', isArticleHubArticle);
    if (isArticleHubArticle) articleContentNav?.setAttribute('aria-current', 'page');

    newsTopicNavs.forEach(link => {
      const isCurrent = isArticleHubArticle && link.dataset.articleNewsTopic === articleNewsTopic;
      link.classList.toggle('active', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    const mobileArticleParent = document.querySelector('.mobile-drawer-parent-link[href="/pages/tin-tuc.html"]');
    const mobileArticleGroup = mobileArticleParent?.closest('.mobile-drawer-group');

    mobileArticleGroup?.classList.toggle('active', isArticleHubArticle);
    mobileArticleParent?.classList.toggle('active', isArticleHubArticle);
    mobileArticleGroup?.querySelectorAll('.mobile-drawer-sublink').forEach(link => {
      const linkTopic = new URL(link.href, window.location.origin).searchParams.get('nhom');
      const isCurrent = isArticleHubArticle && linkTopic === articleNewsTopic;
      link.classList.toggle('active', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    if (backLink) {
      const newsDestination = {
        href: `/pages/tin-tuc.html?nhom=${encodeURIComponent(articleNewsTopic)}`,
        label: 'Quay Lại Tin Tức'
      };
      const destinations = {
        guide: newsDestination,
        feedback: { href: '/chia-se-nguoi-benh', label: 'Quay Lại Chia Sẻ Người Bệnh' },
        news: newsDestination
      };
      const destination = destinations[articleSection];
      backLink.href = destination.href;
      backLink.innerHTML = `<i class="fa-solid fa-arrow-left"></i> ${destination.label}`;
    }

    const plainContent = (article.content || '')
      .split(/\n\s*\n/)
      .filter(Boolean)
      .map(paragraph => `<p>${paragraph.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}</p>`)
      .join('');
    const relatedArticles = getRelatedArticles(article);
    const relatedArticlesHtml = relatedArticles.length ? `
      <section class="article-related-section" aria-labelledby="relatedArticlesTitle">
        <div class="article-related-header">
          <span class="article-related-eyebrow"><i class="fa-solid fa-book-open-reader"></i> Đọc thêm</span>
          <h2 class="article-related-title" id="relatedArticlesTitle">Bài Viết Liên Quan</h2>
        </div>
        <div class="news-grid article-related-grid" role="region" aria-label="Các bài viết liên quan" tabindex="0">
          ${relatedArticles.map((relatedArticle, index) => `
            <a class="news-card related-article-card related-article-link" href="${articleUrl(relatedArticle)}" aria-labelledby="relatedArticleTitle${index}">
              <div class="news-img">
                <img src="${resolveArticleAsset(relatedArticle.image) || 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?auto=format&fit=crop&w=600&q=80'}" alt="" loading="lazy" decoding="async">
              </div>
              <div class="news-body">
                <span class="news-cat">${relatedArticle.category}</span>
                <h3 id="relatedArticleTitle${index}">${relatedArticle.title}</h3>
                <p>${relatedArticle.summary || ''}</p>
                <span class="news-readmore">
                  Xem bài viết <i class="fa-solid fa-arrow-right"></i>
                </span>
              </div>
            </a>
          `).join('')}
        </div>
      </section>
    ` : '';

    const patientStoryDisclaimerHtml = isPatientStory(article) ? `
      <p class="patient-feedback-disclaimer">Nội dung trên là chia sẻ của một người bệnh cụ thể. Mức độ cải thiện có thể khác nhau tùy nguyên nhân, tình trạng, cơ địa và mức độ tuân thủ. Người bệnh cần được thăm khám trước khi lựa chọn phương pháp điều trị.</p>
    ` : '';

    container.innerHTML = `
      <header class="article-detail-header">
        <span class="news-cat">${article.category}</span>
        <h1>${article.title}</h1>
        <div class="article-detail-meta">${articleViewMarkup(article)}</div>
      </header>
      ${isPatientStory(article) ? '' : `<img class="article-hero-image" src="${resolveArticleAsset(article.image)}" alt="${article.title}">`}
      ${articleVideoMarkup(article)}
      <div class="article-detail-content">${article.contentHtml || plainContent}</div>
      ${patientStoryDisclaimerHtml}
      ${relatedArticlesHtml}
    `;

    loadArticleViewCounts([article, ...relatedArticles]);

    const articleId = articleViewId(article);
    const articleViewRegistrar = createConsentGatedArticleViewRegistrar({
      articleId,
      endpoint: ARTICLE_VIEW_ENDPOINT,
      repeatWindowMs: ARTICLE_VIEW_REPEAT_WINDOW_MS,
      applyCount: views => applyArticleViewCounts({ [articleId]: views })
    });
    let articleViewEngagementReached = false;
    let articleViewEngagementScheduled = false;
    const tryRegisterArticleView = () => {
      if (!articleViewEngagementReached) return;
      void articleViewRegistrar.register();
    };
    window.addEventListener('pbt:consent-updated', () => {
      articleViewRegistrar.stopIfConsentDenied();
      if (window.PBTConsent?.hasMeasurementConsent?.() === true) {
        tryRegisterArticleView();
      }
    });

    const recordReadAfterEngagement = () => {
      if (articleViewEngagementScheduled) return;
      articleViewEngagementScheduled = true;
      window.setTimeout(() => {
        if (document.visibilityState !== 'visible') {
          articleViewEngagementScheduled = false;
          return;
        }
        articleViewEngagementReached = true;
        tryRegisterArticleView();
      }, 2500);
    };

    if (document.visibilityState === 'visible') {
      recordReadAfterEngagement();
    } else {
      const handleVisibilityChange = () => {
        if (document.visibilityState !== 'visible') return;
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        recordReadAfterEngagement();
      };
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    document.title = `${article.title} | YHCT Phạm Bá Tuân`;
  };

  renderActiveNewsFilters();
  renderHomeNews();
  renderPatientStories();
  renderArticleDetail();
}

/* ==========================================================================
   TOAST NOTIFICATION HELPER
   ========================================================================== */
function showToast(message, type = 'success', duration = 5000) {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  const presentation = {
    success: { icon: 'fa-circle-check', title: 'Thông Báo Phòng Khám' },
    warning: { icon: 'fa-triangle-exclamation', title: 'Yêu Cầu Đã Được Lưu' },
    info: { icon: 'fa-circle-info', title: 'Thông Tin' },
    error: { icon: 'fa-circle-exclamation', title: 'Cảnh Báo' }
  }[type] || { icon: 'fa-circle-info', title: 'Thông Tin' };

  toast.innerHTML = `
    <i class="fa-solid ${presentation.icon} toast-icon"></i>
    <div class="toast-content">
      <h5></h5>
      <p></p>
    </div>
  `;
  toast.querySelector('h5').textContent = presentation.title;
  toast.querySelector('p').textContent = String(message || '');

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.4s ease';
    setTimeout(() => toast.remove(), 400);
  }, duration);
}
