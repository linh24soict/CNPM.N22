
# Backend setup — TV2 / CORE

Backend dùng Java 21, Maven Wrapper, Spring Boot và MySQL 8.4.

Cấu trúc controller/service/repository/entity/dto/config đã có sẵn.

## Khởi tạo database

Backend sử dụng **Flyway** để quản lý database migrations.

Yêu cầu MySQL 8.0.16+ (khuyến nghị MySQL 8.4).

Tạo database rỗng:

```sql
CREATE DATABASE bluemoon
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;
```

Flyway tự động chạy migrations khi Spring Boot khởi động:

```text
backend/src/main/resources/db/
├── migration/
│   ├── V1__create_tables.sql
│   └── V2__create_procedures_and_triggers.sql
└── seeds/
    └── R__seed_initial_data.sql
```

- `V1`: Tạo các bảng và indexes.
- `V2`: Tạo stored procedures, functions và triggers.
- `R`: Thêm dữ liệu khởi tạo. Repeatable migration sẽ được chạy lại khi nội dung file thay đổi.

Flyway lưu lịch sử migration trong bảng `flyway_schema_history`.

**Lưu ý:**
- Không import `database/schema.sql` trước khi chạy Flyway trên database mới.
- Không tự ý chỉnh sửa migration version đã được áp dụng trên database. Tạo migration version mới khi cần thay đổi cấu trúc.
- Không xóa bảng `flyway_schema_history`.
- Hibernate được đặt `ddl-auto=none` để không tự sửa cấu trúc SQL, trigger và procedure.
- Không sử dụng database đang có dữ liệu quan trọng để thử nghiệm migration.

Tạo tài khoản MySQL riêng:

```sql
CREATE USER 'bluemoon_app'@'localhost'
IDENTIFIED BY 'replace_with_your_local_password';

GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE
ON bluemoon.* TO 'bluemoon_app'@'localhost';
```

Tài khoản chạy migrations cần thêm quyền tạo và thay đổi database objects tương ứng, chẳng hạn `CREATE`, `ALTER`, `INDEX`, `REFERENCES`, `CREATE ROUTINE`, `ALTER ROUTINE`, `EXECUTE`, `TRIGGER` và `DROP` khi migration yêu cầu. Không cấp quyền quản trị toàn server cho tài khoản ứng dụng.

## Chạy backend

Từ thư mục `backend`, khai báo biến môi trường theo `.env.example`:

```sh
export DB_URL='jdbc:mysql://localhost:3306/bluemoon?connectionTimeZone=Asia/Ho_Chi_Minh'
export DB_USERNAME='bluemoon_app'
export DB_PASSWORD='replace_with_your_local_password'

bash mvnw spring-boot:run
```

Ứng dụng mặc định dùng profile `dev`, cổng `8080` (đổi bằng `SERVER_PORT`).

Spring Boot không tự đọc file `.env`; cần export biến hoặc cấu hình Environment variables trong IDE. Không commit mật khẩu thật.

## Production and frontend integration

Set `SPRING_PROFILES_ACTIVE=prod` and supply `DB_URL`, `DB_USERNAME` and `DB_PASSWORD`.

Set `CORS_ALLOWED_ORIGINS` to a comma-separated list of trusted frontend origins when frontend and backend use different origins.

Production allows no cross-origin requests by default. Development allows Vite on `http://localhost:5173` and `http://127.0.0.1:5173`.

Spring MVC request errors use the standard Problem Details response. Align the authentication error contract when integrating the S00 security layer.

## Kiểm thử

Chạy backend tests:

```sh
cd backend
bash mvnw -B -ntp verify
```

Test mặc định dùng H2 riêng qua profile `test`, không cần MySQL local.

Để chạy MySQL integration tests, cần có một database MySQL riêng, rỗng và tài khoản có quyền thực hiện migrations.

Không import `database/schema.sql` trước khi chạy test. Flyway sẽ tự động tạo schema và seed dữ liệu.

```sh
export SPRING_DATASOURCE_URL='jdbc:mysql://127.0.0.1:3306/bluemoon'
export SPRING_DATASOURCE_USERNAME='bluemoon_app'
export SPRING_DATASOURCE_PASSWORD='replace_with_your_local_password'
export SPRING_DATASOURCE_DRIVER_CLASS_NAME='com.mysql.cj.jdbc.Driver'
export RUN_MYSQL_TESTS=true

bash mvnw -B -ntp verify
```

`MySqlConnectionTests` kiểm tra:
- Kết nối MySQL 8.x.
- Số lượng 26 bảng nghiệp vụ (không tính bảng metadata của Flyway).
- Số lượng 36 triggers.
- Khóa ngoại từ `CAN_HO.id_toa` đến `TOA_NHA`.

Các kiểm thử nghiệp vụ có thể xóa hoặc tạo lại dữ liệu test. Chỉ chạy trên database dành riêng cho kiểm thử.

## GitHub Actions CI

GitHub Actions tự động chạy backend CI khi push hoặc tạo pull request.

Workflow `.github/workflows/backend-ci.yml`:
- Khởi tạo MySQL 8.4 service.
- Chạy Flyway migrations trên database rỗng.
- Chạy `mvnw verify`, bao gồm MySQL integration tests.
- Upload test reports dưới dạng GitHub Actions artifacts.

## Git / PR

Nhánh setup: `tv2/chore/core-db-setup`; phần Auth dùng nhánh riêng `tv2/feat/s00-identity-session`.

Chia commit theo thay đổi có ý nghĩa và gắn `CORE`, `S00`, `TEST` hoặc `README`.

Nhánh chung cần cập nhật bằng `git pull --rebase` khi working tree sạch trước khi push; không force-push nhánh chung.

Khi tích hợp PR, dùng **Create a merge commit**, không squash.

Base hiện tại của repo là `develop`; nhóm cần thống nhất trước khi đổi sang `main`.
