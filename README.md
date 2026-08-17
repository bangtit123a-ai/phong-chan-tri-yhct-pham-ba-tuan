# PHÒNG CHẨN TRỊ Y HỌC CỔ TRUYỀN PHẠM BÁ TUÂN

Website phòng khám chuyên khoa Y Học Cổ Truyền cao cấp, được thiết kế và xây dựng theo phong cách hiện đại, sang trọng và chuẩn mực y khoa lấy cảm hứng từ **Bernard Healthcare (bernard.vn)**.

---

## 🌟 TÍNH NĂNG NỔI BẬT

1. **Giao diện chuẩn y khoa cao cấp & Tinh gọn**:
   - Header được thiết kế hài hòa, loại bỏ các nút dư thừa, menu rõ ràng chuẩn mực.
   - Tông màu biểu trưng: Xanh ngọc thảo dược hoàng gia (`#0D4E3A`), Vàng kim hoàng gia (`#C69A39`) và Nền lụa ấm (`#FBF9F5`).
   - Font chữ sang trọng: *Playfair Display*, *Plus Jakarta Sans*, *Be Vietnam Pro*.
   - Chuẩn Responsive 100% trên mọi thiết bị (Desktop, Laptop, Tablet, Mobile).

2. **Chuyên Mục Tin Tức & Hệ Thống Đăng Bài Viết Mới (News & Blog Publishing Hub)**:
   - Trang tin tức chuyên sâu (`pages/tin-tuc.html`) với bộ lọc danh mục và thanh tìm kiếm trực tiếp.
   - **Chức năng "Đăng Bài Viết Mới"**: Modal trực quan cho phép bác sĩ / ban biên tập nhập tiêu đề, chuyên mục, tác giả, ảnh, tóm tắt và nội dung để xuất bản ngay lập tức mà không cần code!
   - Trang chi tiết bài viết (`pages/chi-tiet-tin-tuc.html`) chuẩn SEO y khoa với mục lục tự động và khung thông tin tác giả bác sĩ.

3. **Khung Đặt Lịch Hẹn Khám Nhanh (Rapid Booking Bar)**:
   - Đặt lịch hẹn ngay dưới banner Hero với đầy đủ thông tin: Họ tên, Số điện thoại, Chuyên khoa, Ngày giờ khám.
   - Lưu trữ tự động vào `localStorage` và tạo mã phiếu khám (`PT-XXXXXX`).

4. **Quy trình 4 Bước Tứ Chẩn Chuẩn Đông Y**:
   - Trình bày trực quan quy trình: **Vọng chẩn** (Quan sát thần sắc & thiệt chẩn) - **Văn chẩn** (Lắng nghe & ngửi) - **Vấn chẩn** (Hỏi cặn kẽ căn nguyên) - **Thiết chẩn** (Bắt mạch 3 bộ Thốn - Quan - Xích & xúc chẩn kinh huyệt).

5. **4 Chuyên Khoa Điều Trị Mũi Nhọn (Thuần YHCT - 100% Thảo Dược Tự Nhiên)**:
   - **Suy Giãn Tĩnh Mạch**: Phục hồi van tĩnh mạch, hoạt huyết thông lạc, ngâm chân thảo dược hoàng cung.
   - **Tắc Vòi Trứng – Hiếm Muộn**: Ôn kinh thông lạc, trục ứ tiêu viêm khai thông vòi trứng tự nhiên, bổ thận dưỡng noãn.
   - **Bệnh Lý Xương Khớp**: Cấy chỉ ngũ hành tự tiêu, nắn chỉnh giải áp cột sống, bài thuốc bổ can thận gia truyền.
   - **Hỗ Trợ Người Bệnh U (Phù Chính Khu Tà)**: Bồi bổ đại nguyên khí, nâng cao hệ miễn dịch tự thân, giải độc tiêu tích kết bằng thảo dược thượng phẩm.

6. **Đội ngũ Thầy thuốc & Lương Y Đầu Ngành**:
   - Thầy thuốc Ưu tú Phạm Bá Tuân, Lương Y Nguyễn Văn Hoàng, Lương Y Trần Thị Kim Oanh với tính năng Đặt lịch trực tiếp theo từng danh y.

7. **Bảng giá dịch vụ công khai & Bộ lọc tìm kiếm thông minh**:
   - Tra cứu giá khám, châm cứu, cấy chỉ, bốc thuốc theo chuyên mục và từ khóa trực tiếp.

8. **Hệ thống Tra cứu Hồ Sơ Bệnh Án & Modal Tìm kiếm toàn trang**:
   - Giúp bệnh nhân dễ dàng tra cứu lại lịch khám, đơn thuốc và phác đồ điều trị.

9. **Các nút tương tác nổi (Floating Action Buttons)**:
   - Chat Zalo, Gọi Hotline, Đặt lịch nhanh và Nút cuộn lên đầu trang (Back to Top).

---

## 📁 CẤU TRÚC THƯ MỤC DỰ ÁN

```text
phong-chan-tri-yhct-pham-ba-tuan/
│
├── index.html                   # Trang chủ chính (Landing page đầy đủ chức năng)
├── README.md                    # Hướng dẫn sử dụng & mở trên VS Code
│
├── css/
│   └── style.css                # Toàn bộ hệ thống Design System & hiệu ứng CSS
│
├── js/
│   └── main.js                  # Toàn bộ logic tương tác, Carousel, Modal, Quản lý & Đăng bài viết
│
├── pages/
│   ├── tin-tuc.html             # Chuyên mục Tin Tức, Cẩm Nang & Đăng Bài Mới
│   ├── chi-tiet-tin-tuc.html    # Trang Chi tiết bài viết chuẩn SEO y khoa
│   ├── gioi-thieu.html          # Trang Về Chúng Tôi, Lịch sử & Tôn chỉ
│   ├── dich-vu.html             # Trang Chi tiết Chuyên khoa & Liệu trình
│   ├── doi-ngu-bac-si.html      # Trang Danh bạ Bác sĩ & Lương y
│   ├── duoc-lieu.html           # Trang Vườn Dược Liệu GACP & Sắc thuốc
│   └── lien-he.html             # Trang Liên hệ & Chỉ đường
│
└── images/                      # Thư mục chứa hình ảnh phòng khám & logo
```

---

## 🚀 HƯỚNG DẪN MỞ VÀ CHẠY TRÊN VS CODE

### Cách 1: Sử dụng Live Server Extension (Khuyên dùng)
1. Mở phần mềm **Visual Studio Code (VS Code)**.
2. Chọn menu **File** -> **Open Folder...** (hoặc phím tắt `Ctrl + K, Ctrl + O`).
3. Chọn thư mục dự án: `C:\Users\Admin\.gemini\antigravity\scratch\phong-chan-tri-yhct-pham-ba-tuan`.
4. Nếu chưa cài extension **Live Server**, vào mục Extensions (`Ctrl + Shift + X`), gõ tìm `Live Server` và nhấn **Install**.
5. Nhấp chuột phải vào tệp [index.html](file:///C:/Users/Admin/.gemini/antigravity/scratch/phong-chan-tri-yhct-pham-ba-tuan/index.html) và chọn **Open with Live Server** (hoặc nhấn nút **Go Live** ở góc dưới cùng bên phải màn hình VS Code).
6. Trình duyệt sẽ tự động mở trang web với đầy đủ hiệu ứng tương tác.

### Cách 2: Mở trực tiếp trên Trình duyệt
- Truy cập vào thư mục dự án trên máy tính, nhấp đúp chuột vào file `index.html` để mở ngay trên Chrome, Edge, Safari hoặc Firefox mà không cần cài đặt thêm bất kỳ phần mềm máy chủ nào.
