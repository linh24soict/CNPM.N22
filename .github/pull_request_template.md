## 0. Loại công việc (Tích chọn 1 mục [x] khớp với tiêu đề PR)
- [ ] **`feat`:** Tính năng mới (UI / API / DB)
- [ ] **`fix`:** Sửa lỗi (Bug UI, sai logic tính phí...)
- [ ] **`test`:** Viết file kiểm thử tự động (`tests/unit` hoặc `tests/it`)
- [ ] **`docs`:** Tài liệu, `README.md`, báo cáo kiểm thử (`tests/report/`)
- [ ] **`chore`:** Cấu hình hệ thống, CI/CD, Migration/Seed dữ liệu

## 1. Hạng mục / Task liên quan (Tích chọn [x])
- [ ] **S00:** Đăng nhập & Phân quyền (RBAC)
- [ ] **S01 – S03 (EP01):** Quản lý tòa nhà, căn hộ, cư dân & lịch sử cư trú
- [ ] **S04 – S07 (EP02):** Cấu hình khoản thu, tính phí & lập kỳ thu
- [ ] **S08 – S12 (EP03):** Thông báo, thanh toán, đối soát & biên nhận
- [ ] **S13 (EP04):** Báo cáo thu phí & công nợ
- [ ] **S14 – S15 (EP05):** Quản lý phương tiện & chỉ số điện nước
- [ ] **CORE / SETUP:** Cấu hình chung toàn dự án

## 2. Thành viên tham gia (Relay)
- [ ] Linh (PM / UI-UX)
- [ ] Dat (Backend Core / Auth)
- [ ] Han (Backend Tài chính / DB)
- [ ] Soeun (Fullstack / Nghiệp vụ)
- [ ] Piti (QA / Tester / Backup)

## 3. Checklist trước khi Merge (Bắt buộc)
- [ ] Tiêu đề PR đã ghi đúng định dạng `<tv1/tv2>/<loại>/<mã-task>-<mô-tả>` (Ví dụ: `tv1/feat/s01-apartments`)
- [ ] Đã viết/cập nhật file Test tự động tương ứng
- [ ] Đã cập nhật `README.md` hoặc tài liệu liên quan (nếu có thay đổi API/DB)
- [ ] Toàn bộ CI checks đã báo xanh
- [ ] **LƯU Ý NGƯỜI DUYỆT (CODEOWNER):** Bắt buộc chọn **`Create a merge commit`** (KHÔNG dùng Squash).
