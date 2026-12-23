# Phí cố định bắt buộc (S04–S07)

Loại khoản thu định kỳ có thể dùng cách tính `CO_DINH`, ví dụ phí Wi-Fi. Kế toán cấu hình đơn giá và thời gian hiệu lực; khi lập kỳ thu, backend tạo một khoản phải nộp cho mỗi căn hộ được áp dụng cấu hình.

## Cấu hình

Tạo loại khoản thu thuộc nhóm bắt buộc, sau đó tạo cấu hình qua `POST /api/v1/fee-categories/{categoryId}/configurations`:

```json
{
  "unitPrice": 300000,
  "calculationMethod": "CO_DINH",
  "tierMode": null,
  "cycle": "THANG",
  "roundingRule": "LAM_TRON_DONG",
  "validFrom": "2026-12-01",
  "validTo": null,
  "tiers": []
}
```

`unitPrice` phải lớn hơn 0. Cách tính này không nhận bậc giá. Cấu hình được áp dụng cho các căn hộ hiện có theo thời gian hiệu lực.

## Tính và lập khoản phải nộp

Gọi `POST /api/v1/fee-periods/{periodId}/area-fees/preview` để xem trước hoặc `POST /api/v1/fee-periods/{periodId}/area-fees` để lập khoản phải nộp. Cả hai API hỗ trợ lọc tùy chọn bằng `buildingId`.

Với đơn giá `300000`, dòng phí có `quantity: 1`, `unitPrice: 300000`, `amount: 300000`; diện tích căn hộ không làm thay đổi số tiền. API lập kỳ ghi số lượng, đơn giá và thành tiền chốt vào `KHOAN_PHAI_NOP`.

Các API cấu hình và lập kỳ thu yêu cầu vai trò `ADMIN` hoặc `ACCOUNTANT`; xem trước cũng cho phép `MANAGER`.
