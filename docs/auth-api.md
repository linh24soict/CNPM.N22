# S00 — Đăng nhập và phân quyền

## Cấu hình

Làm theo `backend-setup.md`, sau đó thêm biến môi trường trước khi chạy backend:

```sh
export JWT_SECRET="$(openssl rand -base64 48)"
```

Giữ nguyên secret giữa các lần khởi động nếu muốn token còn hiệu lực.
Secret tối thiểu 32 byte, không commit secret thật. JWT dùng HS256,
issuer `bluemoon`, thời hạn mặc định 30 phút (`APP_JWT_TTL=PT30M`).
Khi đổi secret, tất cả token cũ hết hiệu lực.

## Hợp đồng dữ liệu với TV3 / TV5

Không thay đổi schema tài khoản và không tự thêm tài khoản demo vào database.
Nhóm DB seed bằng các cột hiện có:

- `TAI_KHOAN.mat_khau_bam`: BCrypt, dạng `$2a$...`, `$2b$...` hoặc `$2y$...`;
  dùng `BCryptPasswordEncoder.encode(...)`, không lưu mật khẩu thô.
- `TAI_KHOAN.trang_thai`: **`HOAT_DONG`** mới được đăng nhập;
  `BI_KHOA` hoặc giá trị khác sẽ bị từ chối. Đây là quy ước backend S00,
  khác với trạng thái của bảng tòa nhà.
- `TAI_KHOAN_VAI_TRO`: tài khoản cần có ít nhất một vai trò.
- Mã vai trò thống nhất cho các API tiếp theo: `QUAN_TRI_HE_THONG`,
  `BAN_QUAN_TRI`, `BAN_QUAN_LY`, `KE_TOAN`, `CU_DAN`.
  Ban quản trị và Ban quản lý là hai vai trò độc lập.

Những quy ước này cần được TV3 áp dụng khi tạo seed. Tài khoản có thể không gắn
`CA_NHAN`, phù hợp với tài khoản nhân sự.

## POST /api/auth/login

```json
{"username":"your_username","password":"your_password"}
```

Thành công `200`:

```json
{
  "accessToken": "<jwt>",
  "tokenType": "Bearer",
  "expiresIn": 1800,
  "user": {"id": 1, "username": "your_username", "roles": ["CU_DAN"]}
}
```

Tên đăng nhập không để trống, tối đa 100 ký tự. Mật khẩu không để trống,
tối đa 72 byte UTF-8 theo giới hạn BCrypt; không tự trim mật khẩu.

- `400 INVALID_REQUEST`: JSON sai hoặc dữ liệu không hợp lệ.
- `401 INVALID_CREDENTIALS`: sai thông tin, tài khoản không hoạt động hoặc chưa có vai trò.
  Các trường hợp dùng chung thông báo để tránh lộ tài khoản có tồn tại hay không.

## GET /api/auth/me

Gửi header `Authorization: Bearer <accessToken>`.
Thành công `200` trả `{"id":1,"username":"your_username","roles":["CU_DAN"]}`.

Token được kiểm tra chữ ký, issuer, thời hạn. Trạng thái tài khoản và vai trò
được đọc lại từ DB ở mỗi request: khóa tài khoản/thu hồi vai trò có hiệu lực ngay.
Không trả password hash ra API.

Các API khác mặc định yêu cầu đăng nhập. Đặt quyền nghiệp vụ ngay trên method:

```java
@PreAuthorize("hasAnyRole('BAN_QUAN_TRI', 'BAN_QUAN_LY')")
```

Đổi vai trò không làm các vai trò khác tự động được kế thừa quyền. API căn hộ
còn cần kiểm tra `QUYEN_CAN_HO`; vai trò `CU_DAN` không tự cho phép đọc mọi căn hộ.
Chưa triển khai các API nghiệp vụ đó trong phần S00 ngày 1.

Thiếu/sai/hết hạn token trả `401 UNAUTHORIZED`; thiếu quyền trả `403 FORBIDDEN`.
Ứng dụng không tạo HTTP session, không dùng cookie đăng nhập.
Frontend gọi từ `http://localhost:5173` được phép CORS; thay đổi bằng
`APP_CORS_ALLOWED_ORIGINS` (danh sách origin ngăn cách dấu phẩy).

## Phạm vi ngày 1

Đã có login, xác thực JWT, lấy người dùng hiện tại và nền tảng RBAC.
Chưa có refresh token, đăng xuất phía server, đổi mật khẩu hoặc CRUD tài khoản.
Frontend xóa token khi đăng xuất; token đã cấp vẫn có thể dùng đến hết hạn
trừ khi tài khoản bị khóa/xóa, mất toàn bộ vai trò hoặc secret bị thay đổi.

Test HTTP chạy qua server thật với H2 mặc định; CI chuyển sang MySQL 8.4
và toàn bộ schema. Bộ test tạo/xóa tài khoản, chỉ chạy trên database dùng riêng cho test.

Tài liệu kỹ thuật tham chiếu:
[Spring Security JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html),
[PasswordEncoder](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/password-encoder.html).
