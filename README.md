# YT Lite

App Android nhỏ gọn mở YouTube mobile web trong WebView, có chặn quảng cáo cơ bản.

## Build APK bằng GitHub Actions

1. Tạo repo mới trên GitHub (Public hoặc Private đều được).
2. Đẩy toàn bộ thư mục này lên repo:
   ```bash
   git init
   git add .
   git commit -m "init"
   git branch -M main
   git remote add origin https://github.com/<tên-bạn>/<tên-repo>.git
   git push -u origin main
   ```
3. Vào tab **Actions** của repo → workflow **Build APK** tự chạy (hoặc bấm **Run workflow**).
4. Mở lần chạy mới nhất → phần **Artifacts** → tải **yt-lite-debug-apk** (file zip chứa `app-debug.apk`).
5. Giải nén, chép APK sang điện thoại, bật **Cài đặt từ nguồn không xác định** rồi cài.

## Chức năng

- Mở m.youtube.com toàn màn hình, giao diện tối.
- Toàn màn hình khi phát video.
- Nút Back của Android quay lại trang trước trong app.
- Link ngoài (không thuộc YouTube/Google) mở bằng trình duyệt.
- Chặn request quảng cáo theo danh sách domain/đường dẫn trong `MainActivity.java`.

## Lưu ý

- Đây là app WebView cá nhân, không phải ứng dụng YouTube chính thức.
- YouTube đôi khi chặn phát video trong WebView; nếu gặp lỗi, thử cập nhật Chrome System WebView trên máy.
- Chặn quảng cáo ở mức cơ bản, có thể làm một số video không phát được — khi đó bỏ bớt mục trong `BLOCKED_HOSTS` / `BLOCKED_PATHS`.
