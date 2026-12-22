# S13 — Báo cáo thu phí và công nợ

API báo cáo tổng hợp nghĩa vụ phải thu, số đã thu và số còn nợ từ các khoản phải nộp đã phát sinh.

## Endpoint

`GET /api/v1/accounting/collection-reports`

Cho phép vai trò `ADMIN`, `ACCOUNTANT` và `MANAGER`.

| Query parameter | Bắt buộc | Ý nghĩa |
| --- | --- | --- |
| `periodId` | Không | Lọc một kỳ thu |
| `buildingId` | Không | Lọc một tòa nhà |

Có thể dùng từng bộ lọc riêng hoặc kết hợp cả hai. ID gửi qua JSON được biểu diễn dưới dạng chuỗi.

## Cách tính

- **Phải thu**: tổng `KHOAN_PHAI_NOP.so_tien` trong phạm vi lọc.
- **Đã thu**: tổng `PHAN_BO_THANH_TOAN.so_tien_phan_bo`. Bảng phân bổ chỉ được ghi khi kế toán xác nhận chứng từ, vì vậy giao dịch đang chờ đối soát không được tính là tiền đã thu.
- **Còn nợ**: `max(phải thu - đã thu, 0)`.
- Báo cáo có tổng toàn phạm vi và các dòng chi tiết theo kỳ thu, tòa nhà trong `breakdown`; mỗi dòng kèm số căn hộ có khoản phải nộp.

Ví dụ phản hồi:

```json
{
  "success": true,
  "message": "Collection report loaded",
  "data": {
    "periodId": null,
    "buildingId": null,
    "receivableAmount": 1500000.00,
    "collectedAmount": 1000000.00,
    "outstandingAmount": 500000.00,
    "breakdown": [
      {
        "periodId": "12",
        "periodCode": "2026-12",
        "periodName": "Tháng 12/2026",
        "buildingId": "3",
        "buildingCode": "A",
        "buildingName": "Tòa A",
        "apartmentCount": 10,
        "receivableAmount": 1500000.00,
        "collectedAmount": 1000000.00,
        "outstandingAmount": 500000.00
      }
    ]
  },
  "timestamp": "2026-12-20T00:00:00Z"
}
```

Đây là báo cáo trên các nghĩa vụ đã được tạo trong `KHOAN_PHAI_NOP`; nó không dự phóng khoản phí chưa phát sinh cho kỳ tương lai.

Seed demo tạo nghĩa vụ phí quản lý cho A101, A102 và A201 trong kỳ hiện tại, cùng giao dịch chuyển khoản 500.000 đồng được phân bổ một phần cho A101. Báo cáo mẫu dự kiến có 3.450.000 đồng phải thu, 500.000 đồng đã thu và 2.950.000 đồng còn nợ. Seed dùng mã giao dịch cố định để không nhân bản giao dịch khi chạy lại.
