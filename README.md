
# BlueMoon — Hệ thống quản trị và thu phí chung cư

BlueMoon là ứng dụng desktop cho ban quản lý, kế toán và cư dân. Hệ thống quản lý tòa nhà, căn hộ, cư trú, khoản thu, kỳ thu, điện nước, gửi xe, công nợ, thanh toán, biên nhận và thông báo.

## Cấu trúc dự án

- `frontend/`: React, Vite, Ant Design và Electron.
- `backend/`: REST API Java Spring Boot, Spring Security và JWT.
- `database/` và `backend/src/main/resources/db/migration/`: lược đồ MySQL và Flyway migrations.
- `tests/`: kiểm thử tự động, fixtures và báo cáo QA.
- `docs/`: API contracts, kiến trúc, UML, wireframe và kế hoạch kiểm thử.

## Chạy ứng dụng local

Hướng dẫn đầy đủ về cài đặt, chạy local, tài khoản demo và đóng gói/triển khai nằm trong [hướng dẫn cài đặt và triển khai](docs/install-run-deploy.md).

1. Cài MySQL 8.0.16 trở lên và tạo database `bluemoon`.
2. Cấu hình `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` theo [hướng dẫn backend](docs/backend-setup.md).
3. Từ `backend/`, chạy `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev` (Windows: `./mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=dev`). Flyway quản lý schema; seed manual US01–US15 chỉ nạp trong profile `dev`.
4. Từ `frontend/`, chạy `npm install` rồi `npm run electron:dev`.

Chỉ dùng tài khoản và seed trong [dữ liệu kiểm thử](docs/test-data.md) ở môi trường local. Không dùng các tài khoản demo trên production.

## Tài liệu

- [Tổng quan tài liệu và API](docs/README.md)
- [Hướng dẫn cài đặt, chạy và triển khai](docs/install-run-deploy.md)
- [Sơ đồ UML](docs/uml/README.md)
- [Wireframe các màn hình chính](docs/prototype/README.md)
- [Test plan và ba kịch bản E2E](tests/manual/Test-Plan-and-E2E.md)
- [Bug report](tests/report/Bug-Report.md)
- [Dữ liệu kiểm thử và tài khoản](docs/test-data.md)
- [Báo cáo kiểm thử Sprint 2](tests/report/Sprint2-Test-Report.md)
- [Đối chiếu tác giả commit S00–S01](docs/qa/s00-s01-commit-attribution.md)


