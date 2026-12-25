# Bug Report

Các mục dưới đây lấy từ test report hiện có và lịch sử thay đổi trên repository. Trạng thái `Open` nghĩa là cần tái hiện/xác nhận trên commit hiện tại; `Resolved in history` chỉ ra fix có trong Git history, không khẳng định đã chạy lại kiểm thử ở commit mới nhất.

| ID | Khu vực | Mô tả và bước tái hiện | Kỳ vọng | Thực tế đã ghi nhận | Mức độ | Trạng thái / bằng chứng |
| --- | --- | --- | --- | --- | --- | --- |
| BUG-001 | Flyway / H2 | Chạy backend test profile dùng H2 để nạp migration V1; constraint `THANH_VIEN_HO.la_chu_ho BOOLEAN` dùng `CHECK (la_chu_ho IN (0,1))`. | Migration chạy trên H2 mà không so sánh BOOLEAN với INTEGER; MySQL vẫn giữ đúng ràng buộc 0/1. | Báo cáo Sprint 2 ghi `Values of types "BOOLEAN" and "INTEGER" are not comparable`, 11 lỗi integration khi bật `RUN_MYSQL_TESTS=true`. Cây `develop` hiện vẫn có biểu thức `IN (0,1)` ở V1. | High — chặn suite H2 tích hợp | **Open / cần xác minh.** Chưa sửa migration trong gói tài liệu. Báo cáo QA cùng file ghi backend CI MySQL 8.4: 106 test, 0 lỗi; điều đó không chứng minh H2 đã hết lỗi. |
| BUG-002 | S00 UI / tạo tài khoản | Form tài khoản không chuẩn hóa và kiểm tra đầy đủ các trường theo API/ERD trước khi gửi: username/email/phone, password, ID cư dân/căn hộ. | Form gửi đúng kiểu dữ liệu và hiển thị validation trước khi gọi API. | Lịch sử commit có các thay đổi trim/validation, giới hạn ID BIGINT, password và ánh xạ `residentId`/`personId`. | Medium | **Resolved in history.** `deec43a` (`fix(S00): align account forms with API validation`); `d107408` tiếp tục đồng bộ UserManagementPage với ERD. Cần regression run nếu muốn xác nhận trên HEAD. |
| BUG-003 | README / tài khoản test | Hướng dẫn gốc ghi `admin/manager/accountant/resident` và “mật khẩu bất kỳ”, không khớp tài khoản seed. | Tài liệu dùng đúng login và password của seed local. | Manual seed khai báo `TEST_*`; seed nền khai báo `*.demo`; hai bộ dùng `Demo@123`. | Low | **Resolved in documentation change.** README nay dẫn về `docs/test-data.md`; nguồn mật khẩu là SQL seed. |
| BUG-004 | QA report / số lượng test | Ảnh checklist giao việc ghi 109 JUnit + 41 Vitest (150 test). `Sprint2-Test-Report.md` trong repository ghi backend CI 106 test và frontend regression 43 test (149 test). | Một báo cáo cùng một commit ghi đúng test count, tên suite và kết quả. | Hai nguồn đưa ra tổng số khác nhau; có thể khác commit/phạm vi suite nhưng chưa có SHA và lệnh chạy trong checklist để đối chiếu. | Low | **Open / cần reconcile.** Không thay số liệu của báo cáo gốc bằng số trong ảnh; cần lấy workflow/commit mà checklist dựa vào. |
| BUG-005 | Cấu hình production / Flyway seed | Chạy backend với `prod`: `application-prod.properties` không ghi đè `spring.flyway.locations`, còn cấu hình gốc gồm `classpath:db/seeds`. Repeatable seed nền tạo `admin.demo`, `manager.demo`, `accountant.demo`, `resident.demo` với mật khẩu `Demo@123`. | Seed tài khoản demo chỉ được nạp ở môi trường dev/test; production chỉ chạy schema migrations cần thiết. | Theo cấu hình trong repo, production kế thừa đường dẫn seed chung. Chưa kiểm tra deploy thật hoặc dữ liệu DB production. | High | **Open / cần sửa cấu hình và xác minh.** Không dùng production cho bước tái hiện; hiện chỉ ghi nhận từ config và SQL trong repository. |
| BUG-006 | Password hashing | `R__seed_initial_data.sql` có BCrypt hash strength 12, còn `SecurityConfig` khởi tạo `new BCryptPasswordEncoder()` không truyền strength. | Runtime encoder và seed hash cùng strength theo quyết định trong thiết kế S00. | Seed demo dùng cost 12; encoder runtime dùng strength mặc định 10. Password vẫn có thể xác minh, nhưng cấu hình không đồng nhất. | Low | **Open / cần team chốt.** Tài liệu đã phản ánh hai giá trị thực tế, chưa đổi chính sách bảo mật. |

## Phân biệt lịch sử và trạng thái hiện tại

- H2/Flyway là lỗi được ghi nhận trong `tests/report/Sprint2-Test-Report.md`; mã migration trên develop vẫn cần một lần chạy xác nhận. Không đánh dấu nó là đã sửa chỉ dựa vào MySQL CI pass.
- S00 UI được ghi nhận là đã chỉnh trong Git history. Tài liệu này không tuyên bố suite đã chạy lại trên HEAD hiện tại.
- Số lượng test ở checklist và báo cáo trong repo không khớp; xem BUG-004. Cần gắn mỗi con số với commit SHA và suite trước khi ghi thành một tổng chính thức.
- Cấu hình production được ghi nhận bằng việc đọc file cấu hình và seed; chưa chạy môi trường production. Không xem đây là kết quả runtime.
- Chưa có lỗi UI độc lập nào khác trong test report nguồn với bước tái hiện/expected/actual đủ dữ kiện để tạo bug riêng. Không suy diễn thêm lỗi từ danh sách commit.

## Mẫu cập nhật khi tái hiện

Khi chạy lại, ghi commit SHA, OS, Java, DB/version, profile, bước tái hiện tối thiểu, kết quả mong đợi/thực tế, log ngắn, mức độ, người nhận xử lý và kết quả kiểm tra sau fix.
