# S00 · Thiết kế xác thực và phân quyền

Phạm vi phiên chiều Ngày 1 là thiết kế backend để bàn giao hợp đồng API. Tài liệu bám mục 5.1–5.5 của đặc tả API BlueMoon và schema MySQL trên develop.

## Hợp đồng API

| Endpoint | Quyền | Trách nhiệm backend |
| --- | --- | --- |
| POST /api/v1/auth/login | Công khai | Kiểm tra username/password, khóa sau 5 lần sai liên tiếp theo đặc tả, cấp access token và refresh token. |
| POST /api/v1/auth/logout | Phiên hợp lệ, cả bốn vai trò | Thu hồi phiên hiện tại để vô hiệu hóa access token và refresh token cùng phiên. |
| GET /api/v1/users/me | Phiên hợp lệ, cả bốn vai trò | Đọc tài khoản từ định danh đã xác thực. Với RESIDENT, trả thêm định danh cư dân và căn hộ được cấp quyền. |
| PUT /api/v1/users/change-password | Phiên hợp lệ, cả bốn vai trò | Kiểm tra mật khẩu cũ, quy tắc mật khẩu mới và lưu mật khẩu đã băm. |
| POST /api/v1/users | ADMIN | Tạo tài khoản và gán vai trò. RESIDENT cần residentId. Username hoặc email trùng trả 409 theo đặc tả. |

Middleware Spring Security đọc Authorization: Bearer, kiểm tra chữ ký, thời hạn và trạng thái thu hồi của JWT, rồi nạp tài khoản còn hoạt động và vai trò hiện hành. Access token dùng thời hạn 3.600 giây theo đặc tả. Xác thực thất bại trả 401, quyền không đủ trả 403. UI lấy hồ sơ và quyền hiển thị từ users/me. Backend vẫn kiểm tra quyền ở từng yêu cầu.

## Ma trận quyền S00

| Vai trò | Xem hồ sơ của mình | Đổi mật khẩu của mình | Đăng xuất | Tạo tài khoản |
| --- | --- | --- | --- | --- |
| ADMIN | Có | Có | Có | Có |
| MANAGER | Có | Có | Có | Không |
| ACCOUNTANT | Có | Có | Có | Không |
| RESIDENT | Có | Có | Có | Không |

TAI_KHOAN lưu trạng thái và mật khẩu đã băm. VAI_TRO và TAI_KHOAN_VAI_TRO xác định vai trò. Với RESIDENT, căn hộ được đọc từ QUYEN_CAN_HO theo quyền còn hiệu lực. Khi tra dữ liệu theo căn hộ, backend đối chiếu quyền trên tài nguyên.

## Quyết định hợp đồng dùng cho phiên tối

- `userId` và `residentId` là chuỗi thập phân của khóa MySQL `BIGINT`; `residentId` có thể là `null`. Đây là điều chỉnh có chủ đích so với UUID trong đặc tả. UI coi ID là chuỗi định danh, không ép sang số. Cách này giữ tương thích với schema và tránh mất độ chính xác trong JavaScript.
- Giữ các đường dẫn `/api/v1` trong bảng trên. Thành công trả `{success, message, data, timestamp}`. Login và refresh trả `accessToken`, `refreshToken`, `tokenType`, `expiresIn`, `refreshExpiresIn` và `user`. UI đọc hồ sơ qua `GET /api/v1/users/me`.
- `POST /api/v1/auth/refresh` nhận `{refreshToken}`, xoay refresh token sau mỗi lần dùng và trả cặp mới. Giới hạn phiên tối đa bảy ngày. Lưu hash của refresh token và trạng thái phiên trong DB. Phát hiện dùng lại token đã xoay thì thu hồi phiên. Logout yêu cầu access token và refresh token cùng phiên, rồi thu hồi phiên để vô hiệu hóa cả hai.
- Dùng mã vai trò API `ADMIN`, `MANAGER`, `ACCOUNTANT`, `RESIDENT`. Ánh xạ từ seed `ADMIN`, `QUAN_LY`, `KE_TOAN`, `CU_DAN`. Trả `roles` để xét quyền và `role` dùng cho UI hiện tại. Khi có nhiều vai trò, chọn `role` theo thứ tự ADMIN, MANAGER, ACCOUNTANT, RESIDENT. Quyền phía server dùng toàn bộ `roles`.
- Dữ liệu đăng nhập sai được đếm theo tài khoản, cập nhật trong giao dịch. Khóa sau năm lần sai liên tiếp và đặt lại bộ đếm khi đăng nhập thành công. Sai thông tin trả 401 với thông báo chung.
- Phiên tối của TV2 bàn giao Login/RBAC, hồ sơ phiên, refresh/logout và test tương ứng. Đổi mật khẩu và tạo tài khoản giữ đường dẫn và quyền đã định nghĩa, nhưng không đánh dấu đã triển khai trong đầu ra này. Soeun nối UI, Han phụ trách seed và Piti phụ trách kiểm thử nhóm.
