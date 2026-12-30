# ĐứcTube

App Android nhỏ gọn mở YouTube mobile web trong WebView, chặn quảng cáo và nghe nhạc khi tắt màn hình.

## Tính năng

- Mở m.youtube.com toàn màn hình, giao diện tối.
- Chặn quảng cáo: lọc request theo domain/đường dẫn + ẩn khung quảng cáo + tự động tua qua quảng cáo video.
- Nghe nhạc khi tắt màn hình: foreground service (mediaPlayback) + WakeLock, giữ trang luôn ở trạng thái "visible" để YouTube không tự dừng.
- Toàn màn hình khi phát video; nút Back quay lại trang trước trong app.
- Link ngoài (không thuộc YouTube/Google) mở bằng trình duyệt.

## Build APK bằng GitHub Actions

Push lên nhánh main → tab **Actions** → workflow **Build APK** → tải artifact **yt-lite-debug-apk**.

## Lưu ý

- Đây là app WebView cá nhân, không phải ứng dụng YouTube chính thức.
- Nếu một số video không phát được do chặn quảng cáo, bỏ bớt mục trong `BLOCKED_HOSTS` / `BLOCKED_PATHS` ở `MainActivity.java`.
- Khi tắt màn hình lần đầu, hệ thống có thể hỏi quyền thông báo (Android 13+) để hiện thông báo chạy nền.
