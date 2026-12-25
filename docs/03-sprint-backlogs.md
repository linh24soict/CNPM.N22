# 3. Sprint Backlogs — Dự án BlueMoon (CNPM.N22)

## 3.1. Sprint 1 Backlog (07/12/2026 – 22/12/2026)
* **Mục tiêu Sprint 1**: Dựng khung kiến trúc Electron + React + Spring Boot + MySQL CI; hoàn thiện xác thực RBAC (`S00`) và toàn bộ luồng nền tảng quản lý tòa nhà, cư trú, cấu hình phí và lập kỳ thu (`US01–US07`).

| US ID | Nội dung công việc chính | Vai trò | Ưu tiên | Phụ trách | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **S00** | Xác thực JWT, xoay vòng Refresh Token, khóa tài khoản & quản lý người dùng | Tất cả / Admin | Must Have | Đặng Tân Đạt, Phạm Diệu Linh | Done |
| **US01** | Quản lý danh sách tòa nhà, tầng, căn hộ và trạng thái sử dụng | Ban quản lý | Must Have | Phạm Diệu Linh | Done |
| **US02** | Lưu và quản lý thông tin chủ sở hữu, hộ gia đình và cư dân theo căn hộ | Ban quản lý | Must Have | Đặng Tân Đạt, Phạm Diệu Linh | Done |
| **US03** | Cập nhật chuyển đến, chuyển đi, thay đổi thành viên và lịch sử cư trú | Ban quản lý | Must Have | Đặng Tân Đạt, Phạm Diệu Linh | Done |
| **US04** | Cấu hình loại khoản thu, đơn giá, chu kỳ và đối tượng áp dụng | Kế toán | Must Have | Bùi Mai Hân, Phạm Diệu Linh | Done |
| **US05** | Tự động tính phí dịch vụ định kỳ theo diện tích, bậc thang và quy tắc làm tròn | Kế toán | Must Have | Bùi Mai Hân | Done |
| **US06** | Lập kỳ thu và phát sinh danh sách khoản phải nộp cho từng căn hộ | Kế toán | Must Have | Bùi Mai Hân, Phạm Diệu Linh | Done |
| **US07** | Tra cứu chi tiết khoản phí, căn cứ tính, hạn nộp và tổng phải thanh toán | Cư dân / Chủ hộ | Must Have | Đặng Tân Đạt, Phạm Diệu Linh | Done |

---

## 3.2. Sprint 2 Backlog (23/12/2026 – 25/12/2026)
* **Mục tiêu Sprint 2**: Hoàn thiện luồng thông báo, gửi minh chứng, đối soát thanh toán, xuất biên nhận PDF, báo cáo tài chính (`US08–US13`) và triển khai toàn bộ phân hệ dịch vụ mở rộng (`US14–US15`).

| US ID | Nội dung công việc chính | Vai trò | Ưu tiên | Phụ trách | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **US08** | Gửi thông báo kỳ thu và nhắc các căn hộ chưa thanh toán hoặc quá hạn | BQL / Kế toán | Must Have | Phạm Diệu Linh, Đặng Tân Đạt | Done |
| **US09** | Tra cứu lịch sử thanh toán và các khoản công nợ của căn hộ | Cư dân / Chủ hộ | Must Have | Đặng Tân Đạt, Phạm Diệu Linh | Done |
| **US10** | Gửi thông tin chuyển khoản hoặc ảnh minh chứng để kế toán đối soát | Cư dân / Chủ hộ | Must Have | SOEUN SEYLEAK, Phạm Diệu Linh | Done |
| **US11** | Đối soát giao dịch, xác nhận tiền thực nhận và phân bổ công nợ | Kế toán | Must Have | Bùi Mai Hân, Phạm Diệu Linh | Done |
| **US12** | Lưu và xuất biên nhận PDF tiếng Việt, tra cứu lịch sử giao dịch | Kế toán / Cư dân | Must Have | Bùi Mai Hân, Phạm Diệu Linh | Done |
| **US13** | Tổng hợp báo cáo phải thu, đã thu và còn nợ; lọc và xuất CSV | BQL / Kế toán | Must Have | Bùi Mai Hân, Phạm Diệu Linh | Done |
| **US14** | Quản lý phương tiện đăng ký của căn hộ và tính phí gửi xe định kỳ | Ban quản lý | Could Have | SOEUN SEYLEAK, Phạm Diệu Linh | Done |
| **US15** | Nhập tay & Import CSV điện nước nguyên tử 7 cột để lập khoản thu hộ | BQL / Kế toán | Could Have | SOEUN SEYLEAK, Phạm Diệu Linh | Done |
