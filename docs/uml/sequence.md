# Sequence Diagram — đăng nhập và gọi API

```mermaid
sequenceDiagram
  actor User as Người dùng
  participant UI as React/Electron
  participant API as AuthController / Spring Security
  participant Auth as AuthService
  participant DB as MySQL
  User->>UI: Nhập username và password
  UI->>API: POST /api/v1/auth/login
  API->>Auth: Xác thực thông tin đăng nhập
  Auth->>DB: Đọc tài khoản, trạng thái và vai trò
  DB-->>Auth: Bản ghi tài khoản + BCrypt hash + role
  Auth->>Auth: So khớp BCrypt, tạo access JWT và refresh token
  Auth->>DB: Lưu hash refresh token và phiên
  Auth-->>API: Token pair và hồ sơ người dùng
  API-->>UI: 200 + accessToken + refreshToken + user
  UI->>API: GET /api/v1/users/me (Bearer access JWT)
  API->>Auth: Xác thực chữ ký, hạn token và tài khoản hiện hành
  Auth->>DB: Đọc vai trò và các quyền căn hộ còn hiệu lực
  DB-->>Auth: Quyền hiện hành
  Auth-->>API: Principal đã xác thực
  API-->>UI: 200 + hồ sơ/quyền hoặc 401/403
```
