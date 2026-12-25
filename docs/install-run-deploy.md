# Hướng dẫn cài đặt, chạy và triển khai BlueMoon

Tài liệu này mô tả cách chạy BlueMoon trên máy phát triển và cách chuẩn bị bản cài desktop cùng backend. Ứng dụng gồm frontend React/Vite chạy trong Electron, backend Spring Boot và cơ sở dữ liệu MySQL do Flyway quản lý.

## 1. Yêu cầu

- Java Development Kit 21.
- Node.js và npm (dùng phiên bản LTS đang được nhóm hỗ trợ).
- MySQL 8.0.16 trở lên; dự án backend hiện cấu hình để chạy với MySQL.
- Git để lấy mã nguồn.
- Khi đóng gói desktop, cần chạy `electron-builder` trên hệ điều hành đích: Windows tạo bộ cài NSIS, macOS tạo DMG.

## 2. Lấy mã nguồn

```bash
git clone https://github.com/linh24soict/CNPM.N22.git
cd CNPM.N22
```

Nếu cần đúng bộ tài liệu của nhánh này, chuyển sang nhánh `docs/submission-package-dec25` sau khi nhánh được nhóm merge hoặc cấp quyền truy cập.

## 3. Tạo database và tài khoản MySQL

Tạo database rỗng trước khi chạy backend:

```sql
CREATE DATABASE bluemoon
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

Tạo user riêng cho ứng dụng. Thay mật khẩu mẫu bằng mật khẩu riêng trên máy:

```sql
CREATE USER 'bluemoon_app'@'localhost' IDENTIFIED BY 'replace-with-a-local-password';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE,
      CREATE, ALTER, INDEX, REFERENCES,
      CREATE ROUTINE, ALTER ROUTINE, TRIGGER
ON bluemoon.* TO 'bluemoon_app'@'localhost';
```

Các migration có thể cần quyền bổ sung tùy phiên bản schema. Không dùng database đang chứa dữ liệu cần giữ để thử cài đặt hoặc migration. Không import `database/schema.sql` trước khi chạy Flyway: backend tự tạo schema khi khởi động.

## 4. Cấu hình môi trường local

Tạo file `.env` ở thư mục gốc repo, giữ file này ở máy và không commit. Có thể sao chép `backend/.env.example` làm mẫu rồi bổ sung `VITE_API_URL`:

```dotenv
DB_URL=jdbc:mysql://localhost:3306/bluemoon?connectionTimeZone=Asia/Ho_Chi_Minh
DB_USERNAME=bluemoon_app
DB_PASSWORD=replace-with-a-local-password
SERVER_PORT=8080
JWT_SECRET=replace-with-a-random-secret-at-least-32-bytes
VITE_API_URL=http://localhost:8080
```

Sinh JWT secret ngẫu nhiên bằng OpenSSL:

```bash
openssl rand -base64 48
```

Spring Boot đọc `../.env` khi được chạy từ `backend/`; Vite được cấu hình đọc biến môi trường từ thư mục gốc repo. Nếu không dùng file `.env`, hãy export các biến tương ứng trong shell trước khi chạy từng tiến trình. Không dùng JWT secret test hoặc mật khẩu demo ở production.

## 5. Chạy ứng dụng

Mở hai terminal tại thư mục gốc repo.

### Terminal 1 — backend

Windows PowerShell:

```powershell
cd backend
.\mvnw.cmd spring-boot:run
```

macOS/Linux:

```bash
cd backend
./mvnw spring-boot:run
```

Profile mặc định của ứng dụng là `dev`. Flyway sẽ áp dụng migrations và dữ liệu kiểm thử local. Backend mặc định nghe tại `http://localhost:8080`.

### Terminal 2 — frontend và Electron

```bash
cd frontend
npm ci
npm run electron:dev
```

Lệnh trên chạy Vite tại `http://localhost:5173` và mở cửa sổ Electron. Để chỉ chạy giao diện trong trình duyệt, dùng `npm run dev`.

Nếu đổi địa chỉ backend, cập nhật `VITE_API_URL` trong file `.env` ở repo root rồi khởi động lại Vite/Electron. CORS của backend dev mặc định cho phép `localhost:5173` và `127.0.0.1:5173`.

## 6. Tài khoản demo local

Các tài khoản dưới đây chỉ dành cho database local có seed demo. Mật khẩu seed hiện tại là `Demo@123` cho tất cả tài khoản trong bảng. Không dùng lại các thông tin này trên hệ thống thật.

### Tài khoản mẫu cơ bản

| Username | Vai trò |
| --- | --- |
| `admin.demo` | ADMIN |
| `manager.demo` | QUAN_LY |
| `accountant.demo` | KE_TOAN |
| `resident.demo` | CU_DAN |

### Tài khoản kiểm thử US01–US15

| Username | Vai trò / trạng thái | Dữ liệu kiểm thử |
| --- | --- | --- |
| `TEST_admin` | ADMIN | quyền quản trị dữ liệu test |
| `TEST_manager` | QUAN_LY | quyền quản lý dữ liệu test |
| `TEST_accountant` | KE_TOAN | khoản thu, kỳ thu, đối soát và báo cáo |
| `TEST_cudan_khongno` | CU_DAN | căn `TEST_A101`, không còn nợ kỳ hiện tại |
| `TEST_cudan_tronghan` | CU_DAN | căn `TEST_A102`, còn một phần phải trả nhưng chưa quá hạn |
| `TEST_cudan_quahan` | CU_DAN | căn `TEST_B101`, có khoản quá hạn |
| `TEST_cudan_hai_can` | CU_DAN | có quyền với `TEST_B201` và `TEST_B301` |
| `TEST_bikhoa` | CU_DAN, `BI_KHOA` | dùng để kiểm thử đăng nhập tài khoản bị khóa |

Seed `TEST_*` chỉ được nạp trong profile `dev`. Các account cư dân chỉ có quyền trên căn hộ được liên kết trong bảng quyền căn hộ. Chi tiết dữ liệu nằm trong [docs/test-data.md](test-data.md).

## 7. Kiểm tra nhanh

1. Xem log backend để xác nhận Spring Boot khởi động, Flyway hoàn thành migrations và kết nối MySQL thành công.
2. Xem cửa sổ Electron có hiện màn hình đăng nhập không.
3. Đăng nhập bằng một tài khoản demo local ở mục 6.
4. Nếu frontend không gọi được API, kiểm tra backend còn chạy ở cổng 8080, biến `VITE_API_URL`, log backend và CORS origin.
5. Nếu migration lỗi, đọc lỗi Flyway và phiên bản MySQL; không xóa `flyway_schema_history` và không sửa migration đã áp dụng trên database dùng chung.

## 8. Đóng gói ứng dụng desktop

Đặt `VITE_API_URL` thành origin của backend đích trước khi build. Ví dụ:

```dotenv
VITE_API_URL=https://api.example.com
```

Trên máy có công cụ build cho hệ điều hành đích:

```bash
cd frontend
npm ci
npm run dist
```

Đầu ra được ghi vào `frontend/release/`. Electron đóng gói giao diện frontend; backend và MySQL phải được triển khai, cấu hình và vận hành riêng. Không đưa `.env`, mật khẩu database, JWT secret hoặc file dữ liệu nhạy cảm vào installer.

## 9. Triển khai backend

Repo hiện chưa có Dockerfile, Compose file hoặc pipeline triển khai tự động. Mô hình triển khai cần có một MySQL được quản trị riêng, backend Spring Boot chạy như dịch vụ và frontend Electron được phát hành cho máy người dùng.

### Điều kiện bắt buộc trước khi dùng dữ liệu thật

**Cấu hình hiện tại chưa an toàn để triển khai production nguyên trạng.** Profile `prod` vẫn quét `classpath:db/seeds`, trong đó `R__seed_initial_data.sql` tạo các tài khoản mẫu `admin.demo`, `manager.demo`, `accountant.demo`, `resident.demo` với mật khẩu chung `Demo@123`. Đây là thông tin công khai trong repo.

Trước khi nối database production hoặc đưa installer cho người dùng thật, nhóm phải tách seed demo khỏi đường migration production và thiết lập tài khoản quản trị ban đầu bằng quy trình riêng, an toàn. Không đổi mật khẩu demo thủ công rồi coi đó là biện pháp xử lý lâu dài. Seed `manual-test` không nằm trong profile prod, nhưng seed tài khoản mẫu cơ bản hiện vẫn có.

### Quy trình triển khai sau khi đã xử lý seed demo

1. Cấp database production riêng và tạo user ứng dụng theo nguyên tắc quyền tối thiểu. Sao lưu database trước mỗi lần nâng phiên bản.
2. Cấu hình các biến môi trường trên secret manager hoặc service manager, không lưu vào Git:

   ```text
   SPRING_PROFILES_ACTIVE=prod
   DB_URL=jdbc:mysql://<db-host>:3306/bluemoon?connectionTimeZone=Asia/Ho_Chi_Minh
   DB_USERNAME=<production-user>
   DB_PASSWORD=<secret-from-secret-manager>
   SERVER_PORT=8080
   JWT_SECRET=<random-secret-at-least-32-bytes>
   CORS_ALLOWED_ORIGINS=<trusted-frontend-origin>
   ```

3. Từ thư mục `backend`, build artifact:

   ```bash
   ./mvnw clean package
   ```

   Trên Windows dùng `mvnw.cmd clean package`. Sau đó chạy JAR được tạo trong `backend/target/` với profile `prod`:

   ```bash
   java -jar target/backend-0.0.1-SNAPSHOT.jar --spring.profiles.active=prod
   ```

4. Đặt backend sau HTTPS reverse proxy hoặc load balancer, chỉ mở các cổng cần thiết, giới hạn quyền database và cấu hình giám sát/logging theo hạ tầng của nhóm.
5. Build installer Electron với `VITE_API_URL` trỏ tới origin backend production; phát hành installer qua kênh nội bộ có kiểm soát.
6. Sau khi triển khai, kiểm tra log Flyway, kết nối MySQL, đăng nhập bằng tài khoản production được bootstrap an toàn và một luồng nghiệp vụ được nhóm phê duyệt. Không đăng nhập bằng tài khoản demo.

## Tài liệu liên quan

- [Cấu hình và API backend](backend-setup.md)
- [Tài khoản và dữ liệu kiểm thử](test-data.md)
- [Báo cáo kiểm thử Sprint 2](../tests/report/Sprint2-Test-Report.md)
- [Bug report](../tests/report/Bug-Report.md)
