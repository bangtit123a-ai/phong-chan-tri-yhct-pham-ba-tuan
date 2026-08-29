(function () {
  const categories = {
    'suy-gian-tinh-mach': {
      title: 'Chia Sẻ Người Bệnh Suy Giãn Tĩnh Mạch',
      description: 'Video và chia sẻ thực tế được phân loại riêng cho nhóm suy giãn tĩnh mạch.',
      icon: 'fa-heart-pulse',
      badgeLabel: 'Suy Giãn Tĩnh Mạch',
      feedbacks: [
        {
          videoId: 'udN2m06jvTA',
          videoTitle: 'Bà Dung kể lại hành trình điều trị suy giãn tĩnh mạch',
          name: 'Bà Dung',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Bà Dung kể lại hành trình thăm khám, điều trị và những thay đổi bản thân tự ghi nhận trong quá trình theo dõi tình trạng suy giãn tĩnh mạch.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/ba-dung-ke-lai-hanh-trinh-dieu-tri-suy-gian-tinh-mach/'
        },
        {
          videoId: 'naRVJMEhY3k',
          videoTitle: 'Chú Hoan chia sẻ cảm nhận về suy giãn tĩnh mạch',
          name: 'Chú Hoan',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Chú Hoan chia sẻ cảm nhận cá nhân trong quá trình chăm sóc và theo dõi tình trạng suy giãn tĩnh mạch.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/chu-hoan-chia-se-cam-nhan-ve-suy-gian-tinh-mach/'
        },
        {
          videoId: 'c_HhJYVMUfY',
          videoTitle: 'Cô Thúy chia sẻ cảm nhận về tình trạng suy giãn tĩnh mạch',
          name: 'Cô Thúy',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Cô Thúy chia sẻ cảm nhận thực tế của bản thân trong quá trình chăm sóc và theo dõi tình trạng suy giãn tĩnh mạch.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/co-thuy-chia-se-cam-nhan-ve-tinh-trang-suy-gian-tinh-mach/'
        },
        {
          videoId: 'vDJ_64R8djI',
          videoTitle: 'Cảm nhận của cô Hợi sau quá trình điều trị suy giãn tĩnh mạch',
          name: 'Cô Hợi',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Cô Hợi chia sẻ trải nghiệm cá nhân về tình trạng nặng chân và những thay đổi tự cảm nhận trong quá trình điều trị, chăm sóc suy giãn tĩnh mạch.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/co-hoi-chia-se-cam-nhan-sau-qua-trinh-dieu-tri-suy-gian-tinh-mach/'
        },
        {
          videoId: 'VrLosx950RU',
          videoTitle: 'Hành trình thăm khám và theo dõi suy giãn tĩnh mạch của Cô Thu – Duy Tiên, Hà Nam',
          name: 'Cô Thu – Duy Tiên, Hà Nam',
          label: 'Xương Khớp & Suy Giãn Tĩnh Mạch',
          text: 'Cô Thu chia sẻ trải nghiệm cá nhân trong quá trình thăm khám và theo dõi đồng thời tình trạng xương khớp và suy giãn tĩnh mạch tại Phòng Chẩn trị YHCT Phạm Bá Tuân. Video ghi lại trực tiếp cảm nhận của cô về quá trình được tư vấn, chăm sóc và theo dõi tại phòng khám.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/co-thu-duy-tien-ha-nam-chia-se-tham-kham-suy-gian-tinh-mach/'
        },
        {
          videoId: 'PBk4HmkHk8Y',
          videoTitle: 'Bác Khôi chia sẻ trải nghiệm thực tế khi chăm sóc suy giãn tĩnh mạch',
          name: 'Bác Khôi',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Bác Khôi trực tiếp chia sẻ trải nghiệm cá nhân trong quá trình quan tâm, thăm khám và chăm sóc tình trạng suy giãn tĩnh mạch tại Phòng Chẩn trị YHCT Phạm Bá Tuân.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/bac-khoi-chia-se-trai-nghiem-thuc-te-suy-gian-tinh-mach/'
        },
        {
          videoId: 'oMpv6Oz0GbM',
          videoTitle: 'Bác Phấn (67 tuổi – Hà Nam) chia sẻ hành trình vượt qua suy giãn tĩnh mạch sâu',
          name: 'Bác Phấn (67 tuổi – Hà Nam)',
          label: 'Suy Giãn Tĩnh Mạch Sâu',
          text: 'Từng đi khám và điều trị ở nhiều bệnh viện lớn nhưng đôi chân tôi vẫn thường xuyên đau nhức, co cứng và căng tức như muốn nổ tung, đi lại hay ngồi xe máy đều rất khổ sở. Nhờ người quen giới thiệu và kiên trì sử dụng bài thuốc thảo dược Đông y, tình trạng căng tức và đau buốt đã thuyên giảm rõ rệt, chân nhẹ nhõm và đi lại dễ dàng hơn rất nhiều. Đặc biệt, thuốc rất dễ uống và luôn được phòng khám tận tình theo dõi, tư vấn trong suốt quá trình điều trị.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/bac-phan-ha-nam-chia-se-suy-gian-tinh-mach-sau/'
        },
        {
          videoId: 'YW_2BND4bAQ',
          name: 'Chia sẻ hành trình vượt qua suy giãn tĩnh mạch sâu và huyết khối',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Bác Vi Mạnh Dũng (72 tuổi, Bắc Giang) chia sẻ về hành trình 7 năm bị suy giãn tĩnh mạch sâu hành hạ. Sau khi điều trị, chân bác đã hết sưng phù, không còn lạnh, dứt hẳn các cơn chuột rút đêm và đi lại nhẹ nhàng hơn.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/bac-vi-manh-dung-bac-giang-chia-se-hanh-trinh-vuot-qua-suy-gian-tinh-mach-sau-va-huyet-khoi/'
        },
        {
          videoId: 'Nep0B4HqH8o',
          name: 'Chia sẻ quá trình chăm sóc suy giãn tĩnh mạch chi dưới',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Người bệnh chia sẻ những thay đổi tự cảm nhận về tình trạng nặng chân, tê buốt và phù trong quá trình chăm sóc.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/co-pham-thi-uyen-thai-binh-chia-se-hanh-trinh-cai-thien-suy-gian-tinh-mach/'
        },
        {
          videoId: 'zEXE40EyIUQ',
          name: 'Cảm nhận về tình trạng chuột rút ban đêm và gân xanh',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Người bệnh kể lại trải nghiệm cá nhân trong quá trình thăm khám, chăm sóc và theo dõi tình trạng chân.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/co-pham-thi-lieu-hai-phong-chia-se-trai-nghiem-voi-cao-tuan-mach-linh/'
        },
        {
          videoId: 'JCM9sD2S6gk',
          name: 'Chia sẻ về cảm giác nặng chân trong quá trình chăm sóc',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Người bệnh chia sẻ những thay đổi tự ghi nhận khi vận động và đi lại trong sinh hoạt hằng ngày.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/thay-thich-dam-sen-chua-thien-phuc-thai-binh-chia-se-ve-suy-gian-tinh-mach/'
        },
        {
          videoId: 'EFlUTz0b1y0',
          name: 'Người bệnh chia sẻ trải nghiệm chăm sóc sức khỏe bằng YHCT',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Lời cảm ơn chân thành gửi tới Ông Phạm Bá Tuân và đội ngũ thầy thuốc phòng khám.',
          detailUrl: '/chia-se-nguoi-benh/suy-gian-tinh-mach/nsnd-lan-huong-chia-se-ly-do-lua-chon-cao-tuan-mach-linh/'
        }
      ]
    },
    'hiem-muon': {
      title: 'Chia Sẻ Người Bệnh Hiếm Muộn Nữ Giới',
      description: 'Chia sẻ người bệnh thuộc nhóm hỗ trợ hiếm muộn nữ giới.',
      icon: 'fa-baby',
      badgeLabel: 'Hiếm Muộn Nữ Giới',
      feedbacks: [
        {
          videoId: 'ovApYuw0-5Y',
          videoTitle: 'Chị Vân chia sẻ cảm nhận và hy vọng trên hành trình tìm con',
          name: 'Chị Vân',
          label: 'Cảm nhận và hy vọng trên hành trình tìm con',
          text: 'Chị Vân chia sẻ cảm nhận cá nhân và những hy vọng của mình trong hành trình tìm con. Mỗi trường hợp hiếm muộn cần được thăm khám, đánh giá nguyên nhân và tư vấn riêng.',
          detailUrl: '/chia-se-nguoi-benh/hiem-muon/chi-van-chia-se-cam-nhan-va-hy-vong-tren-hanh-trinh-tim-con/'
        },
        {
          videoId: 'xk1sB-nDe2I',
          videoTitle: 'Hành trình hiếm muộn của hai chị em tại Thanh Hóa',
          name: 'Hai chị em tại Thanh Hóa',
          label: 'Hai hành trình tìm con',
          text: 'Hai chị em tại Thanh Hóa kể lại trải nghiệm trong hành trình tìm con. Theo lời chia sẻ trong video, cả hai từng gặp tình trạng liên quan đến tắc vòi trứng; một trường hợp kèm dính buồng tử cung. Đây là trải nghiệm cá nhân do hai chị trực tiếp chia sẻ.',
          detailUrl: '/chia-se-nguoi-benh/hiem-muon/hai-chi-em-thanh-hoa-chia-se-hanh-trinh-hiem-muon/'
        },
        {
          videoId: 'Nw2WBJ7wLgw',
          videoTitle: 'Chị Yến chia sẻ những khó khăn trong hành trình tìm con',
          name: 'Chị Yến',
          label: 'Những khó khăn trong hành trình tìm con',
          text: 'Chị Yến chia sẻ những khó khăn và áp lực từ gia đình trong hành trình tìm con. Đây là trải nghiệm cá nhân do chị trực tiếp chia sẻ.',
          detailUrl: '/chia-se-nguoi-benh/hiem-muon/chi-yen-chia-se-nhung-kho-khan-trong-hanh-trinh-tim-con/'
        },
        {
          videoId: 'a-jSbPSmweQ',
          videoTitle: 'Chị Hoa chia sẻ hành trình chăm sóc sức khỏe trong thời gian hiếm muộn',
          name: 'Chị Hoa – TP. Thái Nguyên',
          label: 'Chia sẻ hành trình sau 4 năm hiếm muộn',
          text: 'Trong video, chị Hoa kể lại thời gian mong con, việc từng được thông báo tắc hai bên vòi trứng và hành trình chăm sóc sức khỏe trước khi có em bé. Đây là trải nghiệm cá nhân do chị trực tiếp chia sẻ.',
          detailUrl: '/chia-se-nguoi-benh/hiem-muon/chi-hoa-thai-nguyen-chia-se-hanh-trinh-sau-4-nam-hiem-muon/'
        }
      ]
    },
    'xuong-khop': {
      title: 'Chia Sẻ Người Bệnh Cơ Xương Khớp',
      description: 'Chia sẻ người bệnh thuộc nhóm cơ xương khớp được trình bày riêng tại đây.',
      icon: 'fa-bone', badgeLabel: 'Cơ Xương Khớp', feedbacks: []
    },
    'benh-u': {
      title: 'Chia Sẻ Hỗ Trợ Người Bệnh U',
      description: 'Chia sẻ thuộc nhóm hỗ trợ nâng cao thể trạng người bệnh u.',
      icon: 'fa-shield-virus',
      badgeLabel: 'Hỗ Trợ Người Bệnh U',
      feedbacks: [{
        videoId: 'ZAiXaWDun9Q',
        videoTitle: 'Bác Phạm Viết Thành chia sẻ quá trình hỗ trợ thể trạng sau điều trị K phổi',
        name: 'Bác Phạm Viết Thành – Người bệnh K phổi',
        label: 'Hỗ trợ thể trạng sau điều trị K phổi',
        text: 'Bác Phạm Viết Thành kể lại trải nghiệm cá nhân khi tìm đến chương trình hỗ trợ thể trạng sau điều trị K phổi. Những thay đổi được nêu trong video là cảm nhận do người bệnh tự thuật, không phải kết luận về hiệu quả điều trị và không thay thế theo dõi chuyên khoa ung bướu.',
        detailUrl: '/chia-se-nguoi-benh/ho-tro-nguoi-benh-u/bac-pham-viet-thanh-chia-se-ho-tro-the-trang-sau-dieu-tri-k-phoi/'
      }]
    }
  };

  const key = document.body.dataset.feedbackCategory;
  const category = categories[key] || categories['suy-gian-tinh-mach'];
  document.title = category.title + ' | YHCT Phạm Bá Tuân';

  const feedbacksHtml = category.feedbacks.length ? `
    <section class="section-padding" style="background:var(--bg-page);">
      <div class="container"><div class="section-header"><span class="section-badge">Chia sẻ người bệnh</span><h2 class="section-title">Video Và Chia Sẻ Thực Tế</h2></div>
        <div class="patient-story-compact-grid">${category.feedbacks.map(feedback => `
          <article class="patient-story-card">
            ${feedback.videoId
              ? `<div class="video-embed-wrapper"><iframe data-external-src="https://www.youtube-nocookie.com/embed/${feedback.videoId}" title="${feedback.videoTitle || feedback.name}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
              : `<div class="patient-story-media"><span class="patient-story-video-icon"><i class="fa-brands fa-youtube"></i></span><strong>Video chia sẻ sẽ được cập nhật</strong></div>`}
            <div class="patient-story-body">
              <div class="patient-story-head">
                <div class="patient-story-avatar"><i class="fa-solid fa-person-walking"></i></div>
                <div class="patient-story-heading"><h3 class="patient-story-name">${feedback.name}</h3><span class="patient-story-tag"><i class="fa-solid ${category.icon}"></i> ${feedback.label}</span></div>
              </div>
              <p class="patient-story-text">“${feedback.text}”</p>
              <a class="patient-story-detail-link" href="${feedback.detailUrl}"${feedback.detailExternal ? ' target="_blank" rel="noopener noreferrer"' : ''} aria-label="${feedback.detailLabel || `Xem chia sẻ của ${feedback.name}`}">${feedback.detailLabel || 'Xem chia sẻ chi tiết'} <i class="fa-solid fa-arrow-right" aria-hidden="true"></i></a>
            </div>
          </article>`).join('')}
        </div>
        <p class="patient-feedback-disclaimer">Nội dung được trình bày theo lời người tham gia trong từng video và chỉ phản ánh trải nghiệm cá nhân, không phải bằng chứng về hiệu quả điều trị hay kết quả áp dụng cho người khác. Người bệnh cần được thăm khám, chẩn đoán và theo dõi bởi người hành nghề phù hợp; không trì hoãn hoặc thay thế phác đồ đang được chỉ định.</p>
      </div>
    </section>` : `
    <section class="section-padding" style="background:var(--bg-page);"><div class="container"><div style="max-width:720px;margin:auto;padding:56px 24px;text-align:center;background:#fff;border:1px solid var(--border-color);border-radius:var(--radius-lg);"><i class="fa-solid ${category.icon}" style="font-size:2.5rem;color:var(--primary);margin-bottom:16px;"></i><h2>Đang cập nhật chia sẻ</h2><p style="color:var(--text-muted);">Hiện chưa có chia sẻ được xác minh thuộc đúng nhóm bệnh này. Nội dung sẽ được bổ sung sau và không lấy lặp từ nhóm khác.</p></div></div></section>`;

  document.body.innerHTML = `
    <div class="top-bar"><div class="container top-bar-inner"><div class="top-bar-info"><div class="top-bar-item"><i class="fa-solid fa-phone-volume"></i><span>Hotline: <a href="tel:0865666261"><strong>0865.666.261</strong></a></span></div><div class="top-bar-item"><i class="fa-solid fa-location-dot"></i><span><a class="top-bar-address-link" href="https://maps.app.goo.gl/YcEXzSeFVz9KftD2A" target="_blank" rel="noopener noreferrer" aria-label="Mở Google Maps Cơ sở 1 tại Hưng Yên">Cơ sở 1: Hưng Yên</a><span aria-hidden="true"> · </span><a class="top-bar-address-link" href="https://maps.app.goo.gl/VXQwNeArwLVpUHRD7" target="_blank" rel="noopener noreferrer" aria-label="Mở Google Maps Cơ sở 2 tại The Manor Central Park, Hà Nội">Cơ sở 2: The Manor Central Park, Hà Nội</a></span></div></div></div></div>
    <header class="site-header"><div class="container header-inner"><a href="../index.html" class="brand-logo"><div class="logo-symbol"><img src="../images/logo-pham-ba-tuan.png" alt="Logo Phòng chẩn trị YHCT Phạm Bá Tuân"></div><span class="logo-clinic-name"><span class="logo-clinic-name-top">Phòng Chẩn trị Y học cổ truyền</span><span class="logo-clinic-name-main">Phạm Bá Tuân</span></span></a>
      <nav class="nav-menu"><div class="nav-item"><a href="../index.html" class="nav-link">Trang Chủ</a></div><div class="nav-item"><a href="gioi-thieu.html" class="nav-link">Giới Thiệu</a></div><div class="nav-item"><a href="/chuyen-khoa" class="nav-link">Chuyên Khoa Điều Trị</a></div><div class="nav-item"><a href="/chia-se-nguoi-benh" class="nav-link active">Chia Sẻ Người Bệnh</a></div><div class="nav-item"><a href="tin-tuc.html" class="nav-link">Tin Tức</a></div><div class="nav-item"><a href="lien-he.html" class="nav-link">Liên Hệ</a></div><div class="nav-item"><a href="tuyen-dung.html" class="nav-link">Tuyển Dụng</a></div></nav>
      <div class="header-actions"><button class="search-toggle-btn" data-modal-target="searchModal" title="Tìm kiếm"><i class="fa-solid fa-magnifying-glass"></i></button><a href="../index.html#dat-lich" class="btn btn-gold"><i class="fa-solid fa-calendar-check"></i><span>Đặt Lịch Khám</span></a></div></div></header>
    <main><section style="background:linear-gradient(135deg,#083427,#0D4E3A);padding:65px 0;color:#fff;text-align:center;"><div class="container"><span class="section-badge" style="background:rgba(198,154,57,.25);color:var(--gold-light);border-color:var(--gold);"><i class="fa-solid ${category.icon}"></i> Phân loại riêng</span><h1 style="color:#fff;margin-top:10px;">${category.title}</h1><p style="color:#D1E5DE;max-width:720px;margin:12px auto 0;">${category.description}</p></div></section>${feedbacksHtml}</main>
    <footer class="site-footer"><div class="container" style="text-align:center;"><h3 style="color:#fff;">Phòng Chẩn Trị YHCT Phạm Bá Tuân</h3><p style="color:#D1E5DE;">Hotline: 0865.666.261<br>Cơ sở 1: Xóm 3, thôn Liên Hồng, xã Tân Thuận, tỉnh Hưng Yên<br>Cơ sở 2: Số 7 Central Street, tiểu khu Sunrise C, Khu đô thị The Manor Central Park, phường Định Công, Hà Nội</p></div></footer>
    <div class="toast-container" id="toastContainer"></div>`;
})();
