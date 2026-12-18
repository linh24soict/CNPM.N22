# BÁO CÁO KIỂM THỬ TẠM — LUỒNG S04 - S07 (KHOẢN THU, KỲ THU & CỔNG PHÍ CƯ DÂN)

* **Nhánh làm việc:** `tv1/feat/s04-s07-ui`
* **Người thực hiện:** TV1 (Linh — PM / UI-UX / Tech Lead)
* **Ngày thực hiện:** 18/12/2026
* **Công cụ kiểm thử:** Vitest + React Testing Library (`frontend/src/tests/S04_S07.test.jsx`)

---

## 1. Phạm vi kiểm thử giao diện (UI & RBAC)
1. **`frontend/src/pages/FeeBillingPage.jsx`** (Ban Quản Lý / Kế toán — key `uc04-06-fees`):
   * **Tab 1 (Danh mục & Cấu hình khoản thu — US04):** Phân loại 3 nhóm khoản thu chuẩn đặc tả BlueMoon (*Phí dịch vụ chung cư 2.500–16.500đ/m²*, *Phí quản lý chung cư từ 7.000đ/m²*, và *Khoản đóng góp tự nguyện theo đợt*), cấu hình đơn giá (`CAU_HINH_PHI`) và đối tượng căn hộ áp dụng (`AP_DUNG_PHI`).
   * **Tab 2 (Tính phí dịch vụ định kỳ — US05):** Tính tự động theo diện tích căn hộ (`m²`) và quy tắc làm tròn.
   * **Tab 3 (Lập kỳ thu & Khoản phải nộp — US06):** Quản lý kỳ thu (`KY_THU`), phát sinh khoản phải nộp (`KHOAN_PHAI_NOP`) và ghi nhận đóng góp tự nguyện theo đợt.
2. **`frontend/src/pages/ResidentFeesPage.jsx`** (Cư dân — key `uc07-09-my-fees`):
   * Hiển thị 3 thẻ tổng hợp thanh toán (*Tổng phải thanh toán*, *Tổng đã thanh toán*, *Tổng còn phải thanh toán*).
   * Danh sách chi tiết khoản phí, căn cứ tính phí (`Diện tích × Đơn giá`), hạn nộp và mức đóng góp tự nguyện theo từng căn hộ được cấp quyền (`QUYEN_CAN_HO`).
3. **`frontend/src/layouts/MainLayout.jsx`**:
   * Ánh xạ route/key `uc04-06-fees` và `uc07-09-my-fees` đúng phân quyền 4 vai trò.

---

## 2. Kết quả chạy Unit Test (`S04_S07.test.jsx`)

| Mã TC | Mô tả kịch bản kiểm thử | Kết quả |
| :--- | :--- | :---: |
| **TC01** | Render đầy đủ 3 Tab nghiệp vụ trên `FeeBillingPage` | PASS |
| **TC02** | Hiển thị đủ 3 nhóm khoản thu chuẩn đặc tả BlueMoon tại Tab 1 | PASS |
| **TC03** | Phân quyền RBAC: `ADMIN` và `ACCOUNTANT` hiển thị nút `Thêm khoản thu` | PASS |
| **TC04** | Phân quyền RBAC: `MANAGER` ở chế độ chỉ xem (Read-only), ẩn nút thêm mới | PASS |
| **TC05** | Mở Modal thêm loại khoản thu khi nhấn nút `Thêm khoản thu` | PASS |
| **TC06** | Chuyển sang Tab 2 hiển thị bảng tính phí định kỳ theo diện tích `m²` | PASS |
| **TC07** | Chuyển sang Tab 3 hiển thị danh sách kỳ thu, hạn nộp và khoản phải nộp | PASS |
| **TC08** | Giao diện Cư dân (`ResidentFeesPage`) hiển thị đủ 3 thẻ tổng hợp công nợ | PASS |
| **TC09** | Giao diện Cư dân hiển thị bảng chi tiết khoản phí và căn cứ tính | PASS |
| **TC10** | Giao diện Cư dân mở Modal xem chi tiết căn cứ tính / đăng ký đóng góp tự nguyện | PASS |

**Tổng kết:** **10/10 Test Cases PASSED (100%)**.

---

## 3. Đặc tả hợp đồng API bàn giao TV2 (Chuẩn ERD tối cao)
*(Tất cả response bọc chuẩn `{ success, message, data, timestamp }`, toàn bộ ID truyền dạng `string` ánh xạ `BIGINT`)*

1. **Danh mục & Cấu hình khoản thu (`LOAI_KHOAN_THU`, `CAU_HINH_PHI`, `AP_DUNG_PHI`):**
   * `GET /api/v1/fee-types` — Lấy danh sách loại khoản thu kèm lịch sử cấu hình đơn giá và phạm vi căn hộ áp dụng.
   * `POST /api/v1/fee-types` — Tạo loại khoản thu mới (`maLoai`, `tenLoai`, `nhomKhoanThu`, `moTa`).
   * `POST /api/v1/fee-types/{id}/configs` — Thêm phiên bản đơn giá & đối tượng căn hộ áp dụng.
2. **Kỳ thu & Khoản phải nộp (`KY_THU`, `KHOAN_PHAI_NOP`):**
   * `GET /api/v1/billing-periods` — Lấy danh sách kỳ thu / đợt đóng góp và chi tiết `KHOAN_PHAI_NOP`.
   * `POST /api/v1/billing-periods` — Lập kỳ thu mới và phát sinh hàng loạt `KHOAN_PHAI_NOP` theo cấu hình `AP_DUNG_PHI`.
3. **Cổng thông tin phí Cư dân (`QUYEN_CAN_HO`, `KHOAN_PHAI_NOP`):**
   * `GET /api/v1/residents/me/obligations` — Lấy danh sách khoản phải nộp & đóng góp theo các căn hộ được cấp quyền qua `QUYEN_CAN_HO`.
   * `POST /api/v1/residents/me/voluntary-contributions` — Ghi nhận số tiền cư dân đăng ký đóng góp tự nguyện theo đợt.
