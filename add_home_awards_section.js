const fs = require('fs');
const path = require('path');

const projectRoot = __dirname;
const indexPath = path.join(projectRoot, 'index.html');
let indexHtml = fs.readFileSync(indexPath, 'utf8');

const awardSectionHtml = `
  <!-- ==========================================================================
       AWARDS & CERTIFICATES HIGHLIGHT SECTION (GIẢI THƯỞNG & BẰNG KHEN)
       ========================================================================== -->
  <section class="section-padding awards-home-section" id="giai-thuong" style="background: #FFFFFF;">
    <div class="container">
      <div class="section-header">
        <span class="section-badge">Danh Hiệu &amp; Ghi Nhận</span>
        <h2 class="section-title">Giải Thưởng &amp; Bằng Khen Danh Dự</h2>
        <p class="section-subtitle">
          Minh chứng cho y đức chuẩn mực, năng lực chuyên môn và sự công nhận từ Trung ương Hội Đông y Việt Nam cùng các tổ chức quốc tế.
        </p>
      </div>

      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 20px; margin-bottom: 32px;">
        <!-- Card 1: Bằng khen TW Hội Đông Y - Phòng khám -->
        <a href="/gioi-thieu/giai-thuong-bang-khen" class="award-home-card" style="display: flex; flex-direction: column; background: var(--bg-page); border-radius: var(--radius-lg); overflow: hidden; border: 1px solid var(--border-color); text-decoration: none; color: inherit; transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;">
          <div style="height: 200px; background: #FAF8F5; display: flex; align-items: center; justify-content: center; padding: 12px; border-bottom: 1px solid var(--border-color);">
            <img src="/images/bang-khen-tw-hoi-dong-y-viet-nam-tieu-bieu-toan-quoc.jpg" alt="Bằng khen Trung ương Hội Đông y Việt Nam" width="1024" height="768" loading="lazy" decoding="async" style="max-height: 175px; width: auto; max-width: 100%; object-fit: contain; border-radius: 4px; box-shadow: 0 2px 6px rgba(0,0,0,0.08);">
          </div>
          <div style="padding: 16px; flex: 1; display: flex; flex-direction: column;">
            <span style="font-size: 0.72rem; font-weight: 700; color: #991B1B; background: #FEE2E2; padding: 2px 8px; border-radius: var(--radius-full); display: inline-block; width: fit-content; margin-bottom: 6px; text-transform: uppercase;">TW HỘI ĐÔNG Y</span>
            <h4 style="color: var(--primary); font-size: 0.98rem; font-weight: 700; margin-bottom: 4px; line-height: 1.35;">Phòng Khám YHCT Tiêu Biểu Toàn Quốc</h4>
            <p style="color: #64748B; font-size: 0.82rem; line-height: 1.5; margin: 0;">Do Chủ tịch TW Hội Đông y Việt Nam trao tặng vì thành tích xuất sắc.</p>
          </div>
        </a>

        <!-- Card 2: Cúp Top 10 Thầy thuốc tiêu biểu Châu Á - Thái Bình Dương -->
        <a href="/gioi-thieu/giai-thuong-bang-khen" class="award-home-card" style="display: flex; flex-direction: column; background: var(--bg-page); border-radius: var(--radius-lg); overflow: hidden; border: 1px solid var(--border-color); text-decoration: none; color: inherit; transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;">
          <div style="height: 200px; background: linear-gradient(180deg, #FAF8F5 0%, #F3EFE6 100%); display: flex; align-items: center; justify-content: center; padding: 12px; border-bottom: 1px solid var(--border-color);">
            <img src="/images/cup-top-10-thay-thuoc-tieu-bieu-chau-a-thai-binh-duong.jpg" alt="Top 10 Thầy thuốc tiêu biểu Châu Á - Thái Bình Dương" width="682" height="1024" loading="lazy" decoding="async" style="max-height: 175px; width: auto; max-width: 100%; object-fit: contain; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.1));">
          </div>
          <div style="padding: 16px; flex: 1; display: flex; flex-direction: column;">
            <span style="font-size: 0.72rem; font-weight: 700; color: #854D0E; background: #FEF9C3; padding: 2px 8px; border-radius: var(--radius-full); display: inline-block; width: fit-content; margin-bottom: 6px; text-transform: uppercase;">QUỐC TẾ</span>
            <h4 style="color: var(--primary); font-size: 0.98rem; font-weight: 700; margin-bottom: 4px; line-height: 1.35;">Top 10 Thầy Thuốc Châu Á - Thái Bình Dương</h4>
            <p style="color: #64748B; font-size: 0.82rem; line-height: 1.5; margin: 0;">Vinh danh Thầy thuốc Phạm Bá Tuân trong phong trào y học khu vực.</p>
          </div>
        </a>

        <!-- Card 3: Cúp Lương Y Nổi Tiếng Hội Nhập Toàn Cầu -->
        <a href="/gioi-thieu/giai-thuong-bang-khen" class="award-home-card" style="display: flex; flex-direction: column; background: var(--bg-page); border-radius: var(--radius-lg); overflow: hidden; border: 1px solid var(--border-color); text-decoration: none; color: inherit; transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;">
          <div style="height: 200px; background: linear-gradient(180deg, #FAF8F5 0%, #F3EFE6 100%); display: flex; align-items: center; justify-content: center; padding: 12px; border-bottom: 1px solid var(--border-color);">
            <img src="/images/cup-luong-y-noi-tieng-hoi-nhap-toan-cau.jpg" alt="Lương y nổi tiếng hội nhập toàn cầu" width="682" height="1024" loading="lazy" decoding="async" style="max-height: 175px; width: auto; max-width: 100%; object-fit: contain; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.1));">
          </div>
          <div style="padding: 16px; flex: 1; display: flex; flex-direction: column;">
            <span style="font-size: 0.72rem; font-weight: 700; color: #1E40AF; background: #DBEAFE; padding: 2px 8px; border-radius: var(--radius-full); display: inline-block; width: fit-content; margin-bottom: 6px; text-transform: uppercase;">VIỆT NAM – ASEAN – NHẬT BẢN</span>
            <h4 style="color: var(--primary); font-size: 0.98rem; font-weight: 700; margin-bottom: 4px; line-height: 1.35;">Lương Y Nổi Tiếng Hội Nhập Toàn Cầu</h4>
            <p style="color: #64748B; font-size: 0.82rem; line-height: 1.5; margin: 0;">Tôn vinh đóng góp đưa tinh hoa Nam y vươn tầm giao lưu quốc tế.</p>
          </div>
        </a>

        <!-- Card 4: Bằng khen TW Hội Đông Y - Y Sĩ Phạm Bá Lin -->
        <a href="/gioi-thieu/giai-thuong-bang-khen" class="award-home-card" style="display: flex; flex-direction: column; background: var(--bg-page); border-radius: var(--radius-lg); overflow: hidden; border: 1px solid var(--border-color); text-decoration: none; color: inherit; transition: transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease;">
          <div style="height: 200px; background: #FAF8F5; display: flex; align-items: center; justify-content: center; padding: 12px; border-bottom: 1px solid var(--border-color);">
            <img src="/images/bang-khen-tw-hoi-dong-y-y-si-pham-ba-lin.jpg" alt="Bằng khen Y sĩ YHCT Phạm Bá Lin" width="1024" height="768" loading="lazy" decoding="async" style="max-height: 175px; width: auto; max-width: 100%; object-fit: contain; border-radius: 4px; box-shadow: 0 2px 6px rgba(0,0,0,0.08);">
          </div>
          <div style="padding: 16px; flex: 1; display: flex; flex-direction: column;">
            <span style="font-size: 0.72rem; font-weight: 700; color: #166534; background: #DCFCE7; padding: 2px 8px; border-radius: var(--radius-full); display: inline-block; width: fit-content; margin-bottom: 6px; text-transform: uppercase;">DANH HIỆU TOÀN QUỐC</span>
            <h4 style="color: var(--primary); font-size: 0.98rem; font-weight: 700; margin-bottom: 4px; line-height: 1.35;">Thầy Thuốc Đông Y Tiêu Biểu Toàn Quốc</h4>
            <p style="color: #64748B; font-size: 0.82rem; line-height: 1.5; margin: 0;">Trao tặng Y sĩ YHCT Phạm Bá Lin vì thành tích bảo tồn Đông y.</p>
          </div>
        </a>
      </div>

      <div style="text-align: center;">
        <a href="/gioi-thieu/giai-thuong-bang-khen" class="btn btn-primary btn-lg">
          <i class="fa-solid fa-award" aria-hidden="true"></i> Xem Toàn Bộ Giải Thưởng &amp; Bằng Khen
        </a>
      </div>
    </div>
  </section>
`;

// Insert right before pricing section
if (!indexHtml.includes('id="giai-thuong"')) {
  indexHtml = indexHtml.replace(
    /<!-- =+\s*TRANSPARENT PRICE LIST/i,
    awardSectionHtml + '\n  <!-- ==========================================================================\n       TRANSPARENT PRICE LIST'
  );
  fs.writeFileSync(indexPath, indexHtml, 'utf8');
  console.log('Inserted awards section into index.html');
} else {
  console.log('Section already exists');
}
