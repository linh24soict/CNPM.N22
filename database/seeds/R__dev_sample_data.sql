-- ============================================================
-- Development sample data
-- Bluemoon Condominium Management System
--
-- This is a Flyway repeatable migration.
-- Inserts are protected by NOT EXISTS to avoid duplicates
-- when Flyway executes this script again.
--
-- Required: V1, V2 and V3 migrations must run first.
-- ============================================================


-- ============================================================
-- 1. APARTMENTS
-- ============================================================

INSERT INTO CAN_HO (ma_can_ho, dien_tich, trang_thai, so_tang)
SELECT 'A0101', 75.50, 'DANG_SU_DUNG', 1
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM CAN_HO WHERE ma_can_ho = 'A0101');

INSERT INTO CAN_HO (ma_can_ho, dien_tich, trang_thai, so_tang)
SELECT 'A0502', 95.00, 'DANG_SU_DUNG', 5
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM CAN_HO WHERE ma_can_ho = 'A0502');

INSERT INTO CAN_HO (ma_can_ho, dien_tich, trang_thai, so_tang)
SELECT 'B1203', 120.00, 'DANG_SU_DUNG', 12
FROM DUAL
WHERE NOT EXISTS (SELECT 1 FROM CAN_HO WHERE ma_can_ho = 'B1203');


-- ============================================================
-- 2. INDIVIDUALS
-- ============================================================

INSERT INTO CA_NHAN
    (ho_ten, ngay_sinh, so_dinh_danh, dien_thoai, email)
SELECT
    'Nguyen Van An', '1985-03-12', '001085123456',
    '0901234567', 'an@gmail.com'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM CA_NHAN WHERE so_dinh_danh = '001085123456'
);

INSERT INTO CA_NHAN
    (ho_ten, ngay_sinh, so_dinh_danh, dien_thoai, email)
SELECT
    'Tran Thi Binh', '1988-06-20', '001088654321',
    '0912345678', 'binh@gmail.com'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM CA_NHAN WHERE so_dinh_danh = '001088654321'
);

INSERT INTO CA_NHAN
    (ho_ten, ngay_sinh, so_dinh_danh, dien_thoai, email)
SELECT
    'Le Minh Chau', '2005-01-15', '001205987654',
    '0923456789', 'chau@gmail.com'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM CA_NHAN WHERE so_dinh_danh = '001205987654'
);


-- ============================================================
-- 3. HOUSEHOLDS
-- ============================================================

INSERT INTO HO_GIA_DINH (id_can_ho, ma_ho, tu_ngay)
SELECT c.id_can_ho, 'HO001', '2024-01-01'
FROM CAN_HO c
WHERE c.ma_can_ho = 'A0101'
AND NOT EXISTS (
    SELECT 1 FROM HO_GIA_DINH WHERE ma_ho = 'HO001'
);

INSERT INTO HO_GIA_DINH (id_can_ho, ma_ho, tu_ngay)
SELECT c.id_can_ho, 'HO002', '2024-01-01'
FROM CAN_HO c
WHERE c.ma_can_ho = 'A0502'
AND NOT EXISTS (
    SELECT 1 FROM HO_GIA_DINH WHERE ma_ho = 'HO002'
);


-- ============================================================
-- 4. HOUSEHOLD MEMBERS
-- ============================================================

INSERT INTO THANH_VIEN_HO
    (id_ho, id_ca_nhan, quan_he_voi_chu_ho, la_chu_ho, tu_ngay)
SELECT h.id_ho, p.id_ca_nhan, 'CHU_HO', 1, '2024-01-01'
FROM HO_GIA_DINH h
JOIN CA_NHAN p ON p.so_dinh_danh = '001085123456'
WHERE h.ma_ho = 'HO001'
AND NOT EXISTS (
    SELECT 1 FROM THANH_VIEN_HO
    WHERE id_ho = h.id_ho AND id_ca_nhan = p.id_ca_nhan
      AND tu_ngay = '2024-01-01'
);

INSERT INTO THANH_VIEN_HO
    (id_ho, id_ca_nhan, quan_he_voi_chu_ho, la_chu_ho, tu_ngay)
SELECT h.id_ho, p.id_ca_nhan, 'VO', 0, '2024-01-01'
FROM HO_GIA_DINH h
JOIN CA_NHAN p ON p.so_dinh_danh = '001088654321'
WHERE h.ma_ho = 'HO001'
AND NOT EXISTS (
    SELECT 1 FROM THANH_VIEN_HO
    WHERE id_ho = h.id_ho AND id_ca_nhan = p.id_ca_nhan
      AND tu_ngay = '2024-01-01'
);

INSERT INTO THANH_VIEN_HO
    (id_ho, id_ca_nhan, quan_he_voi_chu_ho, la_chu_ho, tu_ngay)
SELECT h.id_ho, p.id_ca_nhan, 'CHU_HO', 1, '2024-01-01'
FROM HO_GIA_DINH h
JOIN CA_NHAN p ON p.so_dinh_danh = '001205987654'
WHERE h.ma_ho = 'HO002'
AND NOT EXISTS (
    SELECT 1 FROM THANH_VIEN_HO
    WHERE id_ho = h.id_ho AND id_ca_nhan = p.id_ca_nhan
      AND tu_ngay = '2024-01-01'
);


-- ============================================================
-- 5. APARTMENT OWNERSHIP
-- ============================================================

INSERT INTO SO_HUU_CAN_HO (id_can_ho, id_ca_nhan, tu_ngay)
SELECT c.id_can_ho, p.id_ca_nhan, '2024-01-01'
FROM CAN_HO c
JOIN CA_NHAN p ON p.so_dinh_danh = '001085123456'
WHERE c.ma_can_ho = 'A0101'
AND NOT EXISTS (
    SELECT 1 FROM SO_HUU_CAN_HO
    WHERE id_can_ho = c.id_can_ho
      AND id_ca_nhan = p.id_ca_nhan
      AND tu_ngay = '2024-01-01'
);

INSERT INTO SO_HUU_CAN_HO (id_can_ho, id_ca_nhan, tu_ngay)
SELECT c.id_can_ho, p.id_ca_nhan, '2024-01-01'
FROM CAN_HO c
JOIN CA_NHAN p ON p.so_dinh_danh = '001088654321'
WHERE c.ma_can_ho = 'A0502'
AND NOT EXISTS (
    SELECT 1 FROM SO_HUU_CAN_HO
    WHERE id_can_ho = c.id_can_ho
      AND id_ca_nhan = p.id_ca_nhan
      AND tu_ngay = '2024-01-01'
);


-- ============================================================
-- 6. ACCOUNTS
-- Demo password for all accounts: password
-- BCrypt hash. Replace with secure credentials before production.
-- ============================================================

INSERT INTO TAI_KHOAN
    (id_ca_nhan, ten_dang_nhap, mat_khau_bam, trang_thai, tao_luc)
SELECT
    p.id_ca_nhan,
    'an123',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'ACTIVE',
    NOW()
FROM CA_NHAN p
WHERE p.so_dinh_danh = '001085123456'
AND NOT EXISTS (
    SELECT 1 FROM TAI_KHOAN WHERE ten_dang_nhap = 'an123'
);

INSERT INTO TAI_KHOAN
    (id_ca_nhan, ten_dang_nhap, mat_khau_bam, trang_thai, tao_luc)
SELECT
    p.id_ca_nhan,
    'binh123',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'ACTIVE',
    NOW()
FROM CA_NHAN p
WHERE p.so_dinh_danh = '001088654321'
AND NOT EXISTS (
    SELECT 1 FROM TAI_KHOAN WHERE ten_dang_nhap = 'binh123'
);

INSERT INTO TAI_KHOAN
    (id_ca_nhan, ten_dang_nhap, mat_khau_bam, trang_thai, tao_luc)
SELECT
    p.id_ca_nhan,
    'chau123',
    '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'ACTIVE',
    NOW()
FROM CA_NHAN p
WHERE p.so_dinh_danh = '001205987654'
AND NOT EXISTS (
    SELECT 1 FROM TAI_KHOAN WHERE ten_dang_nhap = 'chau123'
);


-- ============================================================
-- 7. ACCOUNT ROLES
-- Roles are created by V3__insert_default_roles.sql.
-- ============================================================

INSERT INTO TAI_KHOAN_VAI_TRO (id_tai_khoan, id_vai_tro)
SELECT a.id_tai_khoan, r.id_vai_tro
FROM TAI_KHOAN a
JOIN VAI_TRO r ON r.ma_vai_tro = 'ADMIN'
WHERE a.ten_dang_nhap = 'an123'
AND NOT EXISTS (
    SELECT 1 FROM TAI_KHOAN_VAI_TRO
    WHERE id_tai_khoan = a.id_tai_khoan
      AND id_vai_tro = r.id_vai_tro
);

INSERT INTO TAI_KHOAN_VAI_TRO (id_tai_khoan, id_vai_tro)
SELECT a.id_tai_khoan, r.id_vai_tro
FROM TAI_KHOAN a
JOIN VAI_TRO r ON r.ma_vai_tro = 'ACCOUNTANT'
WHERE a.ten_dang_nhap = 'binh123'
AND NOT EXISTS (
    SELECT 1 FROM TAI_KHOAN_VAI_TRO
    WHERE id_tai_khoan = a.id_tai_khoan
      AND id_vai_tro = r.id_vai_tro
);

INSERT INTO TAI_KHOAN_VAI_TRO (id_tai_khoan, id_vai_tro)
SELECT a.id_tai_khoan, r.id_vai_tro
FROM TAI_KHOAN a
JOIN VAI_TRO r ON r.ma_vai_tro = 'RESIDENT'
WHERE a.ten_dang_nhap = 'chau123'
AND NOT EXISTS (
    SELECT 1 FROM TAI_KHOAN_VAI_TRO
    WHERE id_tai_khoan = a.id_tai_khoan
      AND id_vai_tro = r.id_vai_tro
);


-- ============================================================
-- 8. ACCOUNT APARTMENT PERMISSIONS
-- ============================================================

INSERT INTO QUYEN_CAN_HO (id_tai_khoan, id_can_ho, cap_luc)
SELECT a.id_tai_khoan, c.id_can_ho, NOW()
FROM TAI_KHOAN a
JOIN CAN_HO c ON c.ma_can_ho = 'A0101'
WHERE a.ten_dang_nhap = 'an123'
AND NOT EXISTS (
    SELECT 1 FROM QUYEN_CAN_HO
    WHERE id_tai_khoan = a.id_tai_khoan
      AND id_can_ho = c.id_can_ho
);


INSERT INTO QUYEN_CAN_HO (id_tai_khoan, id_can_ho, cap_luc)
SELECT a.id_tai_khoan, c.id_can_ho, NOW()
FROM TAI_KHOAN a
JOIN CAN_HO c ON c.ma_can_ho = 'A0502'
WHERE a.ten_dang_nhap = 'chau123'
AND NOT EXISTS (
    SELECT 1 FROM QUYEN_CAN_HO
    WHERE id_tai_khoan = a.id_tai_khoan
      AND id_can_ho = c.id_can_ho
);


-- ============================================================
-- 9. FEE TYPES
-- ============================================================

INSERT INTO LOAI_KHOAN_THU
    (ma_loai, ten_loai, nhom_khoan_thu, mo_ta)
SELECT 'PHI_QL', 'Phi quan ly', 'BAT_BUOC',
       'Phi quan ly hang thang'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM LOAI_KHOAN_THU WHERE ma_loai = 'PHI_QL'
);

INSERT INTO LOAI_KHOAN_THU
    (ma_loai, ten_loai, nhom_khoan_thu, mo_ta)
SELECT 'GUI_XE_MAY', 'Phi gui xe may', 'BAT_BUOC',
       'Phi gui xe may'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM LOAI_KHOAN_THU WHERE ma_loai = 'GUI_XE_MAY'
);

INSERT INTO LOAI_KHOAN_THU
    (ma_loai, ten_loai, nhom_khoan_thu, mo_ta)
SELECT 'GUI_O_TO', 'Phi gui o to', 'BAT_BUOC',
       'Phi gui o to'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM LOAI_KHOAN_THU WHERE ma_loai = 'GUI_O_TO'
);


-- ============================================================
-- 10. FEE CONFIGURATIONS
-- ============================================================

INSERT INTO CAU_HINH_PHI
    (id_loai_thu, phien_ban, don_gia, cach_tinh,
     chu_ky, quy_tac_lam_tron, tu_ngay)
SELECT
    l.id_loai_thu, 1, 12000, 'DIEN_TICH',
    'THANG', 'LAM_TRON_DONG', '2024-01-01'
FROM LOAI_KHOAN_THU l
WHERE l.ma_loai = 'PHI_QL'
AND NOT EXISTS (
    SELECT 1 FROM CAU_HINH_PHI
    WHERE id_loai_thu = l.id_loai_thu AND phien_ban = 1
);

INSERT INTO CAU_HINH_PHI
    (id_loai_thu, phien_ban, don_gia, cach_tinh,
     chu_ky, quy_tac_lam_tron, tu_ngay)
SELECT
    l.id_loai_thu, 1, 100000, 'SO_LUONG',
    'THANG', 'LAM_TRON_DONG', '2024-01-01'
FROM LOAI_KHOAN_THU l
WHERE l.ma_loai = 'GUI_XE_MAY'
AND NOT EXISTS (
    SELECT 1 FROM CAU_HINH_PHI
    WHERE id_loai_thu = l.id_loai_thu AND phien_ban = 1
);

INSERT INTO CAU_HINH_PHI
    (id_loai_thu, phien_ban, don_gia, cach_tinh,
     chu_ky, quy_tac_lam_tron, tu_ngay)
SELECT
    l.id_loai_thu, 1, 1200000, 'SO_LUONG',
    'THANG', 'LAM_TRON_DONG', '2024-01-01'
FROM LOAI_KHOAN_THU l
WHERE l.ma_loai = 'GUI_O_TO'
AND NOT EXISTS (
    SELECT 1 FROM CAU_HINH_PHI
    WHERE id_loai_thu = l.id_loai_thu AND phien_ban = 1
);


-- ============================================================
-- 11. FEE APPLICATIONS
-- ============================================================

INSERT INTO AP_DUNG_PHI (id_cau_hinh, id_can_ho, tu_ngay)
SELECT f.id_cau_hinh, c.id_can_ho, '2024-01-01'
FROM CAU_HINH_PHI f
JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = f.id_loai_thu
JOIN CAN_HO c ON c.ma_can_ho IN ('A0101', 'A0502', 'B1203')
WHERE l.ma_loai = 'PHI_QL'
AND NOT EXISTS (
    SELECT 1 FROM AP_DUNG_PHI a
    WHERE a.id_cau_hinh = f.id_cau_hinh
      AND a.id_can_ho = c.id_can_ho
      AND a.tu_ngay = '2024-01-01'
);


-- ============================================================
-- 12. BILLING PERIOD
-- ============================================================

INSERT INTO KY_THU
    (ma_ky, ten_ky, tu_ngay, den_ngay, han_nop, trang_thai)
SELECT
    '2025_01', 'Thang 01/2025',
    '2025-01-01', '2025-02-01',
    '2025-01-25', 'MO'
FROM DUAL
WHERE NOT EXISTS (
    SELECT 1 FROM KY_THU WHERE ma_ky = '2025_01'
);


-- ============================================================
-- 13. VEHICLE TYPES
-- ============================================================

INSERT INTO LOAI_XE (ma_loai_xe, ten_loai_xe, id_loai_thu)
SELECT 'XM', 'Xe May', l.id_loai_thu
FROM LOAI_KHOAN_THU l
WHERE l.ma_loai = 'GUI_XE_MAY'
AND NOT EXISTS (
    SELECT 1 FROM LOAI_XE WHERE ma_loai_xe = 'XM'
);

INSERT INTO LOAI_XE (ma_loai_xe, ten_loai_xe, id_loai_thu)
SELECT 'OTO', 'O To', l.id_loai_thu
FROM LOAI_KHOAN_THU l
WHERE l.ma_loai = 'GUI_O_TO'
AND NOT EXISTS (
    SELECT 1 FROM LOAI_XE WHERE ma_loai_xe = 'OTO'
);


-- ============================================================
-- 14. VEHICLES
-- ============================================================

INSERT INTO PHUONG_TIEN (id_loai_xe, bien_so, mo_ta)
SELECT l.id_loai_xe, '29A12345', 'Honda Vision'
FROM LOAI_XE l
WHERE l.ma_loai_xe = 'XM'
AND NOT EXISTS (
    SELECT 1 FROM PHUONG_TIEN WHERE bien_so = '29A12345'
);

INSERT INTO PHUONG_TIEN (id_loai_xe, bien_so, mo_ta)
SELECT l.id_loai_xe, '30B67890', 'Yamaha Exciter'
FROM LOAI_XE l
WHERE l.ma_loai_xe = 'XM'
AND NOT EXISTS (
    SELECT 1 FROM PHUONG_TIEN WHERE bien_so = '30B67890'
);

INSERT INTO PHUONG_TIEN (id_loai_xe, bien_so, mo_ta)
SELECT l.id_loai_xe, '30K99999', 'Toyota Vios'
FROM LOAI_XE l
WHERE l.ma_loai_xe = 'OTO'
AND NOT EXISTS (
    SELECT 1 FROM PHUONG_TIEN WHERE bien_so = '30K99999'
);


-- ============================================================
-- 15. PARKING REGISTRATIONS
-- ============================================================

INSERT INTO DANG_KY_GUI_XE (id_can_ho, id_phuong_tien, tu_ngay)
SELECT c.id_can_ho, p.id_phuong_tien, '2025-01-01'
FROM CAN_HO c
JOIN PHUONG_TIEN p ON p.bien_so = '29A12345'
WHERE c.ma_can_ho = 'A0101'
AND NOT EXISTS (
    SELECT 1 FROM DANG_KY_GUI_XE
    WHERE id_phuong_tien = p.id_phuong_tien
      AND tu_ngay = '2025-01-01'
);

INSERT INTO DANG_KY_GUI_XE (id_can_ho, id_phuong_tien, tu_ngay)
SELECT c.id_can_ho, p.id_phuong_tien, '2025-01-01'
FROM CAN_HO c
JOIN PHUONG_TIEN p ON p.bien_so = '30B67890'
WHERE c.ma_can_ho = 'A0101'
AND NOT EXISTS (
    SELECT 1 FROM DANG_KY_GUI_XE
    WHERE id_phuong_tien = p.id_phuong_tien
      AND tu_ngay = '2025-01-01'
);

INSERT INTO DANG_KY_GUI_XE (id_can_ho, id_phuong_tien, tu_ngay)
SELECT c.id_can_ho, p.id_phuong_tien, '2025-01-01'
FROM CAN_HO c
JOIN PHUONG_TIEN p ON p.bien_so = '30K99999'
WHERE c.ma_can_ho = 'A0502'
AND NOT EXISTS (
    SELECT 1 FROM DANG_KY_GUI_XE
    WHERE id_phuong_tien = p.id_phuong_tien
      AND tu_ngay = '2025-01-01'
);


-- ============================================================
-- 16. SAMPLE PAYMENT
-- ============================================================

INSERT INTO THANH_TOAN
    (id_can_ho, id_nguoi_xac_nhan, nguon_giao_dich,
     ma_giao_dich_ngoai, so_tien_thuc_nhan, nhan_luc, xac_nhan_luc)
SELECT
    c.id_can_ho,
    a.id_tai_khoan,
    'BANKING',
    'VCB20250001',
    500000,
    '2025-01-10 09:00:00',
    '2025-01-10 09:05:00'
FROM CAN_HO c
JOIN TAI_KHOAN a ON a.ten_dang_nhap = 'an123'
WHERE c.ma_can_ho = 'A0101'
AND NOT EXISTS (
    SELECT 1 FROM THANH_TOAN
    WHERE nguon_giao_dich = 'BANKING'
      AND ma_giao_dich_ngoai = 'VCB20250001'
);

-- ============================================================
-- END OF DEVELOPMENT SAMPLE DATA
-- ============================================================