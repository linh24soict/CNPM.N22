-- New price configurations support rounding to one dong or one thousand dong.
-- Keep legacy values in the database for existing immutable configurations.

ALTER TABLE CAU_HINH_PHI
  ADD CONSTRAINT ck_cau_hinh_quy_tac_lam_tron
  CHECK (quy_tac_lam_tron IN ('LAM_TRON_DONG', 'LAM_TRON_NGHIN', 'DONG',
                              'LAM_TRON_2_SO', 'HAI_SO_THAP_PHAN'));

DROP FUNCTION IF EXISTS fn_tien_gui_xe;

DELIMITER $$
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

  IF p_lam_tron = 'LAM_TRON_NGHIN' THEN
    RETURN ROUND(p_so_xe * p_don_gia, -3);
  END IF;

  IF p_lam_tron IN ('LAM_TRON_2_SO', 'HAI_SO_THAP_PHAN') THEN
    RETURN ROUND(p_so_xe * p_don_gia, 2);
  END IF;

  SIGNAL SQLSTATE '45000'
    SET MESSAGE_TEXT = 'Quy tac lam tron phi gui xe phai la LAM_TRON_DONG hoac LAM_TRON_NGHIN';
END$$
DELIMITER ;
