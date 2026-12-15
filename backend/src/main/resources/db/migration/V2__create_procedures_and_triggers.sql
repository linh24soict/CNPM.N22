
-- V2: Create stored procedures, functions and triggers.
-- Source: database/schema.sql on develop.
-- Requires all tables from V1 to exist.

DELIMITER $$

-- =============================================
-- 1. RESIDENTIAL AND FEE VALIDATION PROCEDURES
-- =============================================

CREATE PROCEDURE sp_kt_so_huu(
  IN p_id BIGINT,
  IN p_can_ho BIGINT,
  IN p_ca_nhan BIGINT,
  IN p_tu DATE,
  IN p_den DATE
)
BEGIN
  DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_n BIGINT;

  SELECT id_can_ho INTO v_id
  FROM CAN_HO
  WHERE id_can_ho = p_can_ho
  FOR UPDATE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Can ho khong ton tai';
  END IF;

  SELECT COUNT(*) INTO v_n
  FROM SO_HUU_CAN_HO
  WHERE id_can_ho = p_can_ho
    AND id_ca_nhan = p_ca_nhan
    AND id_so_huu <> p_id
    AND tu_ngay < COALESCE(p_den, '9999-12-31')
    AND p_tu < COALESCE(den_ngay, '9999-12-31')
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Trung khoang so huu cua cung ca nhan va can ho';
  END IF;
END$$

CREATE PROCEDURE sp_kt_thanh_vien(
  IN p_id BIGINT,
  IN p_ho BIGINT,
  IN p_ca_nhan BIGINT,
  IN p_chu_ho BOOLEAN,
  IN p_tu DATE,
  IN p_den DATE
)
BEGIN
  DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_tu DATE;
  DECLARE v_den DATE;
  DECLARE v_n BIGINT;

  SELECT id_ca_nhan INTO v_id
  FROM CA_NHAN
  WHERE id_ca_nhan = p_ca_nhan
  FOR UPDATE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ca nhan khong ton tai';
  END IF;

  SET v_id = NULL;

  SELECT id_ho, tu_ngay, den_ngay
  INTO v_id, v_tu, v_den
  FROM HO_GIA_DINH
  WHERE id_ho = p_ho
  FOR UPDATE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ho gia dinh khong ton tai';
  END IF;

  IF p_tu < v_tu
    OR (v_den IS NOT NULL AND (p_den IS NULL OR p_den > v_den)) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Thoi gian thanh vien phai nam trong thoi gian cu tru cua ho';
  END IF;

  SELECT COUNT(*) INTO v_n
  FROM THANH_VIEN_HO
  WHERE id_ca_nhan = p_ca_nhan
    AND id_thanh_vien <> p_id
    AND tu_ngay < COALESCE(p_den, '9999-12-31')
    AND p_tu < COALESCE(den_ngay, '9999-12-31')
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Mot ca nhan khong duoc cu tru chong lan o nhieu ban ghi';
  END IF;

  IF p_chu_ho = 1 THEN
    SELECT COUNT(*) INTO v_n
    FROM THANH_VIEN_HO
    WHERE id_ho = p_ho
      AND la_chu_ho = 1
      AND id_thanh_vien <> p_id
      AND tu_ngay < COALESCE(p_den, '9999-12-31')
      AND p_tu < COALESCE(den_ngay, '9999-12-31')
    FOR SHARE;

    IF v_n > 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Mot ho khong duoc co hai chu ho cung hieu luc';
    END IF;
  END IF;
END$$

CREATE PROCEDURE sp_kt_ap_dung(
  IN p_id BIGINT,
  IN p_can_ho BIGINT,
  IN p_cau_hinh BIGINT,
  IN p_tu DATE,
  IN p_den DATE
)
BEGIN
  DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_loai BIGINT;
  DECLARE v_tu DATE;
  DECLARE v_den DATE;
  DECLARE v_n BIGINT;

  SELECT id_can_ho INTO v_id
  FROM CAN_HO
  WHERE id_can_ho = p_can_ho
  FOR UPDATE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Can ho khong ton tai';
  END IF;

  SET v_id = NULL;

  SELECT id_cau_hinh, id_loai_thu, tu_ngay, den_ngay
  INTO v_id, v_loai, v_tu, v_den
  FROM CAU_HINH_PHI
  WHERE id_cau_hinh = p_cau_hinh
  FOR SHARE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cau hinh phi khong ton tai';
  END IF;

  IF p_tu < v_tu
    OR (v_den IS NOT NULL AND (p_den IS NULL OR p_den > v_den)) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khoang ap dung phai nam trong hieu luc cau hinh phi';
  END IF;

  SELECT COUNT(*) INTO v_n
  FROM AP_DUNG_PHI a
  JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
  WHERE a.id_can_ho = p_can_ho
    AND c.id_loai_thu = v_loai
    AND a.id_ap_dung <> p_id
    AND a.tu_ngay < COALESCE(p_den, '9999-12-31')
    AND p_tu < COALESCE(a.den_ngay, '9999-12-31')
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Chong lan ap dung cung loai phi tren mot can ho';
  END IF;

  SELECT COUNT(*) INTO v_n
  FROM KHOAN_PHAI_NOP k
  JOIN KY_THU y ON y.id_ky_thu = k.id_ky_thu
  WHERE k.id_ap_dung = p_id
    AND (y.tu_ngay < p_tu OR (p_den IS NOT NULL AND y.tu_ngay >= p_den))
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Doi hieu luc lam mat can cu cua khoan da lap';
  END IF;
END$$

CREATE PROCEDURE sp_kt_khoan_nop(
  IN p_id BIGINT,
  IN p_ap_dung BIGINT,
  IN p_ky BIGINT
)
BEGIN
  DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_can_ho BIGINT;
  DECLARE v_loai BIGINT;
  DECLARE v_tu DATE;
  DECLARE v_den DATE;
  DECLARE v_ngay_ky DATE;
  DECLARE v_chot DATETIME;
  DECLARE v_n BIGINT;

  SELECT a.id_ap_dung, a.id_can_ho, c.id_loai_thu, a.tu_ngay, a.den_ngay
  INTO v_id, v_can_ho, v_loai, v_tu, v_den
  FROM AP_DUNG_PHI a
  JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
  WHERE a.id_ap_dung = p_ap_dung
  FOR SHARE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ap dung phi khong ton tai';
  END IF;

  SELECT id_can_ho INTO v_id
  FROM CAN_HO
  WHERE id_can_ho = v_can_ho
  FOR UPDATE;

  SET v_id = NULL;

  SELECT id_ky_thu, tu_ngay, chot_luc
  INTO v_id, v_ngay_ky, v_chot
  FROM KY_THU
  WHERE id_ky_thu = p_ky
  FOR UPDATE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ky thu khong ton tai';
  END IF;

  IF v_chot IS NOT NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong duoc them sua khoan thu cua ky da chot';
  END IF;

  IF v_ngay_ky < v_tu OR (v_den IS NOT NULL AND v_ngay_ky >= v_den) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Ap dung phi khong co hieu luc tai ngay bat dau ky';
  END IF;

  SELECT COUNT(*) INTO v_n
  FROM KHOAN_PHAI_NOP k
  JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
  JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
  WHERE k.id_ky_thu = p_ky
    AND a.id_can_ho = v_can_ho
    AND c.id_loai_thu = v_loai
    AND k.id_khoan_nop <> p_id
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Trung can ho ky thu loai phi ke ca khac phien ban';
  END IF;
END$$

CREATE PROCEDURE sp_kt_minh_chung(
  IN p_khoan BIGINT,
  IN p_thanh_toan BIGINT
)
BEGIN
  DECLARE v_can_ho BIGINT DEFAULT NULL;
  DECLARE v_can_ho_tt BIGINT DEFAULT NULL;

  SELECT a.id_can_ho INTO v_can_ho
  FROM KHOAN_PHAI_NOP k
  JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
  WHERE k.id_khoan_nop = p_khoan
  FOR SHARE;

  IF v_can_ho IS NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khoan phai nop khong ton tai';
  END IF;

  IF p_thanh_toan IS NOT NULL THEN
    SELECT id_can_ho INTO v_can_ho_tt
    FROM THANH_TOAN
    WHERE id_thanh_toan = p_thanh_toan
    FOR SHARE;

    IF v_can_ho_tt IS NULL OR v_can_ho_tt <> v_can_ho THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Minh chung va thanh toan phai thuoc cung can ho';
    END IF;
  END IF;
END$$

-- =============================================
-- 2. RESIDENTIAL AND FEE VALIDATION TRIGGERS
-- =============================================

CREATE TRIGGER bi_so_huu
BEFORE INSERT ON SO_HUU_CAN_HO
FOR EACH ROW
BEGIN
  CALL sp_kt_so_huu(
    0, NEW.id_can_ho, NEW.id_ca_nhan, NEW.tu_ngay, NEW.den_ngay
  );
END$$

CREATE TRIGGER bu_so_huu
BEFORE UPDATE ON SO_HUU_CAN_HO
FOR EACH ROW
BEGIN
  IF NEW.id_so_huu <> OLD.id_so_huu
    OR NEW.id_can_ho <> OLD.id_can_ho
    OR NEW.id_ca_nhan <> OLD.id_ca_nhan THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong doi dinh danh so huu; ket thuc ban ghi cu va tao ban ghi moi';
  END IF;

  CALL sp_kt_so_huu(
    OLD.id_so_huu, NEW.id_can_ho, NEW.id_ca_nhan, NEW.tu_ngay, NEW.den_ngay
  );
END$$

CREATE TRIGGER bi_thanh_vien
BEFORE INSERT ON THANH_VIEN_HO
FOR EACH ROW
BEGIN
  CALL sp_kt_thanh_vien(
    0, NEW.id_ho, NEW.id_ca_nhan, NEW.la_chu_ho, NEW.tu_ngay, NEW.den_ngay
  );
END$$

CREATE TRIGGER bu_thanh_vien
BEFORE UPDATE ON THANH_VIEN_HO
FOR EACH ROW
BEGIN
  IF NEW.id_thanh_vien <> OLD.id_thanh_vien
    OR NEW.id_ho <> OLD.id_ho
    OR NEW.id_ca_nhan <> OLD.id_ca_nhan THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Chuyen ho phai ket thuc thanh vien cu va tao ban ghi moi';
  END IF;

  CALL sp_kt_thanh_vien(
    OLD.id_thanh_vien, NEW.id_ho, NEW.id_ca_nhan,
    NEW.la_chu_ho, NEW.tu_ngay, NEW.den_ngay
  );
END$$

CREATE TRIGGER bu_ho
BEFORE UPDATE ON HO_GIA_DINH
FOR EACH ROW
BEGIN
  DECLARE v_n BIGINT;

  IF NEW.id_ho <> OLD.id_ho OR NEW.id_can_ho <> OLD.id_can_ho THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong doi dinh danh ho hoac chuyen ho sang can ho khac';
  END IF;

  SELECT COUNT(*) INTO v_n
  FROM THANH_VIEN_HO
  WHERE id_ho = OLD.id_ho
    AND (
      tu_ngay < NEW.tu_ngay
      OR (
        NEW.den_ngay IS NOT NULL
        AND (den_ngay IS NULL OR den_ngay > NEW.den_ngay)
      )
    )
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Can ket thuc thanh vien truoc khi ket thuc thoi gian cu tru cua ho';
  END IF;
END$$

CREATE TRIGGER bi_ap_dung
BEFORE INSERT ON AP_DUNG_PHI
FOR EACH ROW
BEGIN
  CALL sp_kt_ap_dung(
    0, NEW.id_can_ho, NEW.id_cau_hinh, NEW.tu_ngay, NEW.den_ngay
  );
END$$

CREATE TRIGGER bu_ap_dung
BEFORE UPDATE ON AP_DUNG_PHI
FOR EACH ROW
BEGIN
  IF NEW.id_ap_dung <> OLD.id_ap_dung
    OR NEW.id_can_ho <> OLD.id_can_ho
    OR NEW.id_cau_hinh <> OLD.id_cau_hinh THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong doi dinh danh ap dung phi; tao ban ghi moi';
  END IF;

  CALL sp_kt_ap_dung(
    OLD.id_ap_dung, NEW.id_can_ho, NEW.id_cau_hinh, NEW.tu_ngay, NEW.den_ngay
  );
END$$

CREATE TRIGGER bu_cau_hinh
BEFORE UPDATE ON CAU_HINH_PHI
FOR EACH ROW
BEGIN
  DECLARE v_n BIGINT;

  SELECT COUNT(*) INTO v_n
  FROM AP_DUNG_PHI
  WHERE id_cau_hinh = OLD.id_cau_hinh
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Cau hinh da ap dung la bat bien; tao phien ban moi';
  END IF;
END$$

CREATE TRIGGER bd_cau_hinh
BEFORE DELETE ON CAU_HINH_PHI
FOR EACH ROW
BEGIN
  DECLARE v_n BIGINT;

  SELECT COUNT(*) INTO v_n
  FROM AP_DUNG_PHI
  WHERE id_cau_hinh = OLD.id_cau_hinh
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Cau hinh da ap dung la bat bien; tao phien ban moi';
  END IF;
END$$

CREATE TRIGGER bi_khoan_nop
BEFORE INSERT ON KHOAN_PHAI_NOP
FOR EACH ROW
BEGIN
  CALL sp_kt_khoan_nop(0, NEW.id_ap_dung, NEW.id_ky_thu);
END$$

CREATE TRIGGER bu_khoan_nop
BEFORE UPDATE ON KHOAN_PHAI_NOP
FOR EACH ROW
BEGIN
  DECLARE v_n BIGINT;

  IF NEW.id_khoan_nop <> OLD.id_khoan_nop
    OR NEW.id_ap_dung <> OLD.id_ap_dung
    OR NEW.id_ky_thu <> OLD.id_ky_thu THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong doi dinh danh hoac nguon khoan phai nop';
  END IF;

  CALL sp_kt_khoan_nop(
    OLD.id_khoan_nop, NEW.id_ap_dung, NEW.id_ky_thu
  );

  SELECT COUNT(*) INTO v_n
  FROM PHAN_BO_THANH_TOAN
  WHERE id_khoan_nop = OLD.id_khoan_nop
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khoan da nhan thanh toan khong duoc sua truc tiep';
  END IF;
END$$

CREATE TRIGGER bd_khoan_nop
BEFORE DELETE ON KHOAN_PHAI_NOP
FOR EACH ROW
BEGIN
  DECLARE v_chot DATETIME;

  SELECT chot_luc INTO v_chot
  FROM KY_THU
  WHERE id_ky_thu = OLD.id_ky_thu
  FOR UPDATE;

  IF v_chot IS NOT NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong xoa khoan thu cua ky da chot';
  END IF;
END$$

CREATE TRIGGER bu_ky_thu
BEFORE UPDATE ON KY_THU
FOR EACH ROW
BEGIN
  DECLARE v_n BIGINT;

  IF NEW.id_ky_thu <> OLD.id_ky_thu THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong doi ID ky thu';
  END IF;

  IF OLD.chot_luc IS NOT NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Ky da chot khong duoc sua hoac mo lai truc tiep';
  END IF;

  IF NEW.tu_ngay <> OLD.tu_ngay OR NEW.den_ngay <> OLD.den_ngay THEN
    SELECT COUNT(*) INTO v_n
    FROM KHOAN_PHAI_NOP
    WHERE id_ky_thu = OLD.id_ky_thu
    FOR SHARE;

    IF v_n > 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Khong doi khoang ky thu sau khi da lap khoan phai nop';
    END IF;
  END IF;
END$$

CREATE TRIGGER bd_ky_thu
BEFORE DELETE ON KY_THU
FOR EACH ROW
BEGIN
  IF OLD.chot_luc IS NOT NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong xoa ky da chot';
  END IF;
END$$

CREATE TRIGGER bi_phan_bo
BEFORE INSERT ON PHAN_BO_THANH_TOAN
FOR EACH ROW
BEGIN
  DECLARE v_can_ho BIGINT DEFAULT NULL;
  DECLARE v_can_ho_khoan BIGINT DEFAULT NULL;
  DECLARE v_tien DECIMAL(14,2);
  DECLARE v_no DECIMAL(14,2);
  DECLARE v_da_phan_bo DECIMAL(24,2);

  SELECT id_can_ho, so_tien_thuc_nhan
  INTO v_can_ho, v_tien
  FROM THANH_TOAN
  WHERE id_thanh_toan = NEW.id_thanh_toan
  FOR UPDATE;

  IF v_can_ho IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Thanh toan chua ton tai';
  END IF;

  SELECT a.id_can_ho, k.so_tien
  INTO v_can_ho_khoan, v_no
  FROM KHOAN_PHAI_NOP k
  JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
  WHERE k.id_khoan_nop = NEW.id_khoan_nop
  FOR UPDATE;

  IF v_can_ho_khoan IS NULL OR v_can_ho_khoan <> v_can_ho THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong phan bo thanh toan sang can ho khac';
  END IF;

  SELECT COALESCE(SUM(so_tien_phan_bo), 0)
  INTO v_da_phan_bo
  FROM PHAN_BO_THANH_TOAN
  WHERE id_thanh_toan = NEW.id_thanh_toan
  FOR SHARE;

  IF v_da_phan_bo + NEW.so_tien_phan_bo > v_tien THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Tong phan bo vuot so tien thuc nhan';
  END IF;

  SELECT COALESCE(SUM(so_tien_phan_bo), 0)
  INTO v_da_phan_bo
  FROM PHAN_BO_THANH_TOAN
  WHERE id_khoan_nop = NEW.id_khoan_nop
  FOR SHARE;

  IF v_da_phan_bo + NEW.so_tien_phan_bo > v_no THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Tong phan bo vuot so tien khoan phai nop';
  END IF;
END$$

CREATE TRIGGER bi_minh_chung
BEFORE INSERT ON MINH_CHUNG
FOR EACH ROW
BEGIN
  CALL sp_kt_minh_chung(NEW.id_khoan_nop, NEW.id_thanh_toan);
END$$

CREATE TRIGGER bu_minh_chung
BEFORE UPDATE ON MINH_CHUNG
FOR EACH ROW
BEGIN
  IF OLD.id_thanh_toan IS NOT NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Minh chung da chap nhan khong duoc sua truc tiep';
  END IF;

  IF NEW.id_minh_chung <> OLD.id_minh_chung
    OR NEW.id_khoan_nop <> OLD.id_khoan_nop
    OR NEW.id_nguoi_gui <> OLD.id_nguoi_gui THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong doi dinh danh hoac chu the cua minh chung';
  END IF;

  CALL sp_kt_minh_chung(NEW.id_khoan_nop, NEW.id_thanh_toan);
END$$

CREATE TRIGGER bd_minh_chung
BEFORE DELETE ON MINH_CHUNG
FOR EACH ROW
BEGIN
  IF OLD.id_thanh_toan IS NOT NULL THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong xoa minh chung da chap nhan';
  END IF;
END$$

-- =============================================
-- 3. IMMUTABLE HISTORY TRIGGERS
-- =============================================

CREATE TRIGGER bu_thanh_toan
BEFORE UPDATE ON THANH_TOAN
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_thanh_toan
BEFORE DELETE ON THANH_TOAN
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bu_phan_bo
BEFORE UPDATE ON PHAN_BO_THANH_TOAN
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_phan_bo
BEFORE DELETE ON PHAN_BO_THANH_TOAN
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bu_bien_nhan
BEFORE UPDATE ON BIEN_NHAN
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_bien_nhan
BEFORE DELETE ON BIEN_NHAN
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bu_nhat_ky
BEFORE UPDATE ON NHAT_KY_HE_THONG
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_nhat_ky
BEFORE DELETE ON NHAT_KY_HE_THONG
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bu_bien_dong
BEFORE UPDATE ON BIEN_DONG_CU_TRU
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_bien_dong
BEFORE DELETE ON BIEN_DONG_CU_TRU
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

-- =============================================
-- 4. PARKING FEE FUNCTION AND PROCEDURES
-- =============================================

CREATE FUNCTION fn_tien_gui_xe(
  p_so_xe DECIMAL(12,3),
  p_don_gia DECIMAL(14,2),
  p_lam_tron VARCHAR(100)
)
RETURNS DECIMAL(14,2)
DETERMINISTIC
NO SQL
BEGIN
  IF p_lam_tron IN ('DONG', 'LAM_TRON_DONG') THEN
    RETURN ROUND(p_so_xe * p_don_gia, 0);
  END IF;

  IF p_lam_tron IN ('HAI_SO_THAP_PHAN', 'LAM_TRON_2_SO') THEN
    RETURN ROUND(p_so_xe * p_don_gia, 2);
  END IF;

  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Phi gui xe can quy tac LAM_TRON_DONG hoac LAM_TRON_2_SO';
END$$

CREATE PROCEDURE sp_kt_dang_ky_gui_xe(
  IN p_id BIGINT,
  IN p_can_ho BIGINT,
  IN p_xe BIGINT,
  IN p_tu DATE,
  IN p_den DATE,
  IN p_tu_cu DATE,
  IN p_den_cu DATE
)
BEGIN
  DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_loai BIGINT;
  DECLARE v_loai_thu BIGINT;
  DECLARE v_n BIGINT;

  SELECT id_can_ho INTO v_id
  FROM CAN_HO
  WHERE id_can_ho = p_can_ho
  FOR UPDATE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Can ho khong ton tai';
  END IF;

  SET v_id = NULL;

  SELECT id_phuong_tien, id_loai_xe
  INTO v_id, v_loai
  FROM PHUONG_TIEN
  WHERE id_phuong_tien = p_xe
  FOR UPDATE;

  IF v_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Phuong tien khong ton tai';
  END IF;

  SELECT id_loai_thu INTO v_loai_thu
  FROM LOAI_XE
  WHERE id_loai_xe = v_loai
  FOR SHARE;

  SELECT COUNT(*) INTO v_n
  FROM DANG_KY_GUI_XE
  WHERE id_phuong_tien = p_xe
    AND id_dang_ky <> p_id
    AND tu_ngay < COALESCE(p_den, '9999-12-31')
    AND p_tu < COALESCE(den_ngay, '9999-12-31')
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Xe da co dang ky gui trong khoang thoi gian nay';
  END IF;

  SELECT COUNT(*) INTO v_n
  FROM KHOAN_PHAI_NOP k
  JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
  JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
  JOIN KY_THU y ON y.id_ky_thu = k.id_ky_thu
  WHERE a.id_can_ho = p_can_ho
    AND c.id_loai_thu = v_loai_thu
    AND (
      (y.tu_ngay >= p_tu AND (p_den IS NULL OR y.tu_ngay < p_den))
      <>
      (p_id <> 0 AND y.tu_ngay >= p_tu_cu
        AND (p_den_cu IS NULL OR y.tu_ngay < p_den_cu))
    )
  FOR SHARE;

  IF v_n > 0 THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Thay doi dang ky se lam sai so xe cua ky da lap phi';
  END IF;
END$$

-- =============================================
-- 5. PARKING TRIGGERS
-- =============================================

CREATE TRIGGER bi_phuong_tien
BEFORE INSERT ON PHUONG_TIEN
FOR EACH ROW
BEGIN
  SET NEW.bien_so = UPPER(
    REPLACE(REPLACE(REPLACE(TRIM(NEW.bien_so), ' ', ''), '-', ''), '.', '')
  );
END$$

CREATE TRIGGER bu_phuong_tien
BEFORE UPDATE ON PHUONG_TIEN
FOR EACH ROW
BEGIN
  DECLARE v_n BIGINT;

  SET NEW.bien_so = UPPER(
    REPLACE(REPLACE(REPLACE(TRIM(NEW.bien_so), ' ', ''), '-', ''), '.', '')
  );

  IF NEW.id_phuong_tien <> OLD.id_phuong_tien
    OR NEW.id_loai_xe <> OLD.id_loai_xe
    OR NEW.bien_so <> OLD.bien_so THEN

    SELECT COUNT(*) INTO v_n
    FROM DANG_KY_GUI_XE
    WHERE id_phuong_tien = OLD.id_phuong_tien
    FOR SHARE;

    IF v_n > 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Xe da dang ky khong duoc doi dinh danh bien so hoac loai xe';
    END IF;
  END IF;
END$$

CREATE TRIGGER bu_loai_xe
BEFORE UPDATE ON LOAI_XE
FOR EACH ROW
BEGIN
  DECLARE v_n BIGINT;

  IF NEW.id_loai_xe <> OLD.id_loai_xe
    OR NEW.id_loai_thu <> OLD.id_loai_thu THEN

    SELECT COUNT(*) INTO v_n
    FROM PHUONG_TIEN
    WHERE id_loai_xe = OLD.id_loai_xe
    FOR SHARE;

    IF v_n > 0 THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Loai xe da su dung khong duoc doi lien ket khoan thu';
    END IF;
  END IF;
END$$

CREATE TRIGGER bi_dang_ky_gui_xe
BEFORE INSERT ON DANG_KY_GUI_XE
FOR EACH ROW
BEGIN
  CALL sp_kt_dang_ky_gui_xe(
    0, NEW.id_can_ho, NEW.id_phuong_tien,
    NEW.tu_ngay, NEW.den_ngay, NULL, NULL
  );
END$$

CREATE TRIGGER bu_dang_ky_gui_xe
BEFORE UPDATE ON DANG_KY_GUI_XE
FOR EACH ROW
BEGIN
  IF NEW.id_dang_ky <> OLD.id_dang_ky
    OR NEW.id_can_ho <> OLD.id_can_ho
    OR NEW.id_phuong_tien <> OLD.id_phuong_tien THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Chuyen xe phai ket thuc dang ky cu va tao dang ky moi';
  END IF;

  CALL sp_kt_dang_ky_gui_xe(
    OLD.id_dang_ky, NEW.id_can_ho, NEW.id_phuong_tien,
    NEW.tu_ngay, NEW.den_ngay, OLD.tu_ngay, OLD.den_ngay
  );
END$$

CREATE TRIGGER bd_dang_ky_gui_xe
BEFORE DELETE ON DANG_KY_GUI_XE
FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Khong xoa lich su gui xe; ket thuc bang den_ngay';
END$$

-- =============================================
-- 6. PARKING FEE VALIDATION
-- =============================================

CREATE PROCEDURE sp_kt_phi_gui_xe(
  IN p_ap_dung BIGINT,
  IN p_ky BIGINT,
  IN p_so_xe DECIMAL(12,3),
  IN p_don_gia DECIMAL(14,2),
  IN p_tien DECIMAL(14,2),
  OUT p_can_cu JSON
)
kiem_tra: BEGIN
  DECLARE v_can_ho BIGINT;
  DECLARE v_loai_thu BIGINT;
  DECLARE v_loai_xe BIGINT DEFAULT NULL;
  DECLARE v_ngay DATE;
  DECLARE v_den DATE;
  DECLARE v_don_gia DECIMAL(14,2);
  DECLARE v_lam_tron VARCHAR(100);
  DECLARE v_cach_tinh VARCHAR(30);
  DECLARE v_chu_ky VARCHAR(30);
  DECLARE v_n BIGINT;
  DECLARE v_ds JSON;

  SET p_can_cu = NULL;

  SELECT a.id_can_ho, c.id_loai_thu, c.don_gia,
    c.quy_tac_lam_tron, c.cach_tinh, c.chu_ky
  INTO v_can_ho, v_loai_thu, v_don_gia,
    v_lam_tron, v_cach_tinh, v_chu_ky
  FROM AP_DUNG_PHI a
  JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
  WHERE a.id_ap_dung = p_ap_dung
  FOR SHARE;

  SELECT MAX(id_loai_xe) INTO v_loai_xe
  FROM LOAI_XE
  WHERE id_loai_thu = v_loai_thu
  FOR UPDATE;

  IF v_loai_xe IS NULL THEN
    LEAVE kiem_tra;
  END IF;

  SELECT tu_ngay, den_ngay
  INTO v_ngay, v_den
  FROM KY_THU
  WHERE id_ky_thu = p_ky
  FOR SHARE;

  IF v_cach_tinh <> 'SO_LUONG'
    OR v_chu_ky <> 'THANG'
    OR DAY(v_ngay) <> 1
    OR v_den <> DATE_ADD(v_ngay, INTERVAL 1 MONTH) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Phi gui xe dung SO_LUONG va ky thang [ngay 1, ngay 1 thang sau)';
  END IF;

  SELECT COUNT(*),
    COALESCE(
      JSON_ARRAYAGG(
        JSON_OBJECT(
          'id_phuong_tien', p.id_phuong_tien,
          'bien_so', p.bien_so
        )
      ),
      JSON_ARRAY()
    )
  INTO v_n, v_ds
  FROM DANG_KY_GUI_XE d
  JOIN PHUONG_TIEN p ON p.id_phuong_tien = d.id_phuong_tien
  WHERE d.id_can_ho = v_can_ho
    AND p.id_loai_xe = v_loai_xe
    AND d.tu_ngay <= v_ngay
    AND (d.den_ngay IS NULL OR d.den_ngay > v_ngay)
  FOR SHARE;

  IF p_so_xe <> v_n
    OR p_don_gia <> v_don_gia
    OR p_tien <> fn_tien_gui_xe(v_n, v_don_gia, v_lam_tron) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Phi gui xe khong khop so xe dang ky don gia hoac cach lam tron';
  END IF;

  SET p_can_cu = JSON_OBJECT(
    'nguon', 'DANG_KY_GUI_XE',
    'ngay_tinh', v_ngay,
    'id_loai_xe', v_loai_xe,
    'phuong_tien', v_ds
  );
END$$

CREATE TRIGGER bi_khoan_gui_xe
BEFORE INSERT ON KHOAN_PHAI_NOP
FOR EACH ROW FOLLOWS bi_khoan_nop
BEGIN
  DECLARE v_can_cu JSON;

  CALL sp_kt_phi_gui_xe(
    NEW.id_ap_dung,
    NEW.id_ky_thu,
    NEW.so_luong_chot,
    NEW.don_gia_chot,
    NEW.so_tien,
    v_can_cu
  );

  IF v_can_cu IS NOT NULL THEN
    SET NEW.can_cu_tinh_chot =
      JSON_MERGE_PATCH(NEW.can_cu_tinh_chot, v_can_cu);
  END IF;
END$$

CREATE TRIGGER bu_khoan_gui_xe
BEFORE UPDATE ON KHOAN_PHAI_NOP
FOR EACH ROW FOLLOWS bu_khoan_nop
BEGIN
  DECLARE v_can_cu JSON;

  CALL sp_kt_phi_gui_xe(
    NEW.id_ap_dung,
    NEW.id_ky_thu,
    NEW.so_luong_chot,
    NEW.don_gia_chot,
    NEW.so_tien,
    v_can_cu
  );

  IF v_can_cu IS NOT NULL THEN
    SET NEW.can_cu_tinh_chot =
      JSON_MERGE_PATCH(NEW.can_cu_tinh_chot, v_can_cu);
  END IF;
END$$

-- =============================================
-- 7. PARKING FEE GENERATION PROCEDURE
-- =============================================

-- Standalone procedure. It manages its own transaction.
-- Do not call inside an already-open transaction.

CREATE PROCEDURE sp_lap_phi_gui_xe(
  IN p_can_ho BIGINT,
  IN p_ky BIGINT,
  IN p_loai_xe BIGINT
)
BEGIN
  SET TRANSACTION ISOLATION LEVEL READ COMMITTED;

  tinh_phi: BEGIN
    DECLARE v_id BIGINT DEFAULT NULL;
    DECLARE v_loai_thu BIGINT;
    DECLARE v_ngay DATE;
    DECLARE v_chot DATETIME;
    DECLARE v_ap_dung BIGINT DEFAULT NULL;
    DECLARE v_don_gia DECIMAL(14,2);
    DECLARE v_lam_tron VARCHAR(100);
    DECLARE v_nhom VARCHAR(30);
    DECLARE v_so_xe BIGINT;
    DECLARE v_ds JSON;
    DECLARE v_tien DECIMAL(14,2);
    DECLARE v_khoan BIGINT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
      ROLLBACK;
      RESIGNAL;
    END;

    START TRANSACTION;

    SELECT id_can_ho INTO v_id
    FROM CAN_HO
    WHERE id_can_ho = p_can_ho
    FOR UPDATE;

    IF v_id IS NULL THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Can ho khong ton tai';
    END IF;

    SET v_id = NULL;

    SELECT id_loai_xe, id_loai_thu
    INTO v_id, v_loai_thu
    FROM LOAI_XE
    WHERE id_loai_xe = p_loai_xe
    FOR UPDATE;

    IF v_id IS NULL THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Loai xe khong ton tai';
    END IF;

    SET v_id = NULL;

    SELECT id_ky_thu, tu_ngay, chot_luc
    INTO v_id, v_ngay, v_chot
    FROM KY_THU
    WHERE id_ky_thu = p_ky
    FOR UPDATE;

    IF v_id IS NULL OR v_chot IS NOT NULL THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Ky thu khong ton tai hoac da chot';
    END IF;

    SELECT COUNT(*),
      COALESCE(
        JSON_ARRAYAGG(
          JSON_OBJECT(
            'id_phuong_tien', p.id_phuong_tien,
            'bien_so', p.bien_so
          )
        ),
        JSON_ARRAY()
      )
    INTO v_so_xe, v_ds
    FROM DANG_KY_GUI_XE d
    JOIN PHUONG_TIEN p ON p.id_phuong_tien = d.id_phuong_tien
    WHERE d.id_can_ho = p_can_ho
      AND p.id_loai_xe = p_loai_xe
      AND d.tu_ngay <= v_ngay
      AND (d.den_ngay IS NULL OR d.den_ngay > v_ngay)
    FOR SHARE;

    IF v_so_xe = 0 THEN
      COMMIT;
      SELECT NULL AS id_khoan_nop, 0 AS so_xe, 0 AS so_tien;
      LEAVE tinh_phi;
    END IF;

    SELECT a.id_ap_dung, c.don_gia,
      c.quy_tac_lam_tron, l.nhom_khoan_thu
    INTO v_ap_dung, v_don_gia, v_lam_tron, v_nhom
    FROM AP_DUNG_PHI a
    JOIN CAU_HINH_PHI c ON c.id_cau_hinh = a.id_cau_hinh
    JOIN LOAI_KHOAN_THU l ON l.id_loai_thu = c.id_loai_thu
    WHERE a.id_can_ho = p_can_ho
      AND c.id_loai_thu = v_loai_thu
      AND a.tu_ngay <= v_ngay
      AND (a.den_ngay IS NULL OR a.den_ngay > v_ngay)
    FOR SHARE;

    IF v_ap_dung IS NULL THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Chua cau hinh va ap dung phi cho loai xe cua can ho';
    END IF;

    SET v_tien = fn_tien_gui_xe(v_so_xe, v_don_gia, v_lam_tron);

    INSERT INTO KHOAN_PHAI_NOP(
      id_ap_dung,
      id_ky_thu,
      so_luong_chot,
      don_gia_chot,
      so_tien,
      nhom_thu_chot,
      can_cu_tinh_chot
    )
    VALUES(
      v_ap_dung,
      p_ky,
      v_so_xe,
      v_don_gia,
      v_tien,
      v_nhom,
      JSON_OBJECT(
        'nguon', 'DANG_KY_GUI_XE',
        'ngay_tinh', v_ngay,
        'id_loai_xe', p_loai_xe,
        'phuong_tien', v_ds
      )
    );

    SET v_khoan = LAST_INSERT_ID();

    COMMIT;

    SELECT
      v_khoan AS id_khoan_nop,
      v_so_xe AS so_xe,
      v_tien AS so_tien;
  END;
END$$

DELIMITER ;
