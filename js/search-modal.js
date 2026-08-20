(function () {
  if (!document.getElementById('searchModal')) {
    const searchModal = document.createElement('div');
    searchModal.className = 'modal-overlay';
    searchModal.id = 'searchModal';
    searchModal.innerHTML = `
      <div class="modal-dialog" style="max-width: 550px;">
        <div class="modal-header">
          <h3><i class="fa-solid fa-magnifying-glass" style="color: var(--gold);"></i> Tìm Kiếm Thông Tin Y Khoa</h3>
          <button class="modal-close-btn" data-modal-close aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body">
          <div style="position: relative; margin-bottom: 20px;">
            <input type="text" id="siteWideSearchInput" class="form-control" placeholder="Tìm theo tên bệnh, dịch vụ, bài thuốc, bác sĩ..." style="padding-left: 42px; height: 50px;">
            <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--text-muted);"></i>
          </div>
          <div id="globalSearchResults" style="max-height: 350px; overflow-y: auto;">
            <p class="text-center" style="color: #888; padding: 20px;">Nhập từ khóa để tìm kiếm chuyên khoa, bài thuốc, bác sĩ...</p>
          </div>
        </div>
      </div>`;
    document.body.appendChild(searchModal);
  }

  // Tách ô tìm kiếm toàn văn khỏi trình tìm kiếm rút gọn cũ trong main.js.
  const legacySearchInput = document.getElementById('globalSearchInput');
  if (legacySearchInput) legacySearchInput.id = 'siteWideSearchInput';

  const searchItems = [
    { title: 'Suy giãn tĩnh mạch chi dưới', type: 'Chuyên khoa', link: '/chuyen-khoa/suy-gian-tinh-mach', keywords: 'suy gian tinh mach chân phù nề nổi gân xanh đau chân tuần hoàn' },
    { title: 'Hiếm muộn nữ giới', type: 'Chuyên khoa', link: '/chuyen-khoa/hiem-muon-nu', keywords: 'hiem muon vô sinh khó mang thai điều hòa kinh nguyệt phụ khoa' },
    { title: 'Bệnh lý cơ xương khớp và cột sống', type: 'Chuyên khoa', link: '/chuyen-khoa/co-xuong-khop', keywords: 'xuong khop đau lưng đau gối thoát vị đĩa đệm thoái hóa cột sống tê bì' },
    { title: 'Hỗ trợ nâng cao thể trạng người bệnh u', type: 'Chuyên khoa', link: '/chuyen-khoa/ho-tro-nguoi-benh-u', keywords: 'benh u ung thư miễn dịch bồi bổ phù chính khu tà nâng cao thể trạng' },
    { title: 'Châm cứu truyền thống', type: 'Dịch vụ', link: '/index.html#bang-gia', keywords: 'cham cuu kim châm trị liệu giảm đau đông y' },
    { title: 'Xoa bóp bấm huyệt', type: 'Dịch vụ', link: '/index.html#bang-gia', keywords: 'xoa bop bam huyet massage trị liệu đau mỏi cổ vai gáy' },
    { title: 'Cứu ngải, giác hơi và dưỡng sinh', type: 'Dịch vụ', link: '/index.html#bang-gia', keywords: 'cuu ngai giac hoi cao gio dưỡng sinh phục hồi' },
    { title: 'Bốc thuốc Đông y và sắc thuốc thang', type: 'Dịch vụ', link: '/gioi-thieu/nguon-duoc-lieu', keywords: 'boc thuoc đông y thuốc nam thuốc bắc thang thuốc sắc thuốc đóng túi' },
    { title: 'Dược liệu Y học cổ truyền', type: 'Dược liệu', link: '/gioi-thieu/nguon-duoc-lieu', keywords: 'duoc lieu thảo dược thuốc nam vị thuốc nguồn dược liệu gacp who' },
    { title: 'Bảng giá khám và trị liệu', type: 'Thông tin', link: '/index.html#bang-gia', keywords: 'bang gia chi phí giá khám giá dịch vụ niêm yết' },
    { title: 'Quy trình khám chữa bệnh YHCT', type: 'Thông tin', link: '/index.html#quy-trinh', keywords: 'quy trinh khám tứ chẩn vọng văn vấn thiết bắt mạch' },
    { title: 'Đội ngũ bác sĩ và thầy thuốc', type: 'Bác sĩ', link: '/gioi-thieu/doi-ngu-y-khoa', keywords: 'bac si y sĩ lương y thầy thuốc phạm bá tuân phạm bá lin phạm bá lịch' },
    { title: 'Giới thiệu Phòng Chẩn trị YHCT Phạm Bá Tuân', type: 'Phòng khám', link: '/gioi-thieu', keywords: 'gioi thieu phòng khám đông y phạm bá tuân lịch sử y đức cơ sở vật chất' },
    { title: 'Lịch sử và tôn chỉ Y đức', type: 'Giới thiệu', link: '/gioi-thieu/lich-su-ton-chi', keywords: 'lich su ton chi y duc hành trình y đạo phạm bá tuân' },
    { title: 'Không gian và cơ sở vật chất', type: 'Giới thiệu', link: '/gioi-thieu/co-so-vat-chat', keywords: 'khong gian co so vat chat phòng khám sảnh chờ thăm khám bắt mạch' },
    { title: 'Cẩm nang sức khỏe và dưỡng sinh', type: 'Bài viết', link: '/pages/cam-nang.html', keywords: 'cam nang sức khỏe phòng bệnh dưỡng sinh kiến thức y học cổ truyền' },
    { title: 'Tin tức và hoạt động phòng khám', type: 'Tin tức', link: '/pages/tin-tuc.html', keywords: 'tin tuc sự kiện hoạt động thông báo bài viết' },
    { title: 'Phản hồi và câu chuyện người bệnh', type: 'Người bệnh', link: '/pages/phan-hoi.html', keywords: 'phan hoi bệnh nhân cảm nhận đánh giá câu chuyện phục hồi video' },
    { title: 'Liên hệ và chỉ đường đến phòng khám', type: 'Liên hệ', link: '/pages/lien-he.html', keywords: 'lien he địa chỉ bản đồ google maps hotline số điện thoại thái bình bách thuận' },
    { title: 'Tuyển dụng y sĩ, bác sĩ Y học cổ truyền', type: 'Tuyển dụng', link: '/pages/tuyen-dung.html', keywords: 'tuyen dung việc làm ứng tuyển y si bac si yhct nhân sự' },
    { title: 'Đặt lịch khám', type: 'Đăng ký khám', link: '/index.html', keywords: 'dat lich đăng ký khám hẹn khám tư vấn hotline' }
  ];

  const sitePages = [
    { url: '/index.html', name: 'Trang chủ' },
    { url: '/gioi-thieu', name: 'Giới thiệu' },
    { url: '/gioi-thieu/lich-su-ton-chi', name: 'Lịch sử & Tôn chỉ' },
    { url: '/gioi-thieu/co-so-vat-chat', name: 'Cơ sở vật chất' },
    { url: '/gioi-thieu/doi-ngu-y-khoa', name: 'Đội ngũ Y khoa' },
    { url: '/chuyen-khoa', name: 'Chuyên khoa' },
    { url: '/chuyen-khoa/suy-gian-tinh-mach', name: 'Suy giãn tĩnh mạch' },
    { url: '/chuyen-khoa/hiem-muon-nu', name: 'Hiếm muộn nữ' },
    { url: '/chuyen-khoa/co-xuong-khop', name: 'Cơ xương khớp' },
    { url: '/chuyen-khoa/ho-tro-nguoi-benh-u', name: 'Hỗ trợ người bệnh U' },
    { url: '/gioi-thieu/nguon-duoc-lieu', name: 'Dược liệu' },
    { url: '/pages/cam-nang.html', name: 'Cẩm nang' },
    { url: '/pages/phan-hoi.html', name: 'Phản hồi người bệnh' },
    { url: '/pages/tin-tuc.html', name: 'Tin tức' },
    { url: '/pages/chi-tiet-tin-tuc.html', name: 'Bài viết' },
    { url: '/pages/lien-he.html', name: 'Liên hệ' },
    { url: '/pages/tuyen-dung.html', name: 'Tuyển dụng' }
  ];

  const normalize = function (value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/Đ/g, 'D')
      .toLowerCase()
      .trim();
  };

  const articleSlug = function (title) {
    return normalize(title)
      .replace(/&/g, ' va ')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const escapeHtml = function (value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[character];
    });
  };

  const searchableContentSelector = 'h1, h2, h3, h4, h5, h6, p, li, td, th, blockquote, figcaption, label, a, button, span, .section-badge, .doctor-role, .news-cat';
  const isSearchableContentElement = function (element) {
    if (element.closest('.modal-overlay, .floating-actions')) return false;
    return !Array.from(element.children).some(function (child) {
      return child.textContent.replace(/\s+/g, ' ').trim().length > 1;
    });
  };

  const scrollToSearchTarget = function () {
    const targetText = new URLSearchParams(location.search).get('searchTarget');
    if (!targetText) return;

    const normalizedTarget = normalize(targetText);
    const requestedOccurrence = Math.max(0, Number.parseInt(new URLSearchParams(location.search).get('searchOccurrence') || '0', 10) || 0);
    const candidates = Array.from(document.querySelectorAll(searchableContentSelector)).filter(isSearchableContentElement);
    const matchingCandidates = candidates.filter(function (element) {
      return normalize(element.textContent.replace(/\s+/g, ' ')).startsWith(normalizedTarget);
    });
    const target = matchingCandidates[requestedOccurrence] || matchingCandidates[0];

    if (!target) return;

    setTimeout(function () {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const previousBackground = target.style.backgroundColor;
      const previousOutline = target.style.outline;
      const previousRadius = target.style.borderRadius;
      target.style.backgroundColor = 'rgba(198, 154, 57, 0.2)';
      target.style.outline = '3px solid rgba(198, 154, 57, 0.38)';
      target.style.borderRadius = '6px';

      setTimeout(function () {
        target.style.backgroundColor = previousBackground;
        target.style.outline = previousOutline;
        target.style.borderRadius = previousRadius;
      }, 3500);
    }, 250);
  };

  scrollToSearchTarget();

  let fullTextIndexPromise;
  const buildFullTextIndex = function () {
    if (fullTextIndexPromise) return fullTextIndexPromise;

    fullTextIndexPromise = Promise.all(sitePages.map(async function (page) {
      try {
        const response = await fetch(page.url);
        if (!response.ok) return [];

        const html = await response.text();
        const parsed = new DOMParser().parseFromString(html, 'text/html');
        parsed.querySelectorAll('script, style, .modal-overlay, .floating-actions').forEach(function (element) {
          element.remove();
        });

        const targetOccurrences = new Map();
        const contentEntries = Array.from(parsed.querySelectorAll(searchableContentSelector)).filter(isSearchableContentElement).map(function (element, index) {
          const text = element.textContent.replace(/\s+/g, ' ').trim();
          if (text.length < 2) return null;

          const isHeading = /^H[1-6]$/.test(element.tagName);
          const nearestSection = element.closest('section, article');
          const sectionHeading = nearestSection?.querySelector('h1, h2, h3, h4')?.textContent.replace(/\s+/g, ' ').trim();
          const title = isHeading ? text : (sectionHeading || page.name);
          const snippet = text.length > 150 ? text.slice(0, 147) + '...' : text;
          const targetText = text.slice(0, 120);
          const targetKey = normalize(targetText);
          const targetOccurrence = targetOccurrences.get(targetKey) || 0;
          targetOccurrences.set(targetKey, targetOccurrence + 1);

          return {
            title: title,
            type: page.name,
            link: page.url + '?searchTarget=' + encodeURIComponent(targetText) + '&searchOccurrence=' + targetOccurrence,
            keywords: text,
            snippet: isHeading ? '' : snippet,
            order: index
          };
        }).filter(Boolean);

        const pageTitle = parsed.title.trim();
        const pageDescription = parsed.querySelector('meta[name="description"]')?.content?.trim() || '';
        const metadataEntries = [
          pageTitle ? { title: pageTitle, type: page.name + ' — Tiêu đề trang', link: page.url, keywords: pageTitle, snippet: '', order: -2 } : null,
          pageDescription ? { title: page.name, type: page.name + ' — Mô tả trang', link: page.url, keywords: pageDescription, snippet: pageDescription, order: -1 } : null
        ].filter(Boolean);

        const imageEntries = Array.from(parsed.querySelectorAll('img[alt]')).map(function (image, index) {
          const alt = image.alt.replace(/\s+/g, ' ').trim();
          if (alt.length < 2) return null;
          return { title: alt, type: page.name + ' — Hình ảnh', link: page.url, keywords: alt, snippet: '', order: contentEntries.length + index };
        }).filter(Boolean);

        return metadataEntries.concat(contentEntries, imageEntries);
      } catch (error) {
        return [];
      }
    })).then(function (pageEntries) {
      return pageEntries.flat();
    });

    return fullTextIndexPromise;
  };

  // Chuẩn bị chỉ mục sớm để lần tìm kiếm đầu tiên phản hồi nhanh hơn.
  if ('requestIdleCallback' in window) {
    window.requestIdleCallback(buildFullTextIndex);
  } else {
    setTimeout(buildFullTextIndex, 500);
  }

  document.getElementById('siteWideSearchInput')?.addEventListener('input', function (event) {
    const query = normalize(event.target.value);
    setTimeout(async function () {
      const results = document.getElementById('globalSearchResults');
      if (!results) return;

      if (!query) {
        results.innerHTML = '<p class="text-center" style="color: #888; padding: 20px;">Nhập từ khóa để tìm kiếm chuyên khoa, dịch vụ, bài thuốc, bác sĩ...</p>';
        return;
      }

      let customPosts = [];
      try {
        customPosts = JSON.parse(localStorage.getItem('yhct_news_posts') || '[]').map(function (post) {
          return {
            title: post.title,
            type: 'Tin tức - ' + (post.category || 'Bài viết'),
            link: '/bai-viet/' + articleSlug(post.title) + '/',
            keywords: [post.category, post.summary].filter(Boolean).join(' ')
          };
        });
      } catch (error) {
        customPosts = [];
      }

      const fullTextItems = await buildFullTextIndex();
      if (normalize(document.getElementById('siteWideSearchInput')?.value) !== query) return;

      const matches = searchItems.concat(customPosts, fullTextItems).filter(function (item) {
        return normalize([item.title, item.type, item.keywords].join(' ')).includes(query);
      }).sort(function (first, second) {
        const firstTitleMatch = normalize(first.title).includes(query) ? 1 : 0;
        const secondTitleMatch = normalize(second.title).includes(query) ? 1 : 0;
        return secondTitleMatch - firstTitleMatch;
      });

      if (!matches.length) {
        results.innerHTML = '<p class="text-center" style="color: #888; padding: 20px;">Không tìm thấy kết quả phù hợp. Vui lòng thử từ khóa khác.</p>';
        return;
      }

      results.innerHTML = `<p style="position:sticky;top:0;z-index:1;margin:0;padding:9px 14px;background:#F8FAFC;border-bottom:1px solid #E2E8F0;color:#64748B;font-size:.78rem;font-weight:600;">Tìm thấy ${matches.length} kết quả phù hợp</p>` + matches.map(function (item) {
        return `
          <a href="${escapeHtml(item.link)}" class="search-result-item" style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #EEE;color:#1E293B;">
            <div>
              <strong style="color:#0D4E3A;font-size:.92rem;">${escapeHtml(item.title)}</strong>
              <span style="display:block;font-size:.76rem;color:#64748B;">Phân loại: ${escapeHtml(item.type)}</span>
              ${item.snippet ? `<span style="display:block;margin-top:3px;font-size:.76rem;color:#64748B;">${escapeHtml(item.snippet)}</span>` : ''}
            </div>
            <i class="fa-solid fa-chevron-right" style="color:#C69A39;font-size:.8rem;"></i>
          </a>`;
      }).join('');
    }, 0);
  });
})();
