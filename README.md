# Quản lý chi tiêu cá nhân

Ứng dụng web nhỏ giúp ghi chép thu chi, theo dõi ngân sách theo tháng và xem tình hình chi tiêu trực quan. Dữ liệu được lưu ngay trên trình duyệt bằng `localStorage`, không cần tài khoản hay máy chủ.

## Tính năng

- Thêm, sửa và xóa giao dịch thu hoặc chi.
- Theo dõi tổng thu, tổng chi và số dư; tiền tệ hiển thị theo VND.
- Lưu giao dịch và ngân sách theo từng tháng bằng `localStorage`.
- Biểu đồ doughnut thể hiện chi tiêu theo danh mục trong tháng được chọn.
- Theo dõi phần trăm ngân sách đã sử dụng, số tiền còn lại và cảnh báo khi gần/vượt ngân sách.
- Xuất các giao dịch của tháng đang chọn thành CSV UTF-8 có BOM, hỗ trợ tiếng Việt trong Excel.
- Giao diện responsive cho máy tính và thiết bị di động.

## Công nghệ

- HTML5, CSS3 và JavaScript thuần.
- [Chart.js 4.4.7](https://www.jsdelivr.com/package/npm/chart.js), nạp từ jsDelivr.
- Web Storage API (`localStorage`).

## Cấu trúc thư mục

```text
quan-li-chi-tieu/
├── index.html
├── styles.css
├── app.js
├── README.md
└── screenshots/             # Tùy chọn: tự tạo để lưu ảnh chụp
    └── dashboard.png        # Ảnh chụp do bạn thêm
```

## Cách chạy

Không cần cài đặt thư viện hay chạy bước build.

1. Tải hoặc clone repository về máy.
2. Mở `index.html` trực tiếp bằng trình duyệt, hoặc mở thư mục bằng VS Code và chạy với tiện ích Live Server.
3. Có thể dùng Python để chạy máy chủ tĩnh tại thư mục dự án:

   ```bash
   python -m http.server 8000
   ```

   Sau đó mở <http://localhost:8000>.

Ứng dụng cần kết nối Internet để tải Chart.js và phông chữ từ CDN. Dữ liệu `localStorage` chỉ có trên trình duyệt và thiết bị đang sử dụng, không tự đồng bộ giữa các thiết bị.

## Ảnh chụp màn hình

Thêm ảnh vào `screenshots/dashboard.png` hoặc thay đường dẫn bên dưới bằng vị trí ảnh của bạn:

![Ảnh chụp giao diện quản lý chi tiêu](./screenshots/dashboard.png)

## Demo

Sau khi bật GitHub Pages, thay `YOUR_USERNAME` và `YOUR_REPOSITORY` bằng tên tài khoản và repository:

[Mở bản demo](https://phodafan.github.io/FerNote-quan-li-chi-tieu/)

## Triển khai bằng GitHub Pages

1. Đẩy các tệp dự án lên GitHub; bảo đảm `index.html` nằm ở thư mục gốc của repository.
2. Mở repository trên GitHub, vào **Settings → Pages**.
3. Trong **Build and deployment**, chọn **Deploy from a branch**.
4. Chọn nhánh `main` và thư mục `/(root)`, rồi nhấn **Save**.
5. Đợi GitHub Pages hoàn tất triển khai. Đường dẫn thường có dạng `https://YOUR_USERNAME.github.io/YOUR_REPOSITORY/`; GitHub cũng hiển thị URL thực tế tại trang Pages.

Nếu repository dùng tên `YOUR_USERNAME.github.io`, trang thường được triển khai tại `https://phodafan.github.io/FerNote-quan-li-chi-tieu/`.

## Gợi ý phần About

**Mô tả một dòng:** Ứng dụng quản lý thu chi cá nhân, ngân sách theo tháng và biểu đồ chi tiêu — lưu dữ liệu ngay trên trình duyệt.

**Topics:** `personal-finance` · `expense-tracker` · `budget` · `javascript` · `html` · `css` · `chartjs` · `github-pages` · `localstorage`
