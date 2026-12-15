# Backend setup — TV2 / CORE

Backend dùng Java 21, Maven Wrapper, Spring Boot và MySQL 8.4.
Cấu trúc controller/service/repository/entity/dto/config đã có sẵn.

## Khởi tạo database

Chạy `database/schema.sql` trên **database mới, rỗng** bằng MySQL CLI
hoặc công cụ hỗ trợ `DELIMITER`. Script tạo database `bluemoon`, 26 bảng,
36 trigger, 8 procedure và 1 function.

```sh
mysql -u root -p < database/schema.sql
```

Bảng `TOA_NHA` nối trực tiếp tới `CAN_HO.id_toa`; tầng vẫn nằm trong `CAN_HO.so_tang`.
Tạo tòa trước căn hộ. Mã căn hộ duy nhất trong từng tòa.
Trạng thái tòa: `CHUA_HOAT_DONG`, `DANG_HOAT_DONG` (mặc định),
`TAM_NGUNG`, `NGUNG_HOAT_DONG`.

Đây không phải migration cho database đã có dữ liệu. Không chạy migration
gửi xe cũ bên ngoài repo sau schema này vì migration cũ xóa `TOA_NHA`.
Hibernate được đặt `ddl-auto=none` để không tự sửa cấu trúc SQL/trigger.

Tạo tài khoản MySQL riêng, thay mật khẩu mẫu bằng mật khẩu local:

```sql
CREATE USER 'bluemoon_app'@'localhost' IDENTIFIED BY 'replace_with_your_local_password';
GRANT SELECT, INSERT, UPDATE, DELETE, EXECUTE ON bluemoon.* TO 'bluemoon_app'@'localhost';
```

## Chạy backend

Từ thư mục `backend`, khai báo biến môi trường theo `.env.example`:

```sh
export DB_URL='jdbc:mysql://localhost:3306/bluemoon?connectionTimeZone=Asia/Ho_Chi_Minh'
export DB_USERNAME='bluemoon_app'
export DB_PASSWORD='replace_with_your_local_password'
bash mvnw spring-boot:run
```

Ứng dụng mặc định dùng profile `dev`, cổng `8080` (đổi bằng `SERVER_PORT`).
Spring Boot không tự đọc file `.env`; cần export biến hoặc cấu hình Environment
variables trong IDE. Không commit mật khẩu thật.

## Production and frontend integration

Set `SPRING_PROFILES_ACTIVE=prod` and supply `DB_URL`, `DB_USERNAME` and
`DB_PASSWORD`. Set `CORS_ALLOWED_ORIGINS` to a comma-separated list of trusted
frontend origins when frontend and backend use different origins. Production
allows no cross-origin requests by default. Development allows Vite on
`http://localhost:5173` and `http://127.0.0.1:5173`.

Spring MVC request errors use the standard Problem Details response. Align
the authentication error contract when integrating the S00 security layer.

## Kiểm thử

```sh
cd backend
bash mvnw -B -ntp verify
```

Test mặc định dùng H2 riêng qua profile `test`, không cần MySQL local.
H2 không dùng để xác nhận toàn bộ SQL MySQL/trigger.

Để kiểm tra với **database MySQL dùng riêng cho test**, import schema trước,
rồi chạy (không trỏ vào database có dữ liệu cần giữ):

```sh
export SPRING_DATASOURCE_URL='jdbc:mysql://127.0.0.1:3306/bluemoon'
export SPRING_DATASOURCE_USERNAME='bluemoon_app'
export SPRING_DATASOURCE_PASSWORD='replace_with_your_local_password'
export SPRING_DATASOURCE_DRIVER_CLASS_NAME='com.mysql.cj.jdbc.Driver'
export RUN_MYSQL_TESTS=true
bash mvnw -B -ntp verify
```

`MySqlConnectionTests` kiểm tra kết nối thật, số bảng/trigger và khóa ngoại tòa nhà.
Các kiểm thử nghiệp vụ có thể xóa/tạo lại dữ liệu test.

## Git / PR

Nhánh setup: `tv2/chore/core-db-setup`; phần Auth dùng nhánh riêng
`tv2/feat/s00-identity-session`. Chia commit theo thay đổi có ý nghĩa và gắn
`CORE`, `S00`, `TEST` hoặc `README`. Nhánh chung cần cập nhật bằng
`git pull --rebase` khi working tree sạch trước khi push; không force-push nhánh chung.
Khi tích hợp PR, dùng **Create a merge commit**, không squash.
Base hiện tại của repo là `develop`; nhóm cần thống nhất trước khi đổi sang `main`.
