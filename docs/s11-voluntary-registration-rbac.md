# S11: Đăng ký khoản thu tự nguyện và phân quyền

## Đọc danh mục và cấu hình

Các endpoint hiện có giữ nguyên đường dẫn:

- `GET /api/v1/fee-categories`
- `GET /api/v1/fee-categories/{id}/configurations`

`ADMIN`, `ACCOUNTANT` và `MANAGER` tiếp tục xem danh sách quản trị đầy đủ. `RESIDENT` dùng cùng hai endpoint nhưng chỉ nhận loại khoản thu nhóm `TU_NGUYEN` có cấu hình hiệu lực hiện tại và các cấu hình tự nguyện còn hiệu lực. Cư dân không thể đọc cấu hình của loại khoản thu bắt buộc qua endpoint cấu hình này.

## Đăng ký tự nguyện

`POST /api/v1/fee-categories/{id}/registrations` chấp nhận `RESIDENT`, `ACCOUNTANT` và `ADMIN`.

- Cư dân chỉ đăng ký cho căn hộ mà tài khoản đang có quyền hoạt động.
- Kế toán/Admin có thể ghi nhận hộ cho căn hộ tồn tại. Tài khoản thực hiện được lưu trong `NHAT_KY_HE_THONG` với hành động `GHI_NHAN_TU_NGUYEN_HO`.
- Đăng ký do cư dân thực hiện cũng được ghi audit với hành động `DANG_KY_TU_NGUYEN`.

Ví dụ body:

```json
{
  "configurationId": 12,
  "periodId": 34,
  "apartmentId": 56,
  "amount": 25000
}
```

Với cấu hình số tiền tùy ý, `amount` là bắt buộc. Với cấu hình số tiền cố định, bỏ `amount`; backend lấy đơn giá cấu hình.
