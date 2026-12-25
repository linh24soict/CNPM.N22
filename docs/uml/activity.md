# Activity Diagram — thanh toán và đối soát

```mermaid
flowchart TD
  Start([Bắt đầu]) --> Login[Cư dân đăng nhập]
  Login --> View[Hệ thống tải công nợ của các căn hộ được cấp quyền]
  View --> Choose[Chọn khoản phải nộp]
  Choose --> Submit[Gửi minh chứng và mã giao dịch]
  Submit --> Validate{Dữ liệu hợp lệ?}
  Validate -- Không --> Error[Hiển thị lỗi, chưa tạo yêu cầu]
  Error --> Submit
  Validate -- Có --> Pending[Lưu minh chứng ở trạng thái chờ đối soát]
  Pending --> AccountantLogin[Kế toán mở hàng chờ đối soát]
  AccountantLogin --> Inspect[Kế toán kiểm tra số tiền, chứng từ và khoản phải nộp]
  Inspect --> Decision{Chấp nhận?}
  Decision -- Không --> Reject[Nhập lý do từ chối]
  Reject --> NotifyReject[Thông báo kết quả cho cư dân]
  Decision -- Có --> Allocate[Trong giao dịch, tạo thanh toán và phân bổ vào nghĩa vụ]
  Allocate --> Receipt[Tạo biên nhận cho giao dịch]
  Receipt --> NotifyAccept[Thông báo kết quả cho cư dân]
  NotifyReject --> End([Kết thúc])
  NotifyAccept --> End
```
