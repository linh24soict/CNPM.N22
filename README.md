
# BlueMoon - Hệ thống Quản trị & Thu phí Chung cư (CNPM.N22)

Phần mềm Desktop App hỗ trợ Ban Quản Lý, Kế Toán và Cư Dân theo dõi căn hộ, nhân khẩu, phương tiện gửi xe, chỉ số điện nước, quản lý các khoản thu phí định kỳ/tự nguyện và đối soát thanh toán.

## 1. Kiến trúc công nghệ
* **Frontend (Desktop App):** React + Vite bọc Electron, giao diện Ant Design (`frontend/`).
* **Backend (REST API):** Java Spring Boot, Spring Security / JWT (`backend/`).
* **Database:** MySQL 8.x & Flyway Migration (`database/`).
* **Kiểm thử & Báo cáo:** Vitest, JUnit, báo cáo QA (`tests/report/`).

## 2. Hướng dẫn cài đặt & Chạy thử nghiệm

### Bước 1: Khởi tạo Cơ sở dữ liệu (MySQL)
1. Tạo database tên `bluemoon` trên MySQL Server.
2. Chạy file khởi tạo bảng `database/schema.sql` (hoặc cấu hình thông số kết nối trong `backend/src/main/resources/application-dev.properties` và chạy Spring Boot để Flyway tự động nạp dữ liệu).

### Bước 2: Chạy Backend (Java Spring Boot)
```bash
cd backend
mvn spring-boot:run
```

### Bước 3: Chạy Frontend / Desktop App (Electron)
```bash
cd frontend
npm install
npm run electron:dev
```
*Để chạy kiểm thử giao diện tự động:*
```bash
npm run test
```

## 3. Tài khoản test phân quyền mặc định (Môi trường Dev - S00)

| Tên đăng nhập | Mật khẩu | Vai trò (`Role`) | Phạm vi truy cập |
| :--- | :--- | :--- | :--- |
| `admin` | Bất kỳ (VD: `123456`) | `ADMIN` | Toàn quyền hệ thống & Quản lý tài khoản (`UC18`) |
| `manager` | Bất kỳ (VD: `123456`) | `MANAGER` | Quản lý tòa nhà, căn hộ, cư dân, phương tiện, thông báo |
| `accountant` | Bất kỳ (VD: `123456`) | `ACCOUNTANT` | Quản lý khoản thu, điện nước, đối soát thanh toán, báo cáo |
| `resident` | Bất kỳ (VD: `123456`) | `RESIDENT` | Xem công nợ, gửi minh chứng nộp tiền, xem biên nhận & thông báo |


