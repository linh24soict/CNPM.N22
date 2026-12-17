# Báo Cáo Kiểm Thử Giao Diện (UI Unit Test) — Luồng S02 + S03: Quản lý Hộ gia đình & Biến động Cư trú

- **Nhánh thực hiện:** `tv1/feat/s02-s03-residents-residency`
- **Người thực hiện:** TV1 (Linh — PM / UI-UX / Tech Lead)
- **Ngày kiểm thử:** 17/12/2026
- **Công cụ kiểm thử:** Vitest + React Testing Library (`jsdom`)
- **File test:** `frontend/src/tests/S02_S03.test.jsx`
- **Trạng thái tổng hợp:** **10/10 PASS (100%)** — Sẵn sàng bàn giao TV2 (Backend API) & TV4 (Tích hợp API)

---

## 1. Phạm vi kiểm thử

1. **Giao diện Ban Quản Lý & Kế toán (`frontend/src/pages/ResidentsResidencyPage.jsx`):**
   - **Tab 1 — Hồ sơ Hộ & Cư dân:** Danh sách hộ gia đình, tìm kiếm theo mã hộ/căn hộ/thành viên, xem chi tiết hộ & danh sách nhân khẩu, Modal thêm hồ sơ hộ mới, Modal sửa thông tin hành chính cá nhân (không sinh bản ghi biến động).
   - **Tab 2 — Cập nhật biến động:** Chọn hộ/căn hộ, ghi nhận 3 loại biến động (`Chuyển đến`, `Chuyển đi` từng thành viên hoặc cả hộ, `Cập nhật trạng thái cư trú` gồm `Thường trú` / `Tạm trú` / `Tạm vắng`, kèm thời hạn và tùy chọn đặt làm Chủ hộ mới).
   - **Tab 3 — Lịch sử cư trú:** Lọc theo từ khóa, loại biến động, khoảng thời gian `RangePicker` và tự động cập nhật tổng bản ghi.
   - **Phân quyền RBAC:** `ADMIN` và `MANAGER` có quyền Thêm/Sửa/Ghi nhận biến động (`Y*`); `ACCOUNTANT` chỉ được xem (`R`), ẩn toàn bộ nút thao tác.
2. **Giao diện Cư dân (`frontend/src/pages/ResidentApartmentPage.jsx` — key `uc17-profile`):**
   - Hiển thị 3 khu vực dữ liệu chuẩn ERD (`CA_NHAN`, `HO_GIA_DINH` & `THANH_VIEN_HO`, `CAN_HO` & `TOA_NHA`) ở chế độ chỉ xem (`Own`).
3. **Điều hướng Layout (`frontend/src/layouts/MainLayout.jsx`):**
   - Gắn menu `uc02-03-residents` (`Hồ sơ hộ & Cư trú`) cho nhóm Quản lý và `uc17-profile` cho Cư dân.

---

## 2. Kết quả chi tiết từng Test Case

| Mã TC | Mô tả kịch bản kiểm thử | Vai trò | Kết quả |
| :--- | :--- | :---: | :---: |
| **TC01** | Hiển thị đúng tiêu đề trang BQL (`Cư dân & Cư trú`) và đủ 3 Tab chức năng | `MANAGER` | **PASS** |
| **TC02** | Tab 1 hiển thị danh sách hộ gia đình, thông tin chi tiết hộ và bảng thành viên | `ADMIN` | **PASS** |
| **TC03** | Tìm kiếm hộ gia đình theo mã căn hộ / mã hộ / tên thành viên ở Tab 1 | `MANAGER` | **PASS** |
| **TC04** | Phân quyền RBAC: Vai trò Kế toán chỉ xem, ẩn nút `Thêm hồ sơ hộ mới` và nút `Sửa` | `ACCOUNTANT` | **PASS** |
| **TC05** | Mở Modal `Thêm hồ sơ hộ gia đình mới` với đầy đủ thông tin hộ và chủ hộ | `MANAGER` | **PASS** |
| **TC06** | Mở Modal `Sửa thông tin cá nhân` (chỉnh sửa hành chính, không ghi biến động cư trú) | `MANAGER` | **PASS** |
| **TC07** | Chuyển sang Tab 2 hiển thị bảng chọn hộ và Form ghi nhận biến động mới | `MANAGER` | **PASS** |
| **TC08** | Vai trò Kế toán bị chặn thao tác ghi nhận biến động ở Tab 2 | `ACCOUNTANT` | **PASS** |
| **TC09** | Tab 3 hiển thị bộ lọc, đếm tổng bản ghi và lọc chính xác theo từ khóa | `ADMIN` | **PASS** |
| **TC10** | Giao diện Cư dân hiển thị đầy đủ Hồ sơ cá nhân, Nhân khẩu trong hộ và Hồ sơ Căn hộ | `RESIDENT` | **PASS** |

---

## 3. Đặc tả hợp đồng API bàn giao cho TV2 (Backend) & TV4 (Frontend Integration)

- **Chuẩn bọc Response:** `{ "success": boolean, "message": string, "data": any, "timestamp": string }`
- **Kiểu dữ liệu ID:** Truyền dạng chuỗi (`string` ánh xạ `BIGINT` trong MySQL).
- **Danh sách Endpoint cần TV2 triển khai khớp ERD:**
  1. `GET /api/v1/households?keyword=` — Lấy danh sách hộ gia đình kèm danh sách thành viên (`HO_GIA_DINH`, `THANH_VIEN_HO`, `CA_NHAN`).
  2. `POST /api/v1/households` — Lập hồ sơ hộ gia đình mới gắn với căn hộ và chủ hộ ban đầu.
  3. `PUT /api/v1/persons/{id}` — Cập nhật thông tin hành chính cá nhân (`hoTen`, `cccd`, `ngaySinh`, `soDienThoai`, `email`, `quanHeVoiChuHo`) không ghi vào bảng lịch sử biến động.
  4. `POST /api/v1/residency-changes` — Ghi nhận biến động cư trú (`CHUYEN_DEN`, `CHUYEN_DI`, `CAP_NHAT_TRANG_THAI`), cập nhật trạng thái nhân khẩu/chủ hộ và lưu bản ghi vào `BIEN_DONG_CU_TRU`.
  5. `GET /api/v1/residency-changes?keyword=&loaiBienDong=&tuNgay=&denNgay=` — Tra cứu nhật ký biến động cư trú.
  6. `GET /api/v1/residents/me/apartments` — Lấy thông tin cá nhân (`CA_NHAN`), hộ gia đình (`HO_GIA_DINH`, `THANH_VIEN_HO`) và các căn hộ được cấp quyền (`QUYEN_CAN_HO`) của cư dân đang đăng nhập.
