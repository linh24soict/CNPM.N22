# S11 — Đối soát giao dịch thanh toán

## Luồng xử lý

1. Cư dân gửi một minh chứng giao dịch cho căn hộ. Minh chứng chứa nguồn giao dịch, mã giao dịch ngoài (bắt buộc với chuyển khoản/ví), số tiền khai báo và nội dung hoặc đường dẫn tệp. Minh chứng ở trạng thái `CHO_DOI_SOAT`; lúc này chưa tạo `THANH_TOAN`.
2. Kế toán mở hàng đợi đối soát, xem minh chứng và các khoản còn nợ của căn hộ.
3. Kế toán nhập số tiền thực nhận, thời điểm nhận và danh sách phân bổ. Một giao dịch có thể phân bổ cho nhiều `KHOAN_PHAI_NOP` của cùng căn hộ.
4. Backend khóa minh chứng và các khoản liên quan, kiểm tra số dư, rồi trong một transaction tạo `THANH_TOAN`, các dòng `PHAN_BO_THANH_TOAN`, `BIEN_NHAN`, và đổi minh chứng sang `DA_CHAP_NHAN`. Nếu bất kỳ bước nào lỗi, toàn bộ transaction rollback.
5. Kế toán có thể từ chối minh chứng với lý do. Hệ thống đặt `BI_TU_CHOI` và lưu người thao tác/lý do vào `NHAT_KY_HE_THONG`.

## API

- `POST /api/v1/me/payment-evidences` — cư dân gửi minh chứng.
- `GET /api/v1/me/payment-evidences` — cư dân xem các minh chứng đã gửi và trạng thái xử lý.
- `GET /api/v1/accounting/payment-reconciliations` — kế toán lấy minh chứng đang chờ.
- `GET /api/v1/accounting/payment-reconciliations/{evidenceId}` — xem minh chứng và số dư các khoản phải nộp trong căn hộ.
- `POST /api/v1/accounting/payment-reconciliations/{evidenceId}/confirm` — xác nhận tiền thực nhận và phân bổ.
- `POST /api/v1/accounting/payment-reconciliations/{evidenceId}/reject` — từ chối kèm lý do.
- `GET /api/v1/receipts/{receiptNumber}` — xem biên nhận HTML có thể in.

Nguồn giao dịch được hỗ trợ: `CHUYEN_KHOAN`, `TIEN_MAT`, `VI_DIEN_TU`. Mã giao dịch ngoài bắt buộc với chuyển khoản và ví điện tử; thu tiền mặt có thể để trống.

Form S10/S11 gọi `GET /api/v1/me/payables` để nạp căn hộ và khoản nợ tham khảo, sau đó gửi giao dịch qua `POST /api/v1/me/payment-evidences`. Lựa chọn khoản nợ trong form chỉ giúp điền số tiền/nội dung; việc phân bổ chính thức do kế toán thực hiện ở API xác nhận. Backend chưa có endpoint tải ảnh lên, vì vậy giao diện hiện gửi nội dung giao dịch và mã tham chiếu, không giả lập lưu ảnh cục bộ.

Ví dụ xác nhận một giao dịch trả hai khoản:

```json
{
  "receivedAmount": 150000,
  "receivedAt": "2026-12-20T09:30:00",
  "allocations": [
    { "payableId": "201", "amount": 100000 },
    { "payableId": "202", "amount": 50000 }
  ]
}
```

Tổng phân bổ phải bằng tiền thực nhận. Mỗi khoản chỉ được phân bổ tối đa đến số dư còn nợ; khoản đã trả một phần tiếp tục có số dư. Nếu tiền nhận vượt tổng nợ được chọn, kế toán chưa thể xác nhận vì schema hiện chưa có sổ tiền dư/trả trước. Mã giao dịch ngoài duy nhất theo nguồn ngăn ghi nhận cùng giao dịch ngân hàng hai lần.

## Mô hình dữ liệu

Migration V5 chuyển minh chứng sang cấp giao dịch bằng cách thêm căn hộ, nguồn/mã giao dịch và lý do từ chối; `id_khoan_nop` trở thành nullable. Điều này cho phép một minh chứng đại diện một giao dịch chung, còn `PHAN_BO_THANH_TOAN` ghi số tiền giao dịch trả từng khoản. Minh chứng lịch sử được backfill căn hộ từ `KHOAN_PHAI_NOP` → `AP_DUNG_PHI`.

Số dư công nợ được tính từ `KHOAN_PHAI_NOP.so_tien - SUM(PHAN_BO_THANH_TOAN.so_tien_phan_bo)`, không lưu trạng thái thanh toán độc lập có thể bị lệch. Khi xác nhận, `BIEN_NHAN` được tạo cùng transaction; cột `duong_dan_tep` trỏ tới endpoint biên nhận HTML. Endpoint cho phép kế toán xem mọi biên nhận và cư dân chỉ xem biên nhận căn hộ mà tài khoản đang có quyền.

API công nợ của cư dân và danh sách nghĩa vụ kế toán trả `paidAmount`, `remainingAmount`, `paymentStatus` (`CHUA_THANH_TOAN`, `THANH_TOAN_MOT_PHAN`, `DA_THANH_TOAN`) từ tổng phân bổ hiện có.
