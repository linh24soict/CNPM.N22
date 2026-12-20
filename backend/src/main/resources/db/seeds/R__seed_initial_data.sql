-- Repeatable seed: initial sample data for Bluemoon.
-- Safe to execute repeatedly.
-- MySQL 8.0.16+

SET NAMES utf8mb4;

-- =============================================
-- 1. ROLES
-- =============================================

INSERT INTO VAI_TRO (ma_vai_tro, ten_vai_tro)
SELECT 'ADMIN', 'Quản trị viên'
WHERE NOT EXISTS (
    SELECT 1 FROM VAI_TRO WHERE ma_vai_tro = 'ADMIN'
);

INSERT INTO VAI_TRO (ma_vai_tro, ten_vai_tro)
SELECT 'QUAN_LY', 'Quản lý tòa nhà'
WHERE NOT EXISTS (
    SELECT 1 FROM VAI_TRO WHERE ma_vai_tro = 'QUAN_LY'
);

INSERT INTO VAI_TRO (ma_vai_tro, ten_vai_tro)
SELECT 'KE_TOAN', 'Kế toán'
WHERE NOT EXISTS (
    SELECT 1 FROM VAI_TRO WHERE ma_vai_tro = 'KE_TOAN'
);

INSERT INTO VAI_TRO (ma_vai_tro, ten_vai_tro)
SELECT 'CU_DAN', 'Cư dân'
WHERE NOT EXISTS (
    SELECT 1 FROM VAI_TRO WHERE ma_vai_tro = 'CU_DAN'
);

-- =============================================
-- 2. BUILDING AND APARTMENTS
-- =============================================

INSERT INTO TOA_NHA (ma_toa, ten_toa, dia_chi)
SELECT 'A', 'Tòa nhà A', 'Hà Nội'
WHERE NOT EXISTS (
    SELECT 1 FROM TOA_NHA WHERE ma_toa = 'A'
);

INSERT INTO CAN_HO (id_toa, ma_can_ho, dien_tich, trang_thai, so_tang)
SELECT t.id_toa, x.ma_can_ho, x.dien_tich, 'DANG_SU_DUNG', x.so_tang
FROM TOA_NHA t
JOIN (
    SELECT 'A101' AS ma_can_ho, 75.00 AS dien_tich, 1 AS so_tang
    UNION ALL
    SELECT 'A102', 65.00, 1
    UNION ALL
    SELECT 'A201', 90.00, 2
) x ON t.ma_toa = 'A'
WHERE NOT EXISTS (
    SELECT 1 FROM CAN_HO c
    WHERE c.id_toa = t.id_toa
      AND c.ma_can_ho = x.ma_can_ho
);

-- =============================================
-- 3. PEOPLE
-- =============================================

INSERT INTO CA_NHAN (ho_ten, ngay_sinh, dien_thoai, email)
SELECT 'Nguyễn Văn An', '1990-05-12', '0900000001', 'an@example.com'
WHERE NOT EXISTS (
    SELECT 1 FROM CA_NHAN WHERE email = 'an@example.com'
);

INSERT INTO CA_NHAN (ho_ten, ngay_sinh, dien_thoai, email)
SELECT 'Trần Thị Bình', '1992-08-20', '0900000002', 'binh@example.com'
WHERE NOT EXISTS (
    SELECT 1 FROM CA_NHAN WHERE email = 'binh@example.com'
);

INSERT INTO CA_NHAN (ho_ten, ngay_sinh, dien_thoai, email)
SELECT 'Nguyễn Minh Anh', '2015-03-10', '0900000003', 'minhanh@example.com'
WHERE NOT EXISTS (
    SELECT 1 FROM CA_NHAN WHERE email = 'minhanh@example.com'
);

-- =============================================
-- 4. HOUSEHOLD
-- =============================================

-- Lấy id vào biến trước. Trigger khóa CAN_HO, CA_NHAN, CAU_HINH_PHI, PHUONG_TIEN
-- nên câu INSERT không được đọc các bảng này (nếu không sẽ lỗi 1442).
SET @id_a101 = (
    SELECT c.id_can_ho FROM CAN_HO c
    JOIN TOA_NHA t ON t.id_toa = c.id_toa
    WHERE t.ma_toa = 'A' AND c.ma_can_ho = 'A101'
);
SET @id_a102 = (
    SELECT c.id_can_ho FROM CAN_HO c
    JOIN TOA_NHA t ON t.id_toa = c.id_toa
    WHERE t.ma_toa = 'A' AND c.ma_can_ho = 'A102'
);
SET @id_a201 = (
    SELECT c.id_can_ho FROM CAN_HO c
    JOIN TOA_NHA t ON t.id_toa = c.id_toa
    WHERE t.ma_toa = 'A' AND c.ma_can_ho = 'A201'
);
SET @id_an      = (SELECT id_ca_nhan FROM CA_NHAN WHERE email = 'an@example.com');
SET @id_binh    = (SELECT id_ca_nhan FROM CA_NHAN WHERE email = 'binh@example.com');
SET @id_minhanh = (SELECT id_ca_nhan FROM CA_NHAN WHERE email = 'minhanh@example.com');

INSERT INTO HO_GIA_DINH (id_can_ho, ma_ho, tu_ngay)
SELECT @id_a101, 'HO-A101', '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM HO_GIA_DINH WHERE ma_ho = 'HO-A101'
);

SET @id_ho = (SELECT id_ho FROM HO_GIA_DINH WHERE ma_ho = 'HO-A101');

INSERT INTO THANH_VIEN_HO (
    id_ho, id_ca_nhan, quan_he_voi_chu_ho,
    la_chu_ho, tu_ngay
)
SELECT @id_ho, @id_an, 'CHU_HO', TRUE, '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM THANH_VIEN_HO
    WHERE id_ho = @id_ho
      AND id_ca_nhan = @id_an
      AND tu_ngay = '2026-01-01'
);

INSERT INTO THANH_VIEN_HO (
    id_ho, id_ca_nhan, quan_he_voi_chu_ho,
    la_chu_ho, tu_ngay
)
SELECT @id_ho, @id_binh, 'VO', FALSE, '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM THANH_VIEN_HO
    WHERE id_ho = @id_ho
      AND id_ca_nhan = @id_binh
      AND tu_ngay = '2026-01-01'
);

INSERT INTO THANH_VIEN_HO (
    id_ho, id_ca_nhan, quan_he_voi_chu_ho,
    la_chu_ho, tu_ngay
)
SELECT @id_ho, @id_minhanh, 'CON', FALSE, '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM THANH_VIEN_HO
    WHERE id_ho = @id_ho
      AND id_ca_nhan = @id_minhanh
      AND tu_ngay = '2026-01-01'
);

-- =============================================
-- 5. APARTMENT OWNERSHIP
-- =============================================

INSERT INTO SO_HUU_CAN_HO (id_can_ho, id_ca_nhan, tu_ngay)
SELECT @id_a101, @id_an, '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM SO_HUU_CAN_HO
    WHERE id_can_ho = @id_a101
      AND id_ca_nhan = @id_an
      AND tu_ngay = '2026-01-01'
);

-- =============================================
-- 6. FEE TYPES
-- =============================================

INSERT INTO LOAI_KHOAN_THU (ma_loai, ten_loai, nhom_khoan_thu, mo_ta)
SELECT 'PHI_QUAN_LY', 'Phí quản lý', 'DINH_KY',
       'Phí quản lý căn hộ hàng tháng'
WHERE NOT EXISTS (
    SELECT 1 FROM LOAI_KHOAN_THU WHERE ma_loai = 'PHI_QUAN_LY'
);

INSERT INTO LOAI_KHOAN_THU (ma_loai, ten_loai, nhom_khoan_thu, mo_ta)
SELECT 'GUI_XE_MAY', 'Phí gửi xe máy', 'GUI_XE',
       'Phí gửi xe máy hàng tháng'
WHERE NOT EXISTS (
    SELECT 1 FROM LOAI_KHOAN_THU WHERE ma_loai = 'GUI_XE_MAY'
);

-- =============================================
-- 7. FEE CONFIGURATIONS
-- =============================================

INSERT INTO CAU_HINH_PHI (
    id_loai_thu, phien_ban, don_gia,
    cach_tinh, chu_ky, quy_tac_lam_tron, tu_ngay
)
SELECT l.id_loai_thu, 1, 15000,
       'DIEN_TICH', 'THANG', 'LAM_TRON_2_SO', '2026-01-01'
FROM LOAI_KHOAN_THU l
WHERE l.ma_loai = 'PHI_QUAN_LY'
  AND NOT EXISTS (
      SELECT 1 FROM CAU_HINH_PHI c
      WHERE c.id_loai_thu = l.id_loai_thu
        AND c.phien_ban = 1
  );

INSERT INTO CAU_HINH_PHI (
    id_loai_thu, phien_ban, don_gia,
    cach_tinh, chu_ky, quy_tac_lam_tron, tu_ngay
)
SELECT l.id_loai_thu, 1, 100000,
       'SO_LUONG', 'THANG', 'LAM_TRON_DONG', '2026-01-01'
FROM LOAI_KHOAN_THU l
WHERE l.ma_loai = 'GUI_XE_MAY'
  AND NOT EXISTS (
      SELECT 1 FROM CAU_HINH_PHI c
      WHERE c.id_loai_thu = l.id_loai_thu
        AND c.phien_ban = 1
  );

-- =============================================
-- 8. PARKING VEHICLE TYPE
-- =============================================

INSERT INTO LOAI_XE (ma_loai_xe, ten_loai_xe, id_loai_thu)
SELECT 'XE_MAY', 'Xe máy', l.id_loai_thu
FROM LOAI_KHOAN_THU l
WHERE l.ma_loai = 'GUI_XE_MAY'
  AND NOT EXISTS (
      SELECT 1 FROM LOAI_XE WHERE ma_loai_xe = 'XE_MAY'
  );

-- =============================================
-- 9. APPLY FEES TO APARTMENTS
-- =============================================

SET @id_ch_quan_ly = (
    SELECT cf.id_cau_hinh FROM CAU_HINH_PHI cf
    JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = cf.id_loai_thu
    WHERE l.ma_loai = 'PHI_QUAN_LY' AND cf.phien_ban = 1
);
SET @id_ch_xe_may = (
    SELECT cf.id_cau_hinh FROM CAU_HINH_PHI cf
    JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = cf.id_loai_thu
    WHERE l.ma_loai = 'GUI_XE_MAY' AND cf.phien_ban = 1
);

-- Phí quản lý áp dụng cho cả 3 căn; phí gửi xe máy cho căn có đăng ký xe (A101).
INSERT INTO AP_DUNG_PHI (id_cau_hinh, id_can_ho, tu_ngay)
SELECT @id_ch_quan_ly, @id_a101, '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM AP_DUNG_PHI
    WHERE id_cau_hinh = @id_ch_quan_ly
      AND id_can_ho = @id_a101
      AND tu_ngay = '2026-01-01'
);

INSERT INTO AP_DUNG_PHI (id_cau_hinh, id_can_ho, tu_ngay)
SELECT @id_ch_quan_ly, @id_a102, '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM AP_DUNG_PHI
    WHERE id_cau_hinh = @id_ch_quan_ly
      AND id_can_ho = @id_a102
      AND tu_ngay = '2026-01-01'
);

INSERT INTO AP_DUNG_PHI (id_cau_hinh, id_can_ho, tu_ngay)
SELECT @id_ch_quan_ly, @id_a201, '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM AP_DUNG_PHI
    WHERE id_cau_hinh = @id_ch_quan_ly
      AND id_can_ho = @id_a201
      AND tu_ngay = '2026-01-01'
);

INSERT INTO AP_DUNG_PHI (id_cau_hinh, id_can_ho, tu_ngay)
SELECT @id_ch_xe_may, @id_a101, '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM AP_DUNG_PHI
    WHERE id_cau_hinh = @id_ch_xe_may
      AND id_can_ho = @id_a101
      AND tu_ngay = '2026-01-01'
);

-- =============================================
-- 10. SAMPLE VEHICLE AND PARKING REGISTRATION
-- =============================================

INSERT INTO PHUONG_TIEN (id_loai_xe, bien_so, mo_ta)
SELECT lx.id_loai_xe, '29A12345', 'Xe máy của hộ A101'
FROM LOAI_XE lx
WHERE lx.ma_loai_xe = 'XE_MAY'
  AND NOT EXISTS (
      SELECT 1 FROM PHUONG_TIEN
      WHERE bien_so = '29A12345'
  );

SET @id_xe = (SELECT id_phuong_tien FROM PHUONG_TIEN WHERE bien_so = '29A12345');

INSERT INTO DANG_KY_GUI_XE (id_can_ho, id_phuong_tien, tu_ngay)
SELECT @id_a101, @id_xe, '2026-01-01'
WHERE NOT EXISTS (
    SELECT 1 FROM DANG_KY_GUI_XE
    WHERE id_phuong_tien = @id_xe
      AND tu_ngay = '2026-01-01'
);

-- =====================================================
-- 11. SAMPLE ACCOUNTS BY ROLE
-- Demo password for all accounts: Demo@123
-- Password hashing: BCrypt
-- =====================================================

INSERT INTO TAI_KHOAN (
    id_ca_nhan, ten_dang_nhap, mat_khau_bam, trang_thai, tao_luc
)
SELECT NULL, accounts.username, accounts.password_hash,
       'HOAT_DONG', CURRENT_TIMESTAMP
FROM (
    SELECT 'admin.demo' AS username,
           '$2y$12$6LXpar1zuYrdFVZ4sdbYN.FdcdSoiDltEbXgSFd/8j0Pw3HO3jewO' AS password_hash
    UNION ALL
    SELECT 'manager.demo',
           '$2y$12$6LXpar1zuYrdFVZ4sdbYN.FdcdSoiDltEbXgSFd/8j0Pw3HO3jewO'
    UNION ALL
    SELECT 'accountant.demo',
           '$2y$12$6LXpar1zuYrdFVZ4sdbYN.FdcdSoiDltEbXgSFd/8j0Pw3HO3jewO'
    UNION ALL
    SELECT 'resident.demo',
           '$2y$12$6LXpar1zuYrdFVZ4sdbYN.FdcdSoiDltEbXgSFd/8j0Pw3HO3jewO'
) AS accounts
WHERE NOT EXISTS (
    SELECT 1
    FROM TAI_KHOAN tk
    WHERE tk.ten_dang_nhap = accounts.username
);

INSERT INTO TAI_KHOAN_VAI_TRO (id_tai_khoan, id_vai_tro)
SELECT tk.id_tai_khoan, vt.id_vai_tro
FROM (
    SELECT 'admin.demo' AS username, 'ADMIN' AS role_code
    UNION ALL SELECT 'manager.demo', 'QUAN_LY'
    UNION ALL SELECT 'accountant.demo', 'KE_TOAN'
    UNION ALL SELECT 'resident.demo', 'CU_DAN'
) AS accounts
JOIN TAI_KHOAN tk
    ON tk.ten_dang_nhap = accounts.username
JOIN VAI_TRO vt
    ON vt.ma_vai_tro = accounts.role_code
WHERE NOT EXISTS (
    SELECT 1
    FROM TAI_KHOAN_VAI_TRO tkvt
    WHERE tkvt.id_tai_khoan = tk.id_tai_khoan
      AND tkvt.id_vai_tro = vt.id_vai_tro
);

-- =============================================
-- 12. SAMPLE FEE PERIOD AND RESIDENT APARTMENT ACCESS
-- =============================================

-- Keep one open sample period for the current month so preview/generation APIs
-- can be exercised immediately after loading the seed.
SET @ky_bat_dau = DATE_SUB(CURRENT_DATE, INTERVAL (DAYOFMONTH(CURRENT_DATE) - 1) DAY);
SET @ky_ket_thuc = DATE_ADD(@ky_bat_dau, INTERVAL 1 MONTH);
SET @ma_ky_mau = DATE_FORMAT(@ky_bat_dau, 'DEMO-%Y-%m');

INSERT INTO KY_THU (ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai, chot_luc)
SELECT @ma_ky_mau, CONCAT('Kỳ thu tháng ', DATE_FORMAT(@ky_bat_dau, '%m/%Y')),
       @ky_bat_dau, @ky_ket_thuc, DATE_ADD(@ky_bat_dau, INTERVAL 14 DAY), 'DANG_LAP', NULL
WHERE NOT EXISTS (SELECT 1 FROM KY_THU WHERE ma_ky = @ma_ky_mau);

-- The demo resident must have active apartment scope to read A101's payables.
INSERT INTO QUYEN_CAN_HO (id_tai_khoan, id_can_ho, cap_luc, thu_hoi_luc)
SELECT tk.id_tai_khoan, @id_a101, CURRENT_TIMESTAMP, NULL
FROM TAI_KHOAN tk
WHERE tk.ten_dang_nhap = 'resident.demo'
  AND NOT EXISTS (
      SELECT 1 FROM QUYEN_CAN_HO q
      WHERE q.id_tai_khoan = tk.id_tai_khoan
        AND q.id_can_ho = @id_a101
  );
