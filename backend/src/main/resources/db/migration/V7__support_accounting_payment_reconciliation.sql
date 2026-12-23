ALTER TABLE MINH_CHUNG
  ADD COLUMN id_can_ho BIGINT NULL AFTER id_khoan_nop,
  ADD COLUMN nguon_giao_dich VARCHAR(80) NULL AFTER thong_tin_giao_dich,
  ADD COLUMN ma_giao_dich_ngoai VARCHAR(120) NULL AFTER nguon_giao_dich,
  ADD COLUMN ly_do_tu_choi VARCHAR(500) NULL AFTER trang_thai;

UPDATE MINH_CHUNG mc
JOIN KHOAN_PHAI_NOP k ON k.id_khoan_nop = mc.id_khoan_nop
JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
SET mc.id_can_ho = a.id_can_ho;

UPDATE MINH_CHUNG mc
JOIN THANH_TOAN t ON t.id_thanh_toan = mc.id_thanh_toan
SET mc.nguon_giao_dich = t.nguon_giao_dich,
    mc.ma_giao_dich_ngoai = t.ma_giao_dich_ngoai;

ALTER TABLE MINH_CHUNG
  MODIFY id_khoan_nop BIGINT NULL,
  MODIFY id_can_ho BIGINT NOT NULL,
  ADD CONSTRAINT fk_mc_can_ho FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
  ADD INDEX ix_mc_trang_thai_gui (trang_thai, gui_luc);

DROP TRIGGER bi_minh_chung;
DROP TRIGGER bu_minh_chung;
DROP PROCEDURE sp_kt_minh_chung;

DELIMITER $$

CREATE PROCEDURE sp_kt_minh_chung(
  IN p_khoan BIGINT,
  IN p_can_ho BIGINT,
  IN p_thanh_toan BIGINT
)
BEGIN
  DECLARE v_can_ho BIGINT DEFAULT NULL;
  DECLARE v_can_ho_khoan BIGINT DEFAULT NULL;
  DECLARE v_can_ho_tt BIGINT DEFAULT NULL;

  SELECT id_can_ho INTO v_can_ho
  FROM CAN_HO WHERE id_can_ho = p_can_ho FOR SHARE;

  IF v_can_ho IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Can ho minh chung khong ton tai';
  END IF;

  IF p_khoan IS NOT NULL THEN
    SELECT a.id_can_ho INTO v_can_ho_khoan
    FROM KHOAN_PHAI_NOP k
    JOIN AP_DUNG_PHI a ON a.id_ap_dung = k.id_ap_dung
    WHERE k.id_khoan_nop = p_khoan FOR SHARE;

    IF v_can_ho_khoan IS NULL OR v_can_ho_khoan <> v_can_ho THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Khoan phai nop va minh chung phai thuoc cung can ho';
    END IF;
  END IF;

  IF p_thanh_toan IS NOT NULL THEN
    SELECT id_can_ho INTO v_can_ho_tt
    FROM THANH_TOAN WHERE id_thanh_toan = p_thanh_toan FOR SHARE;

    IF v_can_ho_tt IS NULL OR v_can_ho_tt <> v_can_ho THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Minh chung va thanh toan phai thuoc cung can ho';
    END IF;
  END IF;
END$$

CREATE TRIGGER bi_minh_chung
BEFORE INSERT ON MINH_CHUNG
FOR EACH ROW
BEGIN
  CALL sp_kt_minh_chung(NEW.id_khoan_nop, NEW.id_can_ho, NEW.id_thanh_toan);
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
    OR NOT (NEW.id_khoan_nop <=> OLD.id_khoan_nop)
    OR NEW.id_can_ho <> OLD.id_can_ho
    OR NEW.id_nguoi_gui <> OLD.id_nguoi_gui THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Khong doi dinh danh hoac chu the cua minh chung';
  END IF;

  CALL sp_kt_minh_chung(NEW.id_khoan_nop, NEW.id_can_ho, NEW.id_thanh_toan);
END$$

DELIMITER ;
