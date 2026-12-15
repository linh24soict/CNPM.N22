# TV5 – Rà soát chuẩn hóa SQL gốc (BLUEMOON)

**Người phụ trách:** Ung Piti – TV5  
**Phạm vi:** rà soát cấu trúc quan hệ trong `database/schema.sql`; không tự ý thay đổi quy tắc nghiệp vụ.

## Kết quả rà soát

Schema có các nhóm quan hệ: căn hộ/cư trú, tài khoản/phân quyền, khoản thu/phí, thanh toán, thông báo và gửi xe. Các thực thể chính được tách thành bảng riêng; các quan hệ nhiều-nhiều được biểu diễn bằng bảng liên kết như `TAI_KHOAN_VAI_TRO` và `PHAN_BO_THANH_TOAN`.

### 1NF
- Các cột dữ liệu quan hệ thông thường được khai báo theo từng thuộc tính.
- Cần lưu ý các cột JSON: `NHAT_KY_HE_THONG.du_lieu_truoc`, `du_lieu_sau`; `BIEN_DONG_CU_TRU.noi_dung_thay_doi`; `KHOAN_PHAI_NOP.can_cu_tinh_chot`.
- JSON được giữ lại nếu mục đích là lưu snapshot/audit linh hoạt. Nếu cần lọc, join hoặc thống kê từng thuộc tính bên trong thường xuyên, nên tách thành bảng con có cấu trúc.

### 2NF
- Các bảng có khóa chính đơn không phát sinh phụ thuộc bộ phận trên khóa ghép.
- Với `TAI_KHOAN_VAI_TRO`, khóa ghép là `(id_tai_khoan, id_vai_tro)` và hiện không có thuộc tính không khóa.
- Với `PHAN_BO_THANH_TOAN`, khóa ghép là `(id_thanh_toan, id_khoan_nop)`; `so_tien_phan_bo` phải phụ thuộc vào toàn bộ cặp khóa.
- `QUYEN_CAN_HO` cũng dùng khóa ghép `(id_tai_khoan, id_can_ho)`; `cap_luc`, `thu_hoi_luc` mô tả chính quan hệ cấp quyền.

### 3NF
- Các nhóm dữ liệu danh mục và thực thể đã được tách, ví dụ `CA_NHAN`, `VAI_TRO`, `LOAI_KHOAN_THU`, `LOAI_XE`.
- Không thể kết luận toàn bộ schema đạt 3NF chỉ từ DDL: cần xác nhận các phụ thuộc hàm và quy tắc nghiệp vụ (đặc biệt các trường snapshot, dữ liệu giao dịch và thuộc tính lặp có chủ đích).
- `CA_NHAN`: với giả định `id_ca_nhan` là định danh và các thuộc tính cá nhân phụ thuộc trực tiếp vào nó, bảng đạt 3NF.
- `CAU_HINH_PHI`: `id_cau_hinh` xác định phiên bản, đơn giá, cách tính, chu kỳ và quy tắc làm tròn; `UNIQUE(id_loai_thu, phien_ban)` đảm bảo phiên bản không trùng trong một loại khoản thu.

## Những điểm cần xác nhận với nhóm

1. `KHOAN_PHAI_NOP.so_tien`, `so_luong_chot`, `don_gia_chot`, `nhom_thu_chot` là snapshot tại thời điểm lập khoản phải nộp; không xóa chỉ để giảm dư thừa nếu cần bảo toàn lịch sử.
2. `KHOAN_PHAI_NOP.can_cu_tinh_chot` là JSON snapshot; xác nhận các trường bên trong có cần truy vấn độc lập không.
3. `THANH_TOAN` và `PHAN_BO_THANH_TOAN` lưu vết giao dịch; các giá trị lịch sử có thể được cố ý lưu lại.
4. Kiểm tra ràng buộc nghiệp vụ xuyên nhiều dòng (không chồng lấn khoảng ngày, tổng phân bổ không vượt số tiền) bằng procedure/trigger và test tích hợp; CHECK đơn lẻ không đảm bảo các điều kiện này.

## Kết luận

DDL hiện thể hiện thiết kế quan hệ có phân tách thực thể và bảng liên kết hợp lý. Báo cáo này là **rà soát cấu trúc và điều kiện chuẩn hóa**, không phải chứng nhận tuyệt đối toàn bộ mô hình đạt 3NF. Chốt kết luận sau khi nhóm xác nhận phụ thuộc hàm và chạy kiểm thử trên MySQL 8.0.16+.
