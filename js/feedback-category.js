(function () {
  const categories = {
    'suy-gian-tinh-mach': {
      title: 'Phản Hồi Người Bệnh Suy Giãn Tĩnh Mạch',
      description: 'Video và chia sẻ thực tế được phân loại riêng cho nhóm suy giãn tĩnh mạch.',
      icon: 'fa-heart-pulse',
      badgeLabel: 'Suy Giãn Tĩnh Mạch',
      feedbacks: [
        {
          name: 'Chị Đỗ Thị Hòa – 51 tuổi, Gia Lai',
          label: 'Cải thiện suy giãn tĩnh mạch',
          text: 'Chị Đỗ Thị Hòa, 51 tuổi, Gia Lai từng bị giãn tĩnh mạch với tình trạng chân sưng, đau nhức, tê và đi lại khó khăn. Theo chia sẻ của chị, sau khi sử dụng liệu trình tại Phòng Chẩn trị YHCT Phạm Bá Tuân, các triệu chứng dần cải thiện và hiện chị đã có thể đi lại, làm việc bình thường.'
        },
        {
          videoId: 'Nep0B4HqH8o',
          name: 'Phản hồi sau liệu trình phục hồi van tĩnh mạch chi dưới',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Bệnh nhân chia sẻ cảm nhận đôi chân nhẹ nhàng, hết tê buốt và tan phù nề rõ rệt.'
        },
        {
          videoId: 'zEXE40EyIUQ',
          name: 'Hết chuột rút ban đêm & gân xanh lặn dần tự nhiên',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Chia sẻ kinh nghiệm điều trị kiên trì bằng thảo dược Đông y kết hợp ngâm chân thảo dược.'
        },
        {
          videoId: 'JCM9sD2S6gk',
          name: 'Cảm nhận chân không còn nặng trĩu sau 1 tháng điều trị',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Hành trình tìm lại sự thoải mái khi vận động và đi lại hàng ngày không đau nhức.'
        },
        {
          videoId: 'EFlUTz0b1y0',
          name: 'Niềm vui của người bệnh sau khi tin tưởng điều trị YHCT',
          label: 'Suy Giãn Tĩnh Mạch',
          text: 'Lời cảm ơn chân thành gửi tới Ông Phạm Bá Tuân và đội ngũ thầy thuốc phòng khám.'
        }
      ]
    },
    'hiem-muon': {
      title: 'Phản Hồi Người Bệnh Hiếm Muộn Nữ Giới',
      description: 'Câu chuyện người bệnh thuộc nhóm hỗ trợ hiếm muộn nữ giới.',
      icon: 'fa-baby',
      badgeLabel: 'Hiếm Muộn Nữ Giới',
      feedbacks: [{
        videoId: 'a-jSbPSmweQ',
        videoTitle: 'Chị Hoa – Có em bé sau 4 năm hiếm muộn',
        name: 'Chị Hoa – TP. Thái Nguyên',
        label: 'Điều trị tắc vòi trứng, có em bé sau 4 năm hiếm muộn',
        text: 'Bị tắc hai bên vòi trứng và chưa có con suốt 4 năm cưới, chị Hoa đã quyết định hủy lịch mổ cắt vòi trứng để uống thuốc Đông y. Chỉ sau khi uống 3 thang thuốc và được tư vấn thử que, chị bất ngờ đón nhận kết quả 2 vạch. Hiện em bé đã 4 tuổi và chị mong muốn làm “minh chứng sống” để nhắn gửi các gia đình nên kiên trì, tin tưởng điều trị.'
      }]
    },
    'xuong-khop': {
      title: 'Phản Hồi Người Bệnh Cơ Xương Khớp',
      description: 'Câu chuyện người bệnh thuộc nhóm cơ xương khớp được trình bày riêng tại đây.',
      icon: 'fa-bone', badgeLabel: 'Cơ Xương Khớp', feedbacks: []
    },
    'benh-u': {
      title: 'Phản Hồi Hỗ Trợ Người Bệnh U',
      description: 'Câu chuyện thuộc nhóm hỗ trợ nâng cao thể trạng người bệnh u.',
      icon: 'fa-shield-virus',
      badgeLabel: 'Hỗ Trợ Người Bệnh U',
      feedbacks: [{
        videoId: 'ZAiXaWDun9Q',
        videoTitle: 'Từ Cơ Duyên Đến Hành Trình Hồi Phục Của Bệnh Nhân Phạm Viết Thành – K Phổi',
        name: 'Bác Phạm Viết Thành – Người bệnh K phổi',
        label: 'Hỗ trợ phục hồi thể trạng sau điều trị K phổi',
        text: 'Sau quá trình điều trị K phổi khiến cơ thể suy nhược, bác Phạm Viết Thành biết đến chương trình hỗ trợ người bệnh ung thư của Phòng Chẩn trị YHCT Phạm Bá Tuân qua một cơ duyên từ người thân. Theo chia sẻ trong video, sau một thời gian sử dụng thuốc hỗ trợ, bác cảm nhận tình trạng tê tay chân giảm, cơ thể có lực và thể trạng tốt hơn trước.'
      }]
    }
  };

  const key = document.body.dataset.feedbackCategory;
  const category = categories[key] || categories['suy-gian-tinh-mach'];
  document.title = category.title + ' | YHCT Phạm Bá Tuân';

  const feedbacksHtml = category.feedbacks.length ? `
    <section class="section-padding" style="background:var(--bg-page);">
      <div class="container"><div class="section-header"><span class="section-badge">Phản hồi người bệnh</span><h2 class="section-title">Video Và Chia Sẻ Thực Tế</h2></div>
        <div class="patient-story-compact-grid">${category.feedbacks.map(feedback => `
          <article class="patient-story-card">
            ${feedback.videoId
              ? `<div class="video-embed-wrapper"><iframe src="https://www.youtube-nocookie.com/embed/${feedback.videoId}" title="${feedback.videoTitle || feedback.name}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`
              : `<div class="patient-story-media"><span class="patient-story-video-icon"><i class="fa-brands fa-youtube"></i></span><strong>Video phản hồi sẽ được cập nhật</strong></div>`}
            <div class="patient-story-body">
              <div class="patient-story-head">
                <div class="patient-story-avatar"><i class="fa-solid fa-person-walking"></i></div>
                <div class="patient-story-heading"><h3 class="patient-story-name">${feedback.name}</h3><span class="patient-story-tag"><i class="fa-solid ${category.icon}"></i> ${feedback.label}</span></div>
              </div>
              <p class="patient-story-text">“${feedback.text}”</p>
            </div>
          </article>`).join('')}
        </div>
      </div>
    </section>` : `
    <section class="section-padding" style="background:var(--bg-page);"><div class="container"><div style="max-width:720px;margin:auto;padding:56px 24px;text-align:center;background:#fff;border:1px solid var(--border-color);border-radius:var(--radius-lg);"><i class="fa-solid ${category.icon}" style="font-size:2.5rem;color:var(--primary);margin-bottom:16px;"></i><h2>Đang cập nhật phản hồi</h2><p style="color:var(--text-muted);">Hiện chưa có nội dung phản hồi được xác minh thuộc đúng nhóm bệnh này. Nội dung sẽ được bổ sung sau và không lấy lặp từ nhóm khác.</p></div></div></section>`;

  document.body.innerHTML = `
    <div class="top-bar"><div class="container top-bar-inner"><div class="top-bar-info"><div class="top-bar-item"><i class="fa-solid fa-phone-volume"></i><span>Hotline: <a href="tel:0865666261"><strong>0865.666.261</strong></a></span></div><div class="top-bar-item"><i class="fa-solid fa-location-dot"></i><span>Địa chỉ: Xóm 3, Thôn Liên Hồng, xã Bách Thuận, Thái Bình</span></div></div></div></div>
    <header class="site-header"><div class="container header-inner"><a href="../index.html" class="brand-logo"><div class="logo-symbol"><img src="../images/logo-pham-ba-tuan.png" alt="Logo Phòng chẩn trị YHCT Phạm Bá Tuân"></div><span class="logo-clinic-name"><span class="logo-clinic-name-top">Phòng Chẩn trị Y học cổ truyền</span><span class="logo-clinic-name-main">Phạm Bá Tuân</span></span></a>
      <nav class="nav-menu"><div class="nav-item"><a href="../index.html" class="nav-link">Trang Chủ</a></div><div class="nav-item"><a href="gioi-thieu.html" class="nav-link">Giới Thiệu</a></div><div class="nav-item"><a href="/chuyen-khoa" class="nav-link">Chuyên Khoa Điều Trị</a></div><div class="nav-item"><a href="cam-nang.html" class="nav-link">Cẩm Nang Sức Khỏe</a></div><div class="nav-item"><a href="phan-hoi.html" class="nav-link active">Phản Hồi Người Bệnh</a></div><div class="nav-item"><a href="tin-tuc.html" class="nav-link">Tin Tức & Bài Viết</a></div><div class="nav-item"><a href="lien-he.html" class="nav-link">Liên Hệ</a></div><div class="nav-item"><a href="tuyen-dung.html" class="nav-link">Tuyển Dụng</a></div></nav>
      <div class="header-actions"><button class="search-toggle-btn" data-modal-target="searchModal" title="Tìm kiếm"><i class="fa-solid fa-magnifying-glass"></i></button><a href="../index.html#dat-lich" class="btn btn-gold"><i class="fa-solid fa-calendar-check"></i><span>Đặt Lịch Khám</span></a></div></div></header>
    <main><section style="background:linear-gradient(135deg,#083427,#0D4E3A);padding:65px 0;color:#fff;text-align:center;"><div class="container"><span class="section-badge" style="background:rgba(198,154,57,.25);color:var(--gold-light);border-color:var(--gold);"><i class="fa-solid ${category.icon}"></i> Phân loại riêng</span><h1 style="color:#fff;margin-top:10px;">${category.title}</h1><p style="color:#D1E5DE;max-width:720px;margin:12px auto 0;">${category.description}</p></div></section>${feedbacksHtml}</main>
    <footer class="site-footer"><div class="container" style="text-align:center;"><h3 style="color:#fff;">Phòng Chẩn Trị YHCT Phạm Bá Tuân</h3><p style="color:#D1E5DE;">Hotline: 0865.666.261 · Xóm 3, Thôn Liên Hồng, xã Bách Thuận, Thái Bình</p></div></footer>
    <div class="toast-container" id="toastContainer"></div>`;
})();
