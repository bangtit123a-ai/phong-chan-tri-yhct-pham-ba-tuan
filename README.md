# Phòng Chẩn trị Y học cổ truyền Phạm Bá Tuân

Website tĩnh giới thiệu Phòng Chẩn trị YHCT Phạm Bá Tuân, bốn nhóm chuyên khoa, đội ngũ, cẩm nang sức khỏe, chia sẻ người bệnh và biểu mẫu đăng ký lịch khám.

## Cấu trúc chính

- `index.html`: trang chủ.
- `pages/chuyen-khoa.html`: trang tổng hợp bốn chuyên khoa.
- `pages/chuyen-khoa-*.html`: bốn trang chuyên khoa độc lập.
- `pages/tin-tuc.html`, `pages/cam-nang.html`: trang tổng hợp nội dung.
- `pages/bai-viet-*.html`: trang tĩnh riêng cho từng bài viết.
- `pages/phan-hoi*.html`: chia sẻ người bệnh được phân loại theo nhóm bệnh.
- `pages/chinh-sach-bao-mat.html`, `pages/dieu-khoan-su-dung.html`, `pages/quy-dinh-tham-kham.html`: thông tin pháp lý và quyền riêng tư của website.
- `js/consent-mode.js`: thiết lập Consent Mode v2 đồng bộ trước GTM và khôi phục lựa chọn đã lưu.
- `js/main.js`: giao diện dùng chung, bộ lọc, biểu mẫu, đo lường sự kiện và bộ đếm lượt đọc.
- `functions/api/`: API Cloudflare Pages cho lịch khám, tuyển dụng và lượt đọc.
- `migrations-leads/`: migration, kiểm thử và hướng dẫn vận hành kho lead D1.
- `scripts/generate-article-pages.mjs`: tạo lại các trang bài viết, sitemap và redirect từ nguồn bài trong `js/main.js`.
- `scripts/audit-site.mjs`: kiểm tra nhất quán toàn bộ HTML, tài nguyên, schema, consent, form và cấu hình deploy.
- `scripts/build-dist.ps1`: dựng lại thư mục `dist` sạch, có kiểm tra đường dẫn và số lượng HTML.

## Nguyên tắc nội dung

- Nội dung sức khỏe chỉ mang tính tham khảo, không thay thế thăm khám, chẩn đoán hoặc chỉ định của người hành nghề có thẩm quyền.
- Không công bố cam kết khỏi bệnh, thời gian hiệu quả cố định hoặc kết quả áp dụng cho mọi người.
- Chia sẻ người bệnh phải được phân loại đúng nhóm và kèm lưu ý kết quả có thể khác nhau.
- Không đưa giao diện xuất bản bài viết hoặc quản trị nội dung ra website công khai.
- Không gửi họ tên, số điện thoại hay nội dung triệu chứng sang Google Tag Manager.
- Chỉ đưa các trường nguồn truy cập đã cho phép (`utm_*`, `gclid`, `fbclid`) vào lớp dữ liệu đo lường sau khi giới hạn định dạng. Biểu mẫu đặt lịch và tuyển dụng gửi kèm dấu thời gian đồng ý, phiên bản chính sách và mã chống gửi trùng.
- Biểu mẫu đặt lịch và tuyển dụng render Cloudflare Turnstile theo chế độ explicit, lần lượt với action `appointment` và `recruitment`; hai luồng dùng chung một loader và site key công khai có thể được ghi đè bằng meta `turnstile-site-key` hoặc `window.PBT_TURNSTILE_SITE_KEY`. API từ chối biểu mẫu nếu thiếu token hoặc thiếu `TURNSTILE_SECRET`.
- Google Tag Manager chỉ được tải sau khi người dùng chọn “Đồng ý”; chuyển lại “Chỉ cần thiết” sẽ tải lại trang để dừng các thẻ đo lường trong phiên hiện tại.
- Tất cả HTML tải `js/consent-mode.js` đồng bộ trước GTM. Consent Mode v2 mặc định từ chối `ad_storage`, `analytics_storage`, `ad_user_data`, `ad_personalization`; chỉ `functionality_storage` và `security_storage` được cấp mặc định.
- Không dùng iframe GTM `noscript`, vì khi JavaScript bị tắt thì website không thể đọc hoặc cập nhật lựa chọn quyền riêng tư trước khi iframe gửi yêu cầu.
- Banner có hai lựa chọn “Đồng ý” và “Chỉ cần thiết”. Người dùng có thể mở lại bằng nút “Cài đặt cookie” ở footer; mỗi thay đổi tạo sự kiện `consent_choice_updated` không chứa PII.
- YouTube và Google Maps dùng `data-external-src`: iframe chỉ nhận `src` sau khi có quyền đo lường hoặc khi người dùng bấm nút tải riêng tại placeholder. Thumbnail video được phục vụ từ `images/video-thumbnails/`.
- GET tổng lượt đọc bài viết vẫn công khai; localStorage và POST tăng lượt chỉ chạy sau khi có quyền đo lường. Chọn “Chỉ cần thiết” sẽ xóa các khóa `yhct_article_read_*` và dừng đăng ký lượt đọc.

## Chạy và kiểm tra cục bộ

Mở bằng Live Server để xem các trang tĩnh. Để kiểm tra redirect và Pages Functions, dùng Wrangler Pages ở thư mục dự án.

Tạo lại các trang bài viết sau khi sửa dữ liệu bài:

```powershell
node scripts/generate-article-pages.mjs
```

Kiểm tra cú pháp JavaScript:

```powershell
node --check js/main.js
node --check js/consent-mode.js
node --check js/search-modal.js
node --check js/feedback-category.js
node --check functions/api/appointments.js
node --check functions/api/recruitment.js
node --check functions/api/article-views.js
node migrations-leads/appointments.test.mjs
node scripts/test-privacy-gates.mjs
node scripts/audit-site.mjs
```

Dựng gói deploy sau khi toàn bộ kiểm tra đạt:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-dist.ps1
```

## Cấu hình Cloudflare

- `TELEGRAM_BOT_TOKEN`: bot nhận đăng ký lịch khám.
- `TELEGRAM_RECRUITMENT_BOT_TOKEN`: bot nhận hồ sơ tuyển dụng.
- `TELEGRAM_CHAT_ID`: cuộc trò chuyện nhận thông báo.
- `TURNSTILE_SECRET`: khóa bí mật dùng để kiểm tra token Turnstile ở máy chủ.
- `ARTICLE_VIEWS_DB`: D1 binding cho lượt đọc thật của bài viết.
- `LEADS_DB`: D1 binding lưu yêu cầu đặt lịch, consent, attribution và trạng thái tiếp nhận.
- `LEADS_HASH_SECRET`: khóa HMAC ổn định cho idempotency, chống trùng và rate limit; không đổi nếu chưa có kế hoạch xoay khóa.

Các giá trị bí mật chỉ được lưu bằng Cloudflare Secrets, không ghi vào HTML hoặc JavaScript phía trình duyệt.

Chi tiết về lifecycle lead, trạng thái Telegram, cleanup D1 và yêu cầu lưu/xóa bản sao Telegram nằm trong `migrations-leads/README.md`.
