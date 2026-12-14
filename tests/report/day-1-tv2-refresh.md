# Kiểm thử bổ sung refresh token — TV2 / S00

Ngày: 14/12/2026, Asia/Ho_Chi_Minh.
Môi trường: Temurin Java 21.0.13.1, MySQL Community 8.4.7, Maven Wrapper.
Chỉ dùng database MySQL tạm, không tác động database thật của nhóm.

## Kết quả

- `bash mvnw -B -ntp verify` với `RUN_MYSQL_TESTS=true` và
  `SPRING_DATASOURCE_*` trỏ vào MySQL tạm: **28 test đạt, 0 lỗi, 0 bỏ qua; BUILD SUCCESS**.
- H2: 28 test được phát hiện, 27 đạt; 1 test MySQL bỏ qua theo điều kiện môi trường.
- Migration từ bản 26 bảng chạy thành công, thêm đúng hai bảng phiên/token.
- Import toàn bộ schema mới vào database rỗng thành công:
  28 bảng, 36 trigger, 8 procedure và 1 function.
- Bản `bluemoon_schema.sql` bên ngoài repo và `database/schema.sql` có nội dung giống nhau.

## Phạm vi bổ sung

1. Refresh đổi cả hai token; DB chỉ lưu hash refresh token, đánh dấu token cũ đã dùng.
2. Access token hết hạn vẫn có thể gia hạn bằng refresh token, kể cả khi UI gửi kèm access token cũ.
3. Dùng lại token cũ trả 401 và thu hồi cả phiên; trạng thái thu hồi thực sự được commit.
4. Hai request refresh đồng thời: một request thành công, một bị từ chối;
   phát hiện dùng lại khiến phiên bị thu hồi.
5. Logout có thể gọi lại, thu hồi cả access/refresh token của đúng phiên;
   phiên đăng nhập khác vẫn hoạt động.
6. Phiên hết hạn không thể gia hạn hoặc gọi API được bảo vệ.
7. Refresh khi tài khoản bị khóa/không còn vai trò khiến phiên bị thu hồi;
   mở khóa hoặc cấp lại quyền không tự khôi phục phiên đó.
8. Refresh token không tồn tại/sai định dạng không làm ảnh hưởng phiên khác.
9. Gia hạn không kéo dài giới hạn 7 ngày và trả vai trò mới nhất trong DB.
10. Các kiểm thử login, JWT, RBAC và kết nối/schema trước đó vẫn đạt.

## Phạm vi chưa kiểm tra

Chưa tích hợp UI hoặc kho lưu token của Desktop/trình duyệt.
GitHub Actions chưa chạy vì chưa push nhánh.
Đổi/reset mật khẩu và CRUD tài khoản chưa thuộc phần triển khai này.

Hợp đồng API và hướng dẫn UI: `docs/auth-api.md`.
