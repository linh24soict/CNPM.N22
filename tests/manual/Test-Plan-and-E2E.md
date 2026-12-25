# Test Plan và ba kịch bản E2E

## Mục tiêu và phạm vi

Kiểm tra các luồng nhìn thấy được của BlueMoon từ đăng nhập đến sử dụng nghiệp vụ, đồng thời xác nhận phân quyền ở UI và API. Bộ test tự động hiện có được liệt kê theo báo cáo trong [Sprint2-Test-Report.md](../report/Sprint2-Test-Report.md); tài liệu này bổ sung kế hoạch kiểm thử thủ công end-to-end.

## Môi trường và dữ liệu

- Backend Spring Boot, MySQL 8.0.16 trở lên, Flyway; frontend Electron/React.
- Chỉ chạy trên database local/dev có seed manual `US01–US15`.
- Tài khoản dùng trong seed: `TEST_admin`, `TEST_manager`, `TEST_accountant`, `TEST_cudan_khongno`, `TEST_cudan_tronghan`, `TEST_cudan_quahan`. Mật khẩu theo seed: `Demo@123`.
- Chi tiết cách nạp seed, căn hộ và trạng thái dữ liệu xem [docs/test-data.md](../../docs/test-data.md).
- Không chạy các bước ghi dữ liệu lên production. Dùng một database test có thể khôi phục trước khi thực hiện luồng thanh toán.

## Tiêu chí vào và ra

**Điều kiện bắt đầu:** migrations chạy xong; profile dev và DB đúng; frontend trỏ vào backend local; seed test đã nạp; các tài khoản đăng nhập được.

**Điều kiện kết thúc:** ba luồng có kết quả Pass/Fail/Blocked được ghi lại; không còn dữ liệu chứng từ thử lẫn trong database sau khi phục hồi fixture; lỗi được ghi vào Bug Report với bước tái hiện và phiên bản.

## Kịch bản E2E

### E2E-01 — Đăng nhập, hồ sơ và RBAC

| Trường | Nội dung |
| --- | --- |
| Ưu tiên | P1 |
| Dữ liệu | `TEST_admin`, `TEST_manager`, `TEST_accountant`, `TEST_cudan_khongno`; mật khẩu `Demo@123` |
| Tiền điều kiện | Seed test đã nạp; người dùng chưa đăng nhập |
| Bước | 1. Đăng nhập lần lượt bằng từng vai trò. 2. Mở hồ sơ người dùng. 3. Với cư dân, xem danh sách căn hộ được cấp quyền. 4. Đăng nhập bằng `TEST_manager` rồi thử thao tác chỉ ADMIN được phép, như quản lý tài khoản. 5. Gọi trực tiếp endpoint tương ứng bằng token manager. |
| Kỳ vọng | Login thành công trả access/refresh token và role đúng. UI chỉ hiện chức năng theo role. Cư dân chỉ thấy căn hộ được cấp. Thao tác admin-only bị chặn tại API với `403`; token thiếu/hết hạn nhận `401`. |
| Kết quả chạy | Chưa chạy trong lượt hoàn thiện tài liệu này; ghi kết quả khi thực hiện. |

### E2E-02 — Tòa nhà, căn hộ và quyền truy cập cư dân

| Trường | Nội dung |
| --- | --- |
| Ưu tiên | P1 |
| Dữ liệu | `TEST_manager`, `TEST_cudan_khongno`, căn `TEST_A101` và `TEST_B101` |
| Tiền điều kiện | Seed test đã nạp, `TEST_A101` đang hoạt động và quyền của cư dân đã được tạo. |
| Bước | 1. Đăng nhập vai trò quản lý và mở danh sách tòa/căn. 2. Tìm `TEST_A101`, mở chi tiết để xác nhận tòa, trạng thái và cư trú. 3. Đăng nhập cư dân có quyền A101 và xem căn hộ của mình. 4. Dùng cùng token gọi chi tiết B101 nếu B101 không nằm trong quyền của tài khoản đó. 5. Trên môi trường disposable, thử đặt căn vào tòa ngừng hoạt động và thử xóa căn còn quan hệ dữ liệu. |
| Kỳ vọng | Danh sách/chi tiết hiển thị đúng ERD và trạng thái. Cư dân xem được căn được cấp; căn ngoài phạm vi trả `403`. Ràng buộc tòa ngừng hoạt động và khóa ngoại từ chối thao tác không hợp lệ, không làm mất bản ghi liên quan. |
| Kết quả chạy | Chưa chạy trong lượt hoàn thiện tài liệu này; ghi kết quả khi thực hiện. |

### E2E-03 — Nghĩa vụ, minh chứng, đối soát và biên nhận

| Trường | Nội dung |
| --- | --- |
| Ưu tiên | P1 |
| Dữ liệu | `TEST_accountant`, `TEST_cudan_tronghan`, kỳ thu mở trong database disposable |
| Tiền điều kiện | MySQL/Flyway và seed hoạt động; có kỳ thu mở, khoản phải nộp chưa thanh toán và file minh chứng mẫu. |
| Bước | 1. Kế toán xác nhận kỳ thu mở và khoản phải nộp. 2. Cư dân xem công nợ của căn mình và nộp minh chứng cho một khoản còn dư. 3. Kế toán mở hàng chờ, kiểm tra số tiền và xác nhận. 4. Cư dân mở lịch sử thanh toán và biên nhận. 5. Kiểm tra báo cáo thu đối chiếu cùng kỳ. 6. Trên fixture reset riêng, lặp lại với thao tác từ chối và nhập lý do. |
| Kỳ vọng | Minh chứng chờ đối soát xuất hiện một lần; xác nhận tạo giao dịch/phân bổ trong cùng nghiệp vụ; số dư giảm đúng; mã biên nhận duy nhất truy vấn được; báo cáo phản ánh khoản đã thu. Từ chối lưu lý do và không tạo thanh toán/phân bổ. |
| Kết quả chạy | Chưa chạy trong lượt hoàn thiện tài liệu này; cần reset fixture giữa nhánh chấp nhận và từ chối. |

## Nhật ký chạy

| Ngày | Commit | Môi trường | E2E-01 | E2E-02 | E2E-03 | Người chạy / ghi chú |
| --- | --- | --- | --- | --- | --- | --- |
| Chưa ghi | Chưa ghi | Chưa ghi | Chưa chạy | Chưa chạy | Chưa chạy | Điền sau khi chạy manual trên DB disposable |

Không đánh dấu các kịch bản trên là đã đạt cho đến khi có nhật ký thực thi. Kết quả kiểm thử tự động đã ghi trước đó được giữ ở [báo cáo Sprint 2](../report/Sprint2-Test-Report.md).
