# Dữ liệu kiểm thử thủ công US01–US15

## Phạm vi và cách nạp

`R__seed_manual_us01_us15.sql` nằm trong `backend/src/main/resources/db/seeds/manual-test/` và chỉ được Flyway nạp khi chạy profile `dev`. Profile mặc định chỉ quét migration; profile `test` tiếp tục dùng H2 và không nạp seed MySQL; `prod` chỉ quét migration. Seed dùng mã `TEST_`, kiểm tra khóa nghiệp vụ trước khi thêm và không xóa dữ liệu khác. Có thể khởi động lại backend nhiều lần để Flyway xác nhận seed không nhân đôi.

1. Tạo một schema MySQL sạch tên `bluemoon`, dùng MySQL 8.0.16 trở lên.
2. Cấu hình `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET` theo `docs/backend-setup.md`.
3. Từ thư mục `backend`, chạy `./mvnw spring-boot:run -Dspring-boot.run.profiles=dev` (PowerShell: `./mvnw.cmd spring-boot:run -Dspring-boot.run.profiles=dev`). Flyway chạy migration và seed.
4. Sau lần khởi động đầu tiên, chạy file manual seed trực tiếp hai lần để kiểm tra idempotency (từ thư mục `backend`; lệnh sẽ hỏi mật khẩu MySQL nếu cần):

   ```powershell
   mysql --default-character-set=utf8mb4 --host=localhost --user=root --database=bluemoon --execute="source src/main/resources/db/seeds/manual-test/R__seed_manual_us01_us15.sql"
   mysql --default-character-set=utf8mb4 --host=localhost --user=root --database=bluemoon --execute="source src/main/resources/db/seeds/manual-test/R__seed_manual_us01_us15.sql"
   ```

   Khởi động lại backend sau đó; Flyway không chạy seed lặp lại nếu checksum không đổi. Không chạy seed trực tiếp trên production.
5. Sau khi có token đăng nhập, gọi endpoint ở các controller tương ứng với tiền tố `http://localhost:8080/api/v1`. Request/response có envelope `success`, `message`, `data`, `timestamp`.

## Tài khoản

Mật khẩu chung: **`Demo@123`**. Hash trong seed là BCrypt hash đang dùng trong `R__seed_initial_data.sql`.

| Tài khoản | Vai trò | Trạng thái / dữ liệu |
| --- | --- | --- |
| `TEST_admin` | ADMIN | tài khoản quản trị |
| `TEST_manager` | MANAGER (DB: `QUAN_LY`) | quản lý |
| `TEST_accountant` | ACCOUNTANT (DB: `KE_TOAN`) | kế toán |
| `TEST_cudan_khongno` | RESIDENT | căn `TEST_A101`, các khoản lịch sử và kỳ hiện tại đã phân bổ đủ |
| `TEST_cudan_tronghan` | RESIDENT | căn `TEST_A102`, lịch sử đã trả; kỳ hiện tại còn một phần, hạn còn trong tương lai |
| `TEST_cudan_quahan` | RESIDENT | căn `TEST_B101`, còn khoản chưa trả ở các kỳ đã quá hạn |
| `TEST_cudan_hai_can` | RESIDENT | có quyền `TEST_B201` và `TEST_B301` |
| `TEST_bikhoa` | RESIDENT | `BI_KHOA`, dùng thử đăng nhập bị khóa |

Các tài khoản cư dân chỉ có quyền với căn hộ được ghi trong `QUYEN_CAN_HO`. Dùng một token cư dân để gọi chi tiết căn hộ khác và kiểm tra trả `403`.

## Các dữ liệu và bước thử theo US

| US | Dữ liệu dùng | Bước thử | Kết quả mong đợi / trường hợp lỗi |
| --- | --- | --- | --- |
| US01 | `TEST_A`, `TEST_B`; căn `TEST_A101`… có `OCCUPIED`, `VACANT`, `MAINTENANCE`; `TEST_A301` trống, `TEST_A101` có dữ liệu liên quan | GET `/buildings`, `/apartments`; thử DELETE `TEST_A301`, rồi `TEST_A101` | Danh sách có hai tòa/nhiều tầng; căn trống xóa được; căn có quan hệ bị từ chối do liên kết. `TEST_A401` dùng thử bộ lọc bảo trì. |
| US02 | `TEST_HO_A101`, chủ hiện tại `test.an`, chủ cũ `test.chucu`; `TEST_HO_B101` có chủ cho thuê `test.chothue`, cư dân `test.chi` | GET `/apartments/{id}/owners?asOf=...`; xem household/resident | Lịch sử chủ sở hữu tách theo ngày; căn B101 có chủ sở hữu khác cư dân đang ở. |
| US03 | Hộ A101 có thành viên hiện tại và một thành viên lịch sử đã chuyển đi; `BIEN_DONG_CU_TRU` có MOVE_IN/MOVE_OUT và một biến động hiệu lực tương lai | GET `/residents`, `/households`, `/residency-changes`; thử luồng cập nhật/chuyển đi qua API | Lịch sử còn bản ghi cũ, biến động tương lai hiển thị theo ngày hiệu lực. Thử cập nhật không hợp lệ: ngày hiệu lực làm chồng lấn cư trú hoặc không có thành viên thay thế hợp lệ. |
| US04 | `TEST_QUAN_LY` (diện tích, bản cũ/mới, làm tròn đồng/nghìn), `TEST_WIFI` (`CO_DINH`, 300.000đ), `TEST_LUY_TIEN` và `TEST_CHON_BAC`, `TEST_QUY_TU_NGUYEN` | GET `/fee-categories` và `/{id}/configurations`; thử preview kỳ mở với category/period APIs | Cấu hình có các cách tính, tier modes và phiên bản. Cấu hình tự nguyện cố định tạo nghĩa vụ khi đăng ký; không gửi số tiền tùy ý cho loại cố định. |
| US05 | `TEST_A101` 50,00 m²; `TEST_A102` 50,01 m²; `TEST_B101` 60,00 m²; `TEST_B102` 60,01 m²; `TEST_A201` 75,50 m² | POST `/fee-periods/{periodId}/area-fees/preview` cho kỳ mở | Phí lũy tiến/chọn bậc đúng tại biên `[from,to)`; diện tích lẻ giữ số lượng và tiền theo quy tắc làm tròn. |
| US06/07 | Ba kỳ lịch sử liền nhau đã chốt; kỳ hiện tại `DANG_LAP` đã có phí; kỳ mở tương lai không có KPN riêng | GET `/fee-periods`; preview rồi POST generate cho kỳ tương lai | Kỳ tháng liền nhau, không chồng lấn. Kỳ chốt không lập phí được; kỳ mở chưa có phí preview được rồi generate; chạy generate lần hai báo bỏ qua khoản đã có. |
| US08 | A101 đã trả đủ; A102 trả một phần trong hạn; B101 nợ kỳ quá hạn; thông báo `TEST_ Thông báo kỳ thu` có `doc_luc` null và có ngày đọc | Cư dân GET `/me/payables`, GET hộp thư thông báo | Tổng phải nộp/đã trả/còn nợ khớp phân bổ; A102 chưa quá hạn, B101 quá hạn; trạng thái đọc khác nhau. Cư dân không đọc được payables của căn khác. |
| US09/12 | A101 có một giao dịch phân bổ nhiều khoản/kỳ và biên nhận; A102 có giao dịch lịch sử đầy đủ + 2 giao dịch nhỏ cùng căn hiện tại | Dùng API resident/accounting xem payables, submit evidence, xác nhận và GET `/receipts/{receiptNumber}` | Mỗi payment allocation cùng căn, tổng allocation bằng tiền nhận khi xác nhận; biên nhận gắn một payment; thanh toán nhiều lần làm giảm số dư từng lần. |
| US10/11 | `MINH_CHUNG`: `CHO_DOI_SOAT` có ảnh và chỉ có nội dung, `DA_CHAP_NHAN`, `BI_TU_CHOI`; mã `TEST_TT-FULL` bị lặp có chủ đích trong evidence | GET `/accounting/payment-reconciliations`; mở detail; thử confirm/reject; xem file mẫu | Chờ duyệt xuất hiện; evidence đã xác nhận có payment, bị từ chối có lý do; mã giao dịch lặp cần bị từ chối khi gửi mới. `files/manual-test/TEST_payment_sample.png` là ảnh mẫu; không phải file được upload qua endpoint. |
| US13 | 4 kỳ, 2 tòa, nhiều loại phí, khoản đã trả đủ/một phần/chưa trả | GET `/accounting/collection-reports/items` với từng `periodId`, `buildingId`, category/status filter mà UI cung cấp | Đổi kỳ/tòa/trạng thái cho tập kết quả khác nhau; tổng phải thu = tổng KPN, đã thu = tổng phân bổ, còn nợ = chênh lệch. |
| US14 | Xe máy, ô tô; A101 có hai xe đang hiệu lực; B201 có đăng ký đã kết thúc | GET `/parking/vehicle-types`, `/parking/registrations?status=ACTIVE|ENDED|ALL` | ACTIVE/ENDED trả nhóm khác nhau; một căn có nhiều phương tiện. |
| US15 | Kỳ hiện tại có DIEN đã chốt công nợ (A101) và NUOC/INTERNET nháp; fixture CSV bên dưới | GET `/utilities/periods/{id}/records`; POST `/imports` với CSV hợp lệ; thử từng file lỗi; POST `/confirm` | Bản ghi có `DA_CHOT_CONG_NO`/`NHAP_TAM`; import hợp lệ thêm các dòng; mỗi CSV lỗi trả lỗi theo dòng và rollback cả file. |

### CSV và ảnh fixture

Các file được đặt trong `files/manual-test/`:

- `TEST_utility_valid.csv`: header + hai dòng hợp lệ.
- `TEST_utility_duplicate.csv`: cùng kỳ/căn/dịch vụ hai lần, lỗi trùng.
- `TEST_utility_bad_apartment.csv`: mã căn không tồn tại.
- `TEST_utility_negative.csv`: số tiền âm.
- `TEST_utility_missing_column.csv`: dòng thiếu cột (import yêu cầu đúng 7 cột dữ liệu).
- `TEST_payment_sample.png`: ảnh PNG nhỏ mẫu để upload thử qua `/me/payment-evidences/upload`.

CSV import hiện bỏ qua dòng đầu làm header; mỗi dòng còn lại phải có 7 cột theo thứ tự `apartmentCode,service,provider,customerCode,oldIndex,newIndex,amount`. `INTERNET` có thể để trống hai chỉ số; `DIEN` và `NUOC` cần chỉ số mới không nhỏ hơn chỉ số cũ.

## Ghi chú cần xác nhận khi kiểm thử

- Seed được thiết kế cho MySQL 8.0.16+ vì có CHECK, JSON và trigger/procedure. H2 test profile không nạp seed này.
- Frontend route `/v1/me/voluntary-campaigns` được ghi nhận là chưa đối chiếu ở hướng dẫn này; API backend hiện có `VoluntaryCampaignController`, vì vậy hãy kiểm tra route thực tế theo nhánh đang chạy.
- Chưa có giao diện quản lý chủ sở hữu; phần chủ sở hữu thử bằng API `/apartments/{apartmentId}/owners`.
- File ảnh mẫu nằm trong repo để upload thủ công; seed chỉ lưu đường dẫn tham chiếu, không tự chép ảnh vào thư mục `uploads/evidences`.
- Gọi API tự động sau khi seed phụ thuộc DB local và JWT/cấu hình tại máy chạy. Ghi trạng thái thực thi vào báo cáo cuối, không xem seed thành công là bằng chứng endpoint đã chạy.
