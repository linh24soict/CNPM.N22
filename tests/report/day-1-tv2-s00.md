# Báo cáo kiểm thử ngày 1 — TV2 / S00

Ngày kiểm tra: 14/12/2026 (Asia/Ho_Chi_Minh).
Môi trường: Temurin Java 21.0.13.1, MySQL Community 8.4.7, Maven Wrapper.

Lệnh: `bash mvnw -B -ntp clean verify`, với `RUN_MYSQL_TESTS=true` và
các biến `SPRING_DATASOURCE_*` trỏ vào database MySQL tạm đã import `database/schema.sql`.
Không dùng database thật của nhóm.

Kết quả: **BUILD SUCCESS — 18 test, 0 failure, 0 error, 0 skipped**.

| Bộ kiểm thử | Số test | Lỗi |
|---|---:|---:|
| AuthIntegrationTests | 12 | 0 |
| AuthServiceTests | 4 | 0 |
| BackendApplicationTests | 1 | 0 |
| MySqlConnectionTests | 1 | 0 |

Phạm vi: unit test AuthService; HTTP login/me; sai mật khẩu hoặc không có tài khoản;
tài khoản bị khóa hoặc không có vai trò; JSON/dữ liệu sai, mật khẩu vượt 72 byte;
thiếu token, chữ ký giả mạo, token hết hạn/sai issuer; khóa/xóa tài khoản sau khi cấp token;
thêm/thu hồi vai trò trên token đang dùng; CORS preflight từ frontend;
khởi động Spring context và kết nối MySQL, 26 bảng/36 trigger/khóa ngoại tòa nhà.

Lần chạy H2 riêng: 18 test được phát hiện, 17 đạt, 1 test MySQL được bỏ qua có chủ đích.

Workflow GitHub Actions đã được thêm, chưa chạy trên GitHub vì chưa push nhánh.
Chưa tích hợp UI, seed tài khoản demo hoặc kiểm thử toàn bộ nghiệp vụ S01–S15.
