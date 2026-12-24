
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
│   ├── V2__create_procedures_and_triggers.sql
│   ├── V3__add_auth_sessions.sql
<<<<<<< HEAD
│   ├── V4__enforce_unique_account_contact_email.sql
│   ├── V5__add_building_apartment_details.sql
│   ├── V6__add_fee_tiers.sql
│   ├── V7__support_accounting_payment_reconciliation.sql
│   └── V8__round_fees_to_dong_or_thousand.sql
=======
│   ├── V4__add_fee_tiers.sql
│   ├── V5__support_accounting_payment_reconciliation.sql
│   └── V6__round_fees_to_dong_or_thousand.sql
>>>>>>> origin/develop
└── seeds/
    └── R__seed_initial_data.sql
```

- `V1`: Tạo các bảng và indexes.
- `V2`: Tạo stored procedures, functions và triggers.
<<<<<<< HEAD
- `V6`: Thêm các bậc giá cho cấu hình khoản thu.
- `V8`: Giới hạn quy tắc làm tròn mới ở đồng/nghìn và cập nhật hàm tính phí gửi xe; quy tắc hai chữ số vẫn được hỗ trợ cho cấu hình cũ.
=======
- `V6`: Giới hạn quy tắc làm tròn mới ở đồng/nghìn và cập nhật hàm tính phí gửi xe; quy tắc hai chữ số vẫn được hỗ trợ cho cấu hình cũ.
>>>>>>> origin/develop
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

## Fee APIs — S04 / S05

The fee endpoints use the `/api` prefix. All fee prices and periods are managed against the MySQL schema created by Flyway, including `V6__add_fee_tiers.sql`.

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` / `POST` | `/api/v1/fee-categories` | List or create fee categories |
| `GET` / `PUT` | `/api/v1/fee-categories/{id}` | Read or update a category |
| `GET` / `POST` | `/api/v1/fee-categories/{id}/configurations` | List or add a versioned price configuration |
| `POST` | `/api/v1/fee-configurations/{configurationId}/applications` | Apply a configuration to apartment IDs |
| `GET` / `POST` | `/api/v1/fee-periods` | List or create collection periods |
| `GET` / `PUT` | `/api/v1/fee-periods/{id}` | Read or update an open period |
| `POST` | `/api/v1/fee-periods/{id}/close` | Close a collection period |
| `GET` | `/api/v1/fee-periods/{periodId}/obligations` | List generated obligations, optionally filtered by `buildingId` |
| `POST` | `/api/v1/fee-periods/{periodId}/area-fees/preview` | Preview recurring area charges, optionally filtered by `buildingId` |
| `POST` | `/api/v1/fee-periods/{periodId}/area-fees` | Generate charges for the period, optionally filtered by `buildingId` |

Fee management responses use the common `{ success, message, data, timestamp }` envelope. Read-only fee endpoints allow `ADMIN`, `ACCOUNTANT`, and `MANAGER`; changes are limited to `ADMIN` and `ACCOUNTANT`.
| `GET` | `/api/v1/me/payables` | List the signed-in resident's payables, optionally filtered by `periodId` |

Fee category/configuration management, period management, fee application, and area-fee preview/generation require the `ACCOUNTANT` or `ADMIN` role. `GET /api/v1/me/payables` requires the `RESIDENT` role and scopes results to apartments currently granted to the signed-in account; it does not accept an apartment ID from the caller. Its response groups fee lines by apartment and period and includes each due date, the payable amount, the stored calculation basis, and totals. The optional `periodId` filters the result to one collection period.

Period requests use `code`, `name`, `startDate`, `endDate`, and `dueDate`. S05 currently requires a monthly interval `[day 1, day 1 of next month)`; periods cannot overlap. A period with generated payables cannot have its date range changed, and a closed period cannot be edited or billed again.

Fee configuration requests use `unitPrice`, `calculationMethod`, `tierMode`, `cycle`, `roundingRule`, `validFrom`, optional `validTo`, and optional `tiers`. Use `DIEN_TICH` for a flat price per square meter, or `DIEN_TICH_BAC_THANG` with `LUY_TIEN` or `CHON_BAC`. Tier bounds are contiguous `[from, to)` ranges; the final tier has `to: null`. Supported rounding values are `LAM_TRON_DONG` (nearest dong) and `LAM_TRON_NGHIN` (nearest thousand dong), using half-up rounding.

Voluntary fees are regular `LOAI_KHOAN_THU` rows with `group: "TU_NGUYEN"`; they do not use a separate campaign table. Configure `calculationMethod` as `SO_TIEN_TU_NGUYEN` with `unitPrice: 0` for resident-entered amounts, or `SO_TIEN_CO_DINH` with a positive `unitPrice` for a secretary-fixed amount. Neither mode is automatically applied to all apartments. A resident registers an apartment, configuration, and collection period through `POST /api/fee-categories/{categoryId}/registrations`:

```json
{
  "configurationId": 42,
  "periodId": 8,
  "apartmentId": 101,
  "amount": 25000
}
```

For `SO_TIEN_CO_DINH`, omit `amount`; the configured price is used. Registration creates the apartment fee application and its `KHOAN_PHAI_NOP` row, so payment and reconciliation use the existing payable flow. The endpoint requires a resident JWT with active access to the apartment and rejects duplicate registrations or closed/expired periods.

Creating a new price version carries forward the apartments already assigned to the prior version starting on the new effective date. A newly created category with no prior applications must be explicitly assigned using the applications endpoint. Generated rows snapshot area, rate, rounding, and tier breakdown in `KHOAN_PHAI_NOP`; repeating generation skips existing rows.

<<<<<<< HEAD
S11 payment reconciliation is documented in [`s11-payment-reconciliation.md`](s11-payment-reconciliation.md). It accepts one transaction evidence and allocates the confirmed amount across multiple payables in the same apartment.

S13 fee collection and debt reporting is documented in [`s13-collection-report.md`](s13-collection-report.md). `GET /api/v1/accounting/collection-reports` summarizes payable amounts, confirmed allocations, and outstanding debt, optionally filtered by `periodId` and `buildingId`.

New fee configurations accept `LAM_TRON_DONG` (half-up to one dong) or `LAM_TRON_NGHIN` (half-up to one thousand dong). For example, `456400` rounds to `456000`, while `456500` rounds to `457000`. Existing immutable `LAM_TRON_2_SO` configurations retain their historical two-decimal calculation; this legacy value is rejected for new configurations.
=======
New fee configurations accept `LAM_TRON_DONG` (half-up to one dong) or `LAM_TRON_NGHIN` (half-up to one thousand dong). For example, `456400` rounds to `456000`, while `456500` rounds to `457000`. Existing immutable `LAM_TRON_2_SO` configurations retain their historical two-decimal calculation; this legacy value is rejected for new configurations. The repeatable seed also inserts one open period for the current month (`DEMO-YYYY-MM`) and gives `resident.demo` active access to apartment A101 so the demo payables can be read.
>>>>>>> origin/develop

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
