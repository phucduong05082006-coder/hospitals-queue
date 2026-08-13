# Hệ thống lấy số khám bệnh — Bệnh viện ABC

Web App quản lý hàng đợi & lấy số thứ tự bệnh viện, xây dựng hoàn toàn bằng
HTML5 / CSS3 / JavaScript thuần (ES6+), dữ liệu lưu trong `localStorage`
(có fallback bộ nhớ khi trình duyệt chặn localStorage, ví dụ khi mở trực
tiếp bằng `file://`). Không dùng React/Vue/Angular/Bootstrap/Tailwind/jQuery
và không có backend.

## 1. Cách chạy

```
1. Mở thư mục hospital-queue/ bằng VS Code
2. Cài extension "Live Server" (nếu chưa có)
3. Chuột phải vào index.html -> "Open with Live Server"
```

> Lưu ý: nên chạy qua Live Server (http://127.0.0.1:5500) thay vì mở file
> trực tiếp (`file://...`) — một số trình duyệt chặn `localStorage` trên
> origin `file://`. Ứng dụng có cơ chế fallback sang bộ nhớ tạm nếu điều đó
> xảy ra, nhưng dữ liệu sẽ không được lưu lại sau khi tải lại trang.

Dữ liệu mẫu (10 khoa, 8-10 phòng, 30 bệnh nhân, 50 ticket, lịch sử...) được
tự động sinh vào `localStorage` trong lần chạy đầu tiên — xem `js/storage.js`.
File `data/data.json` là bản chụp tham khảo của cùng bộ dữ liệu mẫu đó.

## 2. Tài khoản demo

```
Quản trị viên (toàn quyền)
Username: admin
Password: 123456

Nhân viên (gọi số, quản lý hàng đợi, xem bệnh nhân)
Username: staff
Password: 123456
```

Người bệnh không cần đăng nhập — vào thẳng `index.html` để lấy số hoặc
`lookup.html` để tra cứu.

## 3. Cấu trúc thư mục

```
hospital-queue/
├── index.html      Trang chủ + luồng lấy số 4 bước
├── lookup.html      Tra cứu số thứ tự
├── display.html      Màn hình gọi số công cộng (đặt ở màn hình lớn tại sảnh)
├── login.html      Đăng nhập nhân viên/quản trị
├── staff.html      Dashboard nhân viên
├── admin.html      Dashboard quản trị (CRUD, thống kê, cài đặt)
├── css/
│   ├── style.css        Design tokens + toàn bộ component
│   ├── animations.css   Keyframes dùng chung
│   └── responsive.css   Breakpoints mobile-first
├── js/
│   ├── storage.js     DataManager — lớp giả lập database qua localStorage
│   ├── utils.js        Validate, format, icon SVG, tính thời gian chờ
│   ├── notification.js Toast + Modal dùng chung
│   ├── speech.js        Web Speech API — đọc số được gọi
│   ├── auth.js        Đăng nhập / phân quyền
│   ├── queue.js        Luật chuyển trạng thái hàng đợi (FIFO + ưu tiên)
│   ├── statistics.js  Vẽ biểu đồ bar/line/doughnut bằng canvas thuần
│   ├── app.js         Bootstrap chung (theme, icon, thống kê trang chủ)
│   ├── patient.js       Luồng lấy số (index.html)
│   ├── lookup.js       Logic tra cứu số (lookup.html)
│   ├── display.js       Logic màn hình gọi số (display.html)
│   ├── staff.js       Logic dashboard nhân viên
│   └── admin.js       Logic dashboard quản trị
└── data/
    └── data.json      Bản chụp dữ liệu mẫu (tham khảo)
```

## 4. Những gì đã kiểm thử

Do môi trường build không có trình duyệt thật, ứng dụng đã được kiểm thử
bằng jsdom (mô phỏng DOM + thực thi toàn bộ script theo đúng thứ tự nạp
như trình duyệt):

- Tải cả 6 trang, không có lỗi console/runtime nào ngoài các giới hạn đã
  biết của jsdom (không hỗ trợ `scrollTo`, không hỗ trợ điều hướng trang —
  cả hai đều hoạt động bình thường trên trình duyệt thật).
- Luồng lấy số đầy đủ: chọn khoa → chọn dịch vụ → nhập thông tin (kiểm tra
  cả trường hợp dữ liệu sai và đúng) → xác nhận → sinh số → phiếu hiển thị
  đúng dữ liệu, số tăng dần không trùng, lưu vào `localStorage`.
- Trang tra cứu tự động điền số vừa lấy và hiển thị đúng thông tin.
- Dashboard nhân viên: gọi số tiếp theo, gọi lại, hoàn thành → trạng thái
  cập nhật đúng và được ghi vào lịch sử.
- Dashboard quản trị: thêm khoa qua modal, chuyển tab thống kê (biểu đồ
  canvas không lỗi), export JSON không lỗi.

Những phần **chưa** kiểm thử bằng công cụ tự động (khuyến nghị bạn tự kiểm
tra thêm khi chạy bằng Live Server thật):
- Âm thanh Web Speech API thực tế (phụ thuộc giọng đọc của từng trình duyệt/OS).
- In phiếu (`window.print`) và tải phiếu dạng ảnh PNG — logic đã viết đúng
  nhưng cần mắt người xem để đánh giá bố cục khi in.
- Trải nghiệm thực tế trên điện thoại (đã viết responsive nhưng nên test
  trên thiết bị thật hoặc DevTools device toolbar).
- Đăng nhập nhân viên gán đúng khoa/phòng mặc định theo tài khoản khi có
  nhiều tài khoản nhân viên khác nhau (hiện chỉ có 1 tài khoản staff mẫu).

## 5. Checklist chức năng

- [x] Login (admin/staff, phân quyền, demo account)
- [x] Lấy số (4 bước: khoa → dịch vụ → thông tin → xác nhận)
- [x] Sinh số tự động, không trùng, tăng dần theo khoa
- [x] Phiếu lấy số (in / tải ảnh PNG)
- [x] Tra cứu số theo số thứ tự hoặc SĐT, tự động cập nhật, hủy số
- [x] Màn hình hàng đợi công cộng (display.html) — số lớn, hiệu ứng, đọc giọng nói
- [x] Gọi số / gọi lại / bỏ qua / hoàn thành / gọi số cụ thể
- [x] Hàng đợi ưu tiên (cấp cứu, trẻ em/người cao tuổi, lịch hẹn, thường)
- [x] Quản lý khoa (thêm/sửa/xóa/bật-tắt)
- [x] Quản lý phòng khám (thêm/sửa/xóa, gán khoa)
- [x] Quản lý bệnh nhân (thêm/sửa/xóa/tìm kiếm)
- [x] Lịch sử lấy số + tìm kiếm/lọc theo khoa/trạng thái, export CSV
- [x] Thống kê: theo khoa, theo khung giờ, tỉ lệ trạng thái, TG chờ TB, khoa/giờ đông nhất
- [x] Tìm kiếm realtime trên các bảng (nhân viên, bệnh nhân, lịch sử)
- [x] Dark/Light Mode, lưu lựa chọn vào localStorage
- [x] Responsive (desktop/tablet/mobile), Dashboard chuyển Card trên mobile
- [x] Toast, Modal xác nhận, Empty state, validation lỗi dưới input
- [x] Export/Import JSON, Export CSV lịch sử, Reset hệ thống (có cảnh báo)
- [x] Fallback khi localStorage lỗi (bộ nhớ tạm), không dùng eval(), escape input hiển thị

## 6. Ghi chú

Đây là bản demo giao diện — dữ liệu bệnh nhân là dữ liệu giả lập sinh ngẫu
nhiên, không dùng cho dữ liệu y tế thật. Mật khẩu tài khoản demo lưu ở dạng
văn bản thuần trong mã nguồn chỉ nhằm mục đích minh họa, không phù hợp cho
môi trường sản xuất thực tế.
