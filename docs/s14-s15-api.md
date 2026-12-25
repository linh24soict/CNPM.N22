# S14 – S15 API

Tất cả cần `Authorization: Bearer <token>`.

## S14 Gửi xe (`/api/v1/parking`)
Xem: ADMIN, MANAGER, ACCOUNTANT. Ghi: ADMIN, MANAGER.

| Method | Path | Dữ liệu |
|---|---|---|
| GET | `/vehicle-types` | |
| GET | `/registrations` | `status` (ACTIVE/ENDED/ALL), `vehicleTypeId`, `keyword` |
| GET | `/fee-summary` | phí tạm tính theo căn hộ và loại xe |
| POST | `/registrations` | `apartmentId, vehicleTypeId, plate, description, startDate` |
| POST | `/registrations/{id}/end` | `endDate` |

Lập phí theo kỳ: ADMIN và ACCOUNTANT gọi POST /periods/{periodId}/fees, có thể truyền buildingId để giới hạn theo tòa. API dùng số xe có hiệu lực tại ngày đầu kỳ và biểu phí tháng đã áp dụng cho căn. API ghi KHOAN_PHAI_NOP, giữ các khoản đã lập và trả createdCount, skippedCount. Kỳ đã chốt hoặc căn chưa được áp dụng biểu phí sẽ bị từ chối.

## S15 Thu hộ (`/api/v1/utilities/periods/{periodId}`)
ADMIN, ACCOUNTANT (MANAGER chỉ được xem).

| Method | Path | Dữ liệu |
|---|---|---|
| GET | `/records` | `service`, `keyword` |
| POST | `/records` | `apartmentId, service, provider, customerCode, oldIndex, newIndex, amount` |
| POST | `/imports` | multipart `file` (CSV UTF-8, 7 cột; một dòng lỗi thì hủy cả tệp) |
| POST | `/confirm` | chốt bản nhập tạm thành khoản phải nộp |

Cột CSV: `ma_can_ho,loai_dich_vu,nha_cung_cap,ma_khach_hang_ncc,chi_so_cu,chi_so_moi,so_tien_thu_ho`
