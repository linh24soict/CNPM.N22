# Authentication: tài khoản và luồng đăng nhập

## 1. Password Hashing

| Property | Decision |
|---|---|
| Thuộc tính | Giá trị hiện tại |
|---|---|
| Hash | BCrypt |
| Cost factor trong seed demo | 12 (`$2y$12$...`) |
| Encoder runtime | `new BCryptPasswordEncoder()` trong `SecurityConfig` (strength mặc định 10) |
| Cột database | `TAI_KHOAN.mat_khau_bam` |
| Cách lưu | Chỉ lưu hash |
| Cách xác minh | Spring Security `PasswordEncoder.matches()` |

### 1.1. Implementation Rules

- Never store plaintext passwords in the database.
- Use BCrypt to hash passwords before storing them.
- Use `PasswordEncoder.matches()` to verify login passwords.
- Do not hash the submitted password again when verifying it.
- BCrypt automatically generates and stores a salt as part of the hash.

### 1.2. Tài khoản demo do seed nền tạo

All sample accounts currently use the password `Demo@123`.

| Username | Role |
|---|---|
| `admin.demo` | ADMIN |
| `manager.demo` | QUAN_LY |
| `accountant.demo` | KE_TOAN |
| `resident.demo` | CU_DAN |

Mật khẩu demo hiện tại là `Demo@123`, theo `R__seed_initial_data.sql`. Các tài khoản `TEST_*` dùng cho kịch bản US01–US15 được liệt kê riêng trong [test-data.md](test-data.md). Không dùng tài khoản demo trên production. Cấu hình hiện tại nạp `classpath:db/seeds` ở cấu hình chung; xem BUG-005 trong [Bug Report](../tests/report/Bug-Report.md) trước khi triển khai production.

## 2. Luồng xác thực đã triển khai

- Backend xác thực username/password bằng BCrypt và phát access token JWT cùng refresh token.
- Access token được gửi qua `Authorization: Bearer`. API kiểm tra chữ ký, thời hạn, tài khoản và vai trò hiện hành.
- Refresh token được lưu dạng hash trong phiên; endpoint refresh xoay token. Logout thu hồi phiên.
- API trả `401` khi chưa xác thực hoặc token không hợp lệ; trả `403` khi tài khoản đã xác thực nhưng thiếu quyền.
- Vai trò nghiệp vụ là `ADMIN`, `MANAGER`, `ACCOUNTANT`, `RESIDENT`; database seed dùng các mã tương ứng `ADMIN`, `QUAN_LY`, `KE_TOAN`, `CU_DAN`.
- Secret ký JWT phải được cấu hình qua `JWT_SECRET`, không ghi vào repository.
- Có một điểm cần thống nhất: BCrypt demo seed dùng strength 12, còn encoder runtime đang để strength mặc định 10. Xem BUG-006 trong [Bug Report](../tests/report/Bug-Report.md).

Xem [hợp đồng API S00](s00-auth-api.md) và [thiết kế S00](s00-auth-design.md) để biết chi tiết endpoint, scope và quyền.

