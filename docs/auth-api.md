# S00 — Đăng nhập và phân quyền

## Cấu hình

Làm theo `backend-setup.md`, sau đó thêm biến môi trường trước khi chạy backend:

```sh
export JWT_SECRET="$(openssl rand -base64 48)"
```

Giữ nguyên secret giữa các lần khởi động nếu muốn token còn hiệu lực.
Secret tối thiểu 32 byte, không commit secret thật. JWT dùng HS256,
issuer `bluemoon`, thời hạn mặc định 30 phút (`APP_JWT_TTL=PT30M`).
Refresh token có thời hạn tối đa 7 ngày từ lần đăng nhập (`APP_JWT_REFRESH_TTL=P7D`).
Mỗi lần gia hạn đổi cả hai token, không kéo dài giới hạn 7 ngày.
Khi đổi secret, access token cũ hết hiệu lực; refresh token vẫn có thể xin access
token mới vì được xác thực bằng DB. Muốn buộc đăng nhập lại toàn bộ, thu hồi các
phiên trong `PHIEN_DANG_NHAP`.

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
  "refreshToken": "<opaque-refresh-token>",
  "refreshExpiresIn": 604800,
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

Access token có claim `sid` tham chiếu phiên trong `PHIEN_DANG_NHAP`.
Các access token cũ chưa có `sid` cần đăng nhập lại sau khi cập nhật backend.

## POST /api/auth/refresh

Không cần access token còn hạn. Gửi JSON:

```json
{"refreshToken":"<refresh-token-hien-tai>"}
```

Thành công `200`, trả cùng cấu trúc như login: access token mới, refresh token
mới, thời gian còn lại và thông tin user/vai trò hiện tại. UI phải thay cả hai token.
Refresh token cũ chỉ dùng một lần. Nếu token đã dùng bị gửi lại, backend trả
`401 INVALID_REFRESH_TOKEN` và thu hồi toàn bộ phiên đó, kể cả access token đã cấp.
Token sai, hết hạn, tài khoản bị khóa/xóa hoặc không còn vai trò cũng không được gia hạn.
Request sai định dạng trả `400 INVALID_REQUEST`.

UI nên chỉ cho **một yêu cầu refresh đang chạy**: các request khác chờ kết quả
để tránh gửi trùng token. Không tự retry bằng refresh token cũ nếu mất response;
khi không xác định được token mới, yêu cầu đăng nhập lại. Chỉ retry request nghiệp vụ
một lần sau khi refresh thành công. Không refresh khi nhận `403`.

## POST /api/auth/logout

Gửi JSON `{"refreshToken":"<refresh-token>"}`, không yêu cầu access token còn hạn.
Trả `204`, thu hồi phiên đăng nhập tương ứng: cả access token và refresh token
của phiên đó bị từ chối ngay sau khi logout hoàn tất. Phiên trên thiết bị khác
không bị ảnh hưởng. Gọi lại vẫn trả `204`; UI xóa cả hai token và thông tin user.

## Lưu trữ và tích hợp UI

Backend trả token qua JSON, không đặt cookie tự động. Không truyền token qua URL
hoặc ghi vào log. Request đăng nhập/gia hạn/đăng xuất không cần header Authorization;
nếu UI vẫn gửi access token cũ ở các endpoint này, backend bỏ qua nó.

- Bản Desktop có thể dùng kho thông tin xác thực của hệ điều hành để lưu refresh token.
- Bản chạy trong trình duyệt cần chốt cách giữ phiên với nhóm UI; không mặc định
  lưu refresh token vào `localStorage`. Nếu cần giữ đăng nhập bằng cookie HttpOnly,
  phải bổ sung cookie, CSRF và cấu hình CORS tương ứng trước khi triển khai web.
- Access token có thể giữ trong bộ nhớ; khôi phục phiên bằng refresh token,
  hoặc gọi `/me` nếu access token đã lưu vẫn còn hiệu lực.

Frontend web hoặc Desktop đều dùng cùng nghiệp vụ login/refresh/logout.
Chốt đóng gói không cản trở việc làm backend; cần thống nhất origin CORS và nơi lưu token.
Ngoài môi trường local, gọi các API qua HTTPS.

## Database phiên đăng nhập

`PHIEN_DANG_NHAP` lưu tài khoản, hạn phiên và thời điểm thu hồi.
`TOKEN_LAM_MOI` chỉ lưu SHA-256 của refresh token ngẫu nhiên 256 bit,
không lưu token gốc. Lịch sử token đã dùng được giữ để phát hiện dùng lại.
Các thao tác refresh/logout dùng transaction và khóa cùng phiên để tuần tự hóa.
Thu hồi khi phát hiện dùng lại vẫn được commit dù HTTP trả `401`.

Database mới dùng `database/schema.sql`. Database đã có bản schema 26 bảng
chạy **một lần** `database/migrations/001_auth_sessions.sql`; không chạy lại schema
tạo mới và không chạy cả hai script trên cùng database.
Không thêm/sửa dữ liệu tài khoản demo khi migration.

Có thể dọn phiên đã hết hạn theo đợt; token con được xóa theo khóa ngoại:

```sql
DELETE FROM PHIEN_DANG_NHAP WHERE het_han_luc < CURRENT_TIMESTAMP(6);
```

Không xóa lịch sử token của phiên còn hạn vì sẽ mất khả năng phát hiện dùng lại.

Các API khác mặc định yêu cầu đăng nhập. Đặt quyền nghiệp vụ ngay trên method:

```java
@PreAuthorize("hasAnyRole('BAN_QUAN_TRI', 'BAN_QUAN_LY')")
```

Đổi vai trò không làm các vai trò khác tự động được kế thừa quyền. API căn hộ
còn cần kiểm tra `QUYEN_CAN_HO`; vai trò `CU_DAN` không tự cho phép đọc mọi căn hộ.
Chưa triển khai các API nghiệp vụ đó trong phần S00 ngày 1.

Thiếu/sai/hết hạn token trả `401 UNAUTHORIZED`; thiếu quyền trả `403 FORBIDDEN`.
Ứng dụng không tạo HTTP session của servlet, không dùng cookie đăng nhập.
Phiên đăng nhập riêng được lưu trong DB để hỗ trợ thu hồi token.
Frontend gọi từ `http://localhost:5173` được phép CORS; thay đổi bằng
`APP_CORS_ALLOWED_ORIGINS` (danh sách origin ngăn cách dấu phẩy).

## Phạm vi ngày 1

Đã có login, xác thực JWT, lấy người dùng hiện tại, nền tảng RBAC,
refresh token có rotation, phát hiện dùng lại và đăng xuất phía server.
Chưa có đổi mật khẩu hoặc CRUD tài khoản. Khi triển khai đổi/reset mật khẩu,
cần thu hồi các phiên của tài khoản theo chính sách nhóm thống nhất.

Test HTTP chạy qua server thật với H2 mặc định; CI chuyển sang MySQL 8.4
và toàn bộ schema. Bộ test tạo/xóa tài khoản, chỉ chạy trên database dùng riêng cho test.

Tài liệu kỹ thuật tham chiếu:
[Spring Security JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html),
[PasswordEncoder](https://docs.spring.io/spring-security/reference/servlet/authentication/passwords/password-encoder.html).
Thiết kế rotation tham khảo [RFC 9700, mục 4.14](https://www.rfc-editor.org/rfc/rfc9700.html#section-4.14).
