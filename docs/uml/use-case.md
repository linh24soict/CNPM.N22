# Use Case Diagram

```mermaid
flowchart LR
  Admin[Quản trị viên]
  Manager[Ban quản lý]
  Accountant[Kế toán]
  Resident[Cư dân]

  subgraph BlueMoon[BlueMoon]
    Login((Đăng nhập, refresh, đăng xuất))
    Account((Quản lý tài khoản và vai trò))
    Property((Quản lý tòa nhà và căn hộ))
    Residency((Quản lý cư dân, hộ và cư trú))
    Fee((Cấu hình khoản thu và kỳ thu))
    Billing((Tạo nghĩa vụ và xem công nợ))
    Utility((Nhập chỉ số điện nước))
    Parking((Quản lý đăng ký gửi xe))
    Notice((Gửi và đọc thông báo))
    Evidence((Gửi minh chứng thanh toán))
    Reconcile((Đối soát, từ chối hoặc xác nhận))
    Receipt((Tra cứu và tải biên nhận))
    Report((Xem báo cáo thu))
  end

  Admin --> Login
  Admin --> Account
  Manager --> Login
  Manager --> Property
  Manager --> Residency
  Manager --> Parking
  Manager --> Notice
  Accountant --> Login
  Accountant --> Fee
  Accountant --> Billing
  Accountant --> Utility
  Accountant --> Reconcile
  Accountant --> Report
  Accountant --> Receipt
  Resident --> Login
  Resident --> Billing
  Resident --> Evidence
  Resident --> Receipt
  Resident --> Notice
```
