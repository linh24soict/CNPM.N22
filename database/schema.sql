-- BLUEMOON / MySQL >= 8.0.16 / Nhieu toa nha, so tang luu truc tiep tai CAN_HO.
-- Cai moi tren database rong; Execute Script co ho tro DELIMITER.
-- Nhom gui xe: khai bao LOAI_KHOAN_THU -> LOAI_XE -> PHUONG_TIEN -> DANG_KY_GUI_XE.
-- Dang ky theo [tu_ngay, den_ngay); phi thang lay so xe con hieu luc vao ngay dau ky.
-- Goi doc lap CALL sp_lap_phi_gui_xe(id_can_ho,id_ky_thu,id_loai_xe).
-- Cac thao tac doi soat khac can transaction va retry khi MySQL bao deadlock 1213.
-- SO_LUONG / THANG; lam tron: LAM_TRON_DONG hoac LAM_TRON_2_SO.
CREATE DATABASE IF NOT EXISTS bluemoon
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE bluemoon;

-- ---------- Nhom: Can ho / Cu tru ----------
-- Mot toa nha co nhieu can ho; tao toa nha truoc khi tao can ho.
CREATE TABLE TOA_NHA (
  id_toa      BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_toa      VARCHAR(20) NOT NULL UNIQUE,
  ten_toa     VARCHAR(100) NOT NULL,
  dia_chi     VARCHAR(255) NULL,
  trang_thai  VARCHAR(30) NOT NULL DEFAULT 'DANG_HOAT_DONG',
  CONSTRAINT ck_toa_nha_ma CHECK (CHAR_LENGTH(TRIM(ma_toa)) > 0),
  CONSTRAINT ck_toa_nha_ten CHECK (CHAR_LENGTH(TRIM(ten_toa)) > 0),
  CONSTRAINT ck_toa_nha_trang_thai CHECK (trang_thai IN
    ('CHUA_HOAT_DONG','DANG_HOAT_DONG','TAM_NGUNG','NGUNG_HOAT_DONG'))
) ENGINE=InnoDB;

CREATE TABLE CAN_HO (
  id_can_ho   BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_toa      BIGINT NOT NULL,
  ma_can_ho   VARCHAR(30) NOT NULL,
  dien_tich   DECIMAL(10,2) NOT NULL,
  trang_thai  VARCHAR(30) NOT NULL,
  so_tang     INT NOT NULL,
  CONSTRAINT uq_can_ho_toa_ma UNIQUE (id_toa, ma_can_ho),
  CONSTRAINT fk_can_ho_toa FOREIGN KEY (id_toa) REFERENCES TOA_NHA(id_toa),
  CONSTRAINT ck_can_ho_dien_tich CHECK (dien_tich > 0)
) ENGINE=InnoDB;

CREATE TABLE CA_NHAN (
  id_ca_nhan    BIGINT AUTO_INCREMENT PRIMARY KEY,
  ho_ten        VARCHAR(120) NOT NULL,
  ngay_sinh     DATE NULL,
  so_dinh_danh  VARCHAR(25) NULL UNIQUE,
  dien_thoai    VARCHAR(20) NULL,
  email         VARCHAR(150) NULL,
  CONSTRAINT uq_ca_nhan_email UNIQUE (email)
) ENGINE=InnoDB;

CREATE TABLE HO_GIA_DINH (
  id_ho       BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_can_ho   BIGINT NOT NULL,
  ma_ho       VARCHAR(30) NOT NULL UNIQUE,
  tu_ngay     DATE NOT NULL,
  den_ngay    DATE NULL,
  CONSTRAINT fk_ho_can_ho FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT ck_ho_ngay CHECK (den_ngay IS NULL OR den_ngay > tu_ngay)
) ENGINE=InnoDB;

CREATE TABLE THANH_VIEN_HO (
  id_thanh_vien       BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_ho               BIGINT NOT NULL,
  id_ca_nhan          BIGINT NOT NULL,
  quan_he_voi_chu_ho  VARCHAR(40) NOT NULL,
  la_chu_ho           BOOLEAN NOT NULL,
  tu_ngay             DATE NOT NULL,
  den_ngay            DATE NULL,
  CONSTRAINT uq_thanh_vien UNIQUE (id_ho, id_ca_nhan, tu_ngay),
  CONSTRAINT fk_tv_ho      FOREIGN KEY (id_ho)      REFERENCES HO_GIA_DINH(id_ho),
  CONSTRAINT fk_tv_ca_nhan FOREIGN KEY (id_ca_nhan) REFERENCES CA_NHAN(id_ca_nhan),
  CONSTRAINT ck_tv_ngay CHECK (den_ngay IS NULL OR den_ngay > tu_ngay),
  CONSTRAINT ck_tv_chu_ho CHECK (la_chu_ho IN (0,1))
) ENGINE=InnoDB;

CREATE TABLE SO_HUU_CAN_HO (
  id_so_huu   BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_can_ho   BIGINT NOT NULL,
  id_ca_nhan  BIGINT NOT NULL,
  tu_ngay     DATE NOT NULL,
  den_ngay    DATE NULL,
  CONSTRAINT uq_so_huu UNIQUE (id_can_ho, id_ca_nhan, tu_ngay),
  CONSTRAINT fk_sh_can_ho  FOREIGN KEY (id_can_ho)  REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT fk_sh_ca_nhan FOREIGN KEY (id_ca_nhan) REFERENCES CA_NHAN(id_ca_nhan),
  CONSTRAINT ck_so_huu_ngay CHECK (den_ngay IS NULL OR den_ngay > tu_ngay)
) ENGINE=InnoDB;

-- ---------- Nhom: Tai khoan / Phan quyen ----------
CREATE TABLE TAI_KHOAN (
  id_tai_khoan  BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_ca_nhan    BIGINT NULL UNIQUE,
  ten_dang_nhap VARCHAR(100) NOT NULL UNIQUE,
  mat_khau_bam  VARCHAR(255) NOT NULL,
  so_lan_dang_nhap_sai INT NOT NULL DEFAULT 0,
  trang_thai    VARCHAR(30) NOT NULL,
  tao_luc       DATETIME NOT NULL,
  CONSTRAINT fk_tk_ca_nhan FOREIGN KEY (id_ca_nhan) REFERENCES CA_NHAN(id_ca_nhan)
) ENGINE=InnoDB;

CREATE TABLE VAI_TRO (
  id_vai_tro   BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_vai_tro   VARCHAR(30) NOT NULL UNIQUE,
  ten_vai_tro  VARCHAR(80) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE TAI_KHOAN_VAI_TRO (
  id_tai_khoan BIGINT NOT NULL,
  id_vai_tro   BIGINT NOT NULL,
  PRIMARY KEY (id_tai_khoan, id_vai_tro),
  CONSTRAINT fk_tkvt_tk FOREIGN KEY (id_tai_khoan) REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT fk_tkvt_vt FOREIGN KEY (id_vai_tro)   REFERENCES VAI_TRO(id_vai_tro)
) ENGINE=InnoDB;

CREATE TABLE QUYEN_CAN_HO (
  id_tai_khoan BIGINT NOT NULL,
  id_can_ho    BIGINT NOT NULL,
  cap_luc      DATETIME NOT NULL,
  thu_hoi_luc  DATETIME NULL,
  PRIMARY KEY (id_tai_khoan, id_can_ho),
  CONSTRAINT fk_qch_tk FOREIGN KEY (id_tai_khoan) REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT fk_qch_ch FOREIGN KEY (id_can_ho)    REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT ck_quyen_thoi_gian CHECK (thu_hoi_luc IS NULL OR thu_hoi_luc >= cap_luc)
) ENGINE=InnoDB;

CREATE TABLE NHAT_KY_HE_THONG (
  id_nhat_ky     BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_tai_khoan   BIGINT NULL,
  hanh_dong      VARCHAR(60) NOT NULL,
  loai_doi_tuong VARCHAR(60) NOT NULL,
  ma_doi_tuong   VARCHAR(64) NOT NULL,
  du_lieu_truoc  JSON NULL,
  du_lieu_sau    JSON NULL,
  thoi_diem      DATETIME NOT NULL,
  CONSTRAINT fk_nk_tk FOREIGN KEY (id_tai_khoan) REFERENCES TAI_KHOAN(id_tai_khoan)
) ENGINE=InnoDB;

CREATE TABLE BIEN_DONG_CU_TRU (
  id_bien_dong       BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_thanh_vien      BIGINT NOT NULL,
  id_nguoi_ghi_nhan  BIGINT NOT NULL,
  loai_bien_dong     VARCHAR(30) NOT NULL,
  ngay_hieu_luc      DATETIME NOT NULL,
  noi_dung_thay_doi  JSON NOT NULL,
  ghi_nhan_luc       DATETIME NOT NULL,
  CONSTRAINT fk_bd_tv FOREIGN KEY (id_thanh_vien)     REFERENCES THANH_VIEN_HO(id_thanh_vien),
  CONSTRAINT fk_bd_tk FOREIGN KEY (id_nguoi_ghi_nhan) REFERENCES TAI_KHOAN(id_tai_khoan)
) ENGINE=InnoDB;

-- ---------- Nhom: Khoan thu / Phi ----------
CREATE TABLE LOAI_KHOAN_THU (
  id_loai_thu     BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_loai         VARCHAR(30)  NOT NULL UNIQUE,
  ten_loai        VARCHAR(120) NOT NULL,
  nhom_khoan_thu  VARCHAR(30)  NOT NULL,
  mo_ta           TEXT NULL
) ENGINE=InnoDB;

CREATE TABLE CAU_HINH_PHI (
  id_cau_hinh       BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_loai_thu       BIGINT NOT NULL,
  phien_ban         INT NOT NULL,
  don_gia           DECIMAL(14,2) NOT NULL,
  cach_tinh         VARCHAR(30) NOT NULL,
  chu_ky            VARCHAR(30) NOT NULL,
  quy_tac_lam_tron  VARCHAR(100) NOT NULL,
  tu_ngay           DATE NOT NULL,
  den_ngay          DATE NULL,
  CONSTRAINT uq_cau_hinh UNIQUE (id_loai_thu, phien_ban),
  CONSTRAINT fk_chp_loai FOREIGN KEY (id_loai_thu) REFERENCES LOAI_KHOAN_THU(id_loai_thu),
  CONSTRAINT ck_cau_hinh_ngay CHECK (den_ngay IS NULL OR den_ngay > tu_ngay),
  CONSTRAINT ck_cau_hinh_don_gia CHECK (don_gia >= 0),
  CONSTRAINT ck_cau_hinh_phien_ban CHECK (phien_ban > 0)
) ENGINE=InnoDB;

CREATE TABLE AP_DUNG_PHI (
  id_ap_dung   BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_cau_hinh  BIGINT NOT NULL,
  id_can_ho    BIGINT NOT NULL,
  tu_ngay      DATE NOT NULL,
  den_ngay     DATE NULL,
  CONSTRAINT uq_ap_dung UNIQUE (id_cau_hinh, id_can_ho, tu_ngay),
  CONSTRAINT fk_adp_ch  FOREIGN KEY (id_cau_hinh) REFERENCES CAU_HINH_PHI(id_cau_hinh),
  CONSTRAINT fk_adp_cah FOREIGN KEY (id_can_ho)   REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT ck_ap_dung_ngay CHECK (den_ngay IS NULL OR den_ngay > tu_ngay)
) ENGINE=InnoDB;

CREATE TABLE KY_THU (
  id_ky_thu   BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_ky       VARCHAR(30)  NOT NULL UNIQUE,
  ten_ky      VARCHAR(100) NOT NULL,
  tu_ngay     DATE NOT NULL,
  den_ngay    DATE NOT NULL,
  han_nop     DATE NOT NULL,
  loai_ky     VARCHAR(20) NOT NULL DEFAULT 'DINH_KY',
  trang_thai  VARCHAR(30) NOT NULL,
  chot_luc    DATETIME NULL,
  CONSTRAINT ck_ky_ngay CHECK (den_ngay > tu_ngay AND han_nop >= tu_ngay),
  CONSTRAINT ck_ky_loai CHECK (loai_ky IN ('DINH_KY','TU_NGUYEN')),
  CONSTRAINT ck_ky_chot CHECK (UPPER(trang_thai) NOT IN ('DA_CHOT','CHOT','DONG') OR chot_luc IS NOT NULL)
) ENGINE=InnoDB;

CREATE TABLE KHOAN_PHAI_NOP (
  id_khoan_nop     BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_ap_dung       BIGINT NOT NULL,
  id_ky_thu        BIGINT NOT NULL,
  so_luong_chot    DECIMAL(12,3) NOT NULL,
  don_gia_chot     DECIMAL(14,2) NOT NULL,
  so_tien          DECIMAL(14,2) NOT NULL,
  nhom_thu_chot    VARCHAR(30) NOT NULL,
  can_cu_tinh_chot JSON NOT NULL,
  CONSTRAINT uq_khoan_nop UNIQUE (id_ap_dung, id_ky_thu),
  CONSTRAINT fk_kpn_adp FOREIGN KEY (id_ap_dung) REFERENCES AP_DUNG_PHI(id_ap_dung),
  CONSTRAINT fk_kpn_ky  FOREIGN KEY (id_ky_thu)  REFERENCES KY_THU(id_ky_thu),
  CONSTRAINT ck_khoan_nop_so CHECK (so_luong_chot >= 0 AND don_gia_chot >= 0 AND so_tien >= 0)
) ENGINE=InnoDB;

-- Each voluntary fundraising drive is a one-off fee type and collection period.
-- Only registered contributions create KHOAN_PHAI_NOP rows, so non-participants
-- are never treated as debtors.
CREATE TABLE DOT_VAN_DONG_TU_NGUYEN (
  id_dot BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_dot VARCHAR(30) NOT NULL UNIQUE,
  id_loai_thu BIGINT NOT NULL UNIQUE,
  id_cau_hinh BIGINT NOT NULL UNIQUE,
  id_ky_thu BIGINT NOT NULL UNIQUE,
  tieu_de VARCHAR(150) NOT NULL,
  noi_dung TEXT NULL,
  tao_boi BIGINT NOT NULL,
  tao_luc DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  trang_thai VARCHAR(30) NOT NULL DEFAULT 'DANG_MO',
  CONSTRAINT fk_dvdt_loai FOREIGN KEY (id_loai_thu) REFERENCES LOAI_KHOAN_THU(id_loai_thu),
  CONSTRAINT fk_dvdt_cauhinh FOREIGN KEY (id_cau_hinh) REFERENCES CAU_HINH_PHI(id_cau_hinh),
  CONSTRAINT fk_dvdt_ky FOREIGN KEY (id_ky_thu) REFERENCES KY_THU(id_ky_thu),
  CONSTRAINT fk_dvdt_taoboi FOREIGN KEY (tao_boi) REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT ck_dvdt_trangthai CHECK (trang_thai IN ('DANG_MO','DA_DONG'))
) ENGINE=InnoDB;

CREATE TABLE DANG_KY_DONG_GOP_TU_NGUYEN (
  id_dang_ky BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_dot BIGINT NOT NULL,
  id_can_ho BIGINT NOT NULL,
  id_tai_khoan BIGINT NOT NULL,
  id_ap_dung BIGINT NOT NULL UNIQUE,
  id_khoan_nop BIGINT NOT NULL UNIQUE,
  so_tien DECIMAL(14,2) NOT NULL,
  nguon_dang_ky VARCHAR(20) NOT NULL,
  dang_ky_luc DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_dvdt_canho UNIQUE (id_dot, id_can_ho),
  CONSTRAINT fk_dvdt_dk_dot FOREIGN KEY (id_dot) REFERENCES DOT_VAN_DONG_TU_NGUYEN(id_dot),
  CONSTRAINT fk_dvdt_dk_canho FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT fk_dvdt_dk_tk FOREIGN KEY (id_tai_khoan) REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT fk_dvdt_dk_apdung FOREIGN KEY (id_ap_dung) REFERENCES AP_DUNG_PHI(id_ap_dung),
  CONSTRAINT fk_dvdt_dk_kpn FOREIGN KEY (id_khoan_nop) REFERENCES KHOAN_PHAI_NOP(id_khoan_nop),
  CONSTRAINT ck_dvdt_dk_tien CHECK (so_tien > 0),
  CONSTRAINT ck_dvdt_dk_nguon CHECK (nguon_dang_ky IN ('CU_DAN','NHAN_VIEN'))
) ENGINE=InnoDB;

-- ---------- Nhom: Thanh toan ----------
CREATE TABLE THANH_TOAN (
  id_thanh_toan       BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_can_ho           BIGINT NOT NULL,
  id_nguoi_xac_nhan   BIGINT NOT NULL,
  nguon_giao_dich     VARCHAR(80) NOT NULL,
  ma_giao_dich_ngoai  VARCHAR(120) NULL,
  so_tien_thuc_nhan   DECIMAL(14,2) NOT NULL,
  nhan_luc            DATETIME NOT NULL,
  xac_nhan_luc        DATETIME NOT NULL,
  CONSTRAINT uq_giao_dich UNIQUE (nguon_giao_dich, ma_giao_dich_ngoai),
  CONSTRAINT fk_tt_ch FOREIGN KEY (id_can_ho)         REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT fk_tt_tk FOREIGN KEY (id_nguoi_xac_nhan) REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT ck_thanh_toan_tien CHECK (so_tien_thuc_nhan > 0),
  CONSTRAINT ck_thanh_toan_luc CHECK (xac_nhan_luc >= nhan_luc),
  CONSTRAINT ck_thanh_toan_nguon CHECK (CHAR_LENGTH(TRIM(nguon_giao_dich)) > 0),
  CONSTRAINT ck_thanh_toan_ma CHECK (ma_giao_dich_ngoai IS NULL OR CHAR_LENGTH(TRIM(ma_giao_dich_ngoai)) > 0)
) ENGINE=InnoDB;

CREATE TABLE MINH_CHUNG (
  id_minh_chung       BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_khoan_nop        BIGINT NOT NULL,
  id_nguoi_gui        BIGINT NOT NULL,
  id_thanh_toan       BIGINT NULL,
  thong_tin_giao_dich VARCHAR(255) NULL,
  duong_dan_tep       VARCHAR(500) NULL,
  so_tien_khai_bao    DECIMAL(14,2) NULL,
  trang_thai          VARCHAR(30) NOT NULL,
  gui_luc             DATETIME NOT NULL,
  CONSTRAINT fk_mc_kpn FOREIGN KEY (id_khoan_nop)  REFERENCES KHOAN_PHAI_NOP(id_khoan_nop),
  CONSTRAINT fk_mc_tk  FOREIGN KEY (id_nguoi_gui)  REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT fk_mc_tt  FOREIGN KEY (id_thanh_toan) REFERENCES THANH_TOAN(id_thanh_toan),
  CONSTRAINT ck_minh_chung_noi_dung CHECK (NULLIF(TRIM(thong_tin_giao_dich),'') IS NOT NULL OR NULLIF(TRIM(duong_dan_tep),'') IS NOT NULL),
  CONSTRAINT ck_minh_chung_tien CHECK (so_tien_khai_bao IS NULL OR so_tien_khai_bao > 0),
  CONSTRAINT ck_minh_chung_trang_thai CHECK (trang_thai IN ('CHO_DOI_SOAT','DA_CHAP_NHAN','BI_TU_CHOI')),
  CONSTRAINT ck_minh_chung_doi_soat CHECK ((trang_thai = 'DA_CHAP_NHAN') = (id_thanh_toan IS NOT NULL))
) ENGINE=InnoDB;

CREATE TABLE PHAN_BO_THANH_TOAN (
  id_thanh_toan  BIGINT NOT NULL,
  id_khoan_nop   BIGINT NOT NULL,
  so_tien_phan_bo DECIMAL(14,2) NOT NULL,
  PRIMARY KEY (id_thanh_toan, id_khoan_nop),
  CONSTRAINT fk_pb_tt  FOREIGN KEY (id_thanh_toan) REFERENCES THANH_TOAN(id_thanh_toan),
  CONSTRAINT fk_pb_kpn FOREIGN KEY (id_khoan_nop)  REFERENCES KHOAN_PHAI_NOP(id_khoan_nop),
  CONSTRAINT ck_phan_bo_tien CHECK (so_tien_phan_bo > 0)
) ENGINE=InnoDB;

CREATE TABLE BIEN_NHAN (
  id_bien_nhan   BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_thanh_toan  BIGINT NOT NULL UNIQUE,
  so_bien_nhan   VARCHAR(40) NOT NULL UNIQUE,
  duong_dan_tep  VARCHAR(500) NOT NULL,
  phat_hanh_luc  DATETIME NOT NULL,
  CONSTRAINT fk_bn_tt FOREIGN KEY (id_thanh_toan) REFERENCES THANH_TOAN(id_thanh_toan),
  CONSTRAINT ck_bien_nhan_tep CHECK (CHAR_LENGTH(TRIM(duong_dan_tep)) > 0),
  CONSTRAINT ck_bien_nhan_so CHECK (CHAR_LENGTH(TRIM(so_bien_nhan)) > 0)
) ENGINE=InnoDB;

-- ---------- Nhom: Thong bao ----------
CREATE TABLE THONG_BAO (
  id_thong_bao   BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_ky_thu      BIGINT NOT NULL,
  id_nguoi_tao   BIGINT NOT NULL,
  loai_thong_bao VARCHAR(30)  NOT NULL,
  tieu_de        VARCHAR(180) NOT NULL,
  noi_dung       TEXT NOT NULL,
  tao_luc        DATETIME NOT NULL,
  CONSTRAINT fk_tb_ky FOREIGN KEY (id_ky_thu)    REFERENCES KY_THU(id_ky_thu),
  CONSTRAINT fk_tb_tk FOREIGN KEY (id_nguoi_tao) REFERENCES TAI_KHOAN(id_tai_khoan)
) ENGINE=InnoDB;

CREATE TABLE GUI_THONG_BAO (
  id_luot_gui     BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_thong_bao    BIGINT NOT NULL,
  id_can_ho       BIGINT NOT NULL,
  id_nguoi_nhan   BIGINT NULL,
  kenh_gui        VARCHAR(30)  NOT NULL,
  dia_chi_nhan    VARCHAR(180) NOT NULL,
  trang_thai_gui  VARCHAR(30)  NOT NULL,
  gui_luc         DATETIME NULL,
  CONSTRAINT uq_gui_tb UNIQUE (id_thong_bao, id_can_ho, kenh_gui, dia_chi_nhan),
  CONSTRAINT fk_gtb_tb FOREIGN KEY (id_thong_bao)  REFERENCES THONG_BAO(id_thong_bao),
  CONSTRAINT fk_gtb_ch FOREIGN KEY (id_can_ho)     REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT fk_gtb_tk FOREIGN KEY (id_nguoi_nhan) REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT ck_gui_thong_bao_dich CHECK (CHAR_LENGTH(TRIM(dia_chi_nhan)) > 0 AND CHAR_LENGTH(TRIM(kenh_gui)) > 0)
) ENGINE=InnoDB;


-- ---------- Chi muc cho khoang hieu luc va doi soat ----------
CREATE INDEX ix_tv_ca_nhan_ngay ON THANH_VIEN_HO (id_ca_nhan, tu_ngay, den_ngay);
CREATE INDEX ix_tv_chu_ho_ngay ON THANH_VIEN_HO (id_ho, la_chu_ho, tu_ngay, den_ngay);
CREATE INDEX ix_ap_dung_can_ho_ngay ON AP_DUNG_PHI (id_can_ho, tu_ngay, den_ngay);
CREATE INDEX ix_phan_bo_khoan ON PHAN_BO_THANH_TOAN (id_khoan_nop, so_tien_phan_bo);

-- ---------- Kiem tra lien bang; moi truy van tra ve bien, khong tra result set ----------
DELIMITER $$
CREATE PROCEDURE sp_kt_so_huu(IN p_id BIGINT, IN p_can_ho BIGINT, IN p_ca_nhan BIGINT, IN p_tu DATE, IN p_den DATE)
BEGIN
DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_n BIGINT;
  SELECT id_can_ho INTO v_id FROM CAN_HO WHERE id_can_ho=p_can_ho FOR UPDATE;
  IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Can ho khong ton tai'; END IF;
  SELECT COUNT(*) INTO v_n FROM SO_HUU_CAN_HO
  WHERE id_can_ho=p_can_ho AND id_ca_nhan=p_ca_nhan AND id_so_huu<>p_id
    AND tu_ngay<COALESCE(p_den,'9999-12-31') AND p_tu<COALESCE(den_ngay,'9999-12-31') FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Trung khoang so huu cua cung ca nhan va can ho'; END IF;
END$$

CREATE PROCEDURE sp_kt_thanh_vien(IN p_id BIGINT, IN p_ho BIGINT, IN p_ca_nhan BIGINT, IN p_chu_ho BOOLEAN, IN p_tu DATE, IN p_den DATE)
BEGIN
DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_tu DATE;
  DECLARE v_den DATE;
  DECLARE v_n BIGINT;
  SELECT id_ca_nhan INTO v_id FROM CA_NHAN WHERE id_ca_nhan=p_ca_nhan FOR UPDATE;
  IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ca nhan khong ton tai'; END IF;
  SET v_id=NULL;
  SELECT id_ho,tu_ngay,den_ngay INTO v_id,v_tu,v_den FROM HO_GIA_DINH WHERE id_ho=p_ho FOR UPDATE;
  IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ho gia dinh khong ton tai'; END IF;
  IF p_tu<v_tu OR (v_den IS NOT NULL AND (p_den IS NULL OR p_den>v_den)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Thoi gian thanh vien phai nam trong thoi gian cu tru cua ho';
  END IF;
  SELECT COUNT(*) INTO v_n FROM THANH_VIEN_HO WHERE id_ca_nhan=p_ca_nhan AND id_thanh_vien<>p_id
    AND tu_ngay<COALESCE(p_den,'9999-12-31') AND p_tu<COALESCE(den_ngay,'9999-12-31') FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Mot ca nhan khong duoc cu tru chong lan o nhieu ban ghi'; END IF;
  IF p_chu_ho=1 THEN
    SELECT COUNT(*) INTO v_n FROM THANH_VIEN_HO WHERE id_ho=p_ho AND la_chu_ho=1 AND id_thanh_vien<>p_id
      AND tu_ngay<COALESCE(p_den,'9999-12-31') AND p_tu<COALESCE(den_ngay,'9999-12-31') FOR SHARE;
    IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Mot ho khong duoc co hai chu ho cung hieu luc'; END IF;
  END IF;
END$$

CREATE PROCEDURE sp_kt_ap_dung(IN p_id BIGINT, IN p_can_ho BIGINT, IN p_cau_hinh BIGINT, IN p_tu DATE, IN p_den DATE)
BEGIN
DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_loai BIGINT;
  DECLARE v_tu DATE;
  DECLARE v_den DATE;
  DECLARE v_n BIGINT;
  SELECT id_can_ho INTO v_id FROM CAN_HO WHERE id_can_ho=p_can_ho FOR UPDATE;
  IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Can ho khong ton tai'; END IF;
  SET v_id=NULL;
  SELECT id_cau_hinh,id_loai_thu,tu_ngay,den_ngay INTO v_id,v_loai,v_tu,v_den
  FROM CAU_HINH_PHI WHERE id_cau_hinh=p_cau_hinh FOR SHARE;
  IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cau hinh phi khong ton tai'; END IF;
  IF p_tu<v_tu OR (v_den IS NOT NULL AND (p_den IS NULL OR p_den>v_den)) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khoang ap dung phai nam trong hieu luc cau hinh phi';
  END IF;
  SELECT COUNT(*) INTO v_n FROM AP_DUNG_PHI a JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
  WHERE a.id_can_ho=p_can_ho AND c.id_loai_thu=v_loai AND a.id_ap_dung<>p_id
    AND a.tu_ngay<COALESCE(p_den,'9999-12-31') AND p_tu<COALESCE(a.den_ngay,'9999-12-31') FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chong lan ap dung cung loai phi tren mot can ho'; END IF;
  SELECT COUNT(*) INTO v_n FROM KHOAN_PHAI_NOP k JOIN KY_THU y ON y.id_ky_thu=k.id_ky_thu
  WHERE k.id_ap_dung=p_id AND (y.tu_ngay<p_tu OR (p_den IS NOT NULL AND y.tu_ngay>=p_den)) FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Doi hieu luc lam mat can cu cua khoan da lap'; END IF;
END$$

CREATE PROCEDURE sp_kt_khoan_nop(IN p_id BIGINT, IN p_ap_dung BIGINT, IN p_ky BIGINT)
BEGIN
DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_can_ho BIGINT;
  DECLARE v_loai BIGINT;
  DECLARE v_tu DATE;
  DECLARE v_den DATE;
  DECLARE v_ngay_ky DATE;
  DECLARE v_chot DATETIME;
  DECLARE v_n BIGINT;
  SELECT a.id_ap_dung,a.id_can_ho,c.id_loai_thu,a.tu_ngay,a.den_ngay
    INTO v_id,v_can_ho,v_loai,v_tu,v_den FROM AP_DUNG_PHI a
    JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh WHERE a.id_ap_dung=p_ap_dung FOR SHARE;
  IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ap dung phi khong ton tai'; END IF;
  SELECT id_can_ho INTO v_id FROM CAN_HO WHERE id_can_ho=v_can_ho FOR UPDATE;
  SET v_id=NULL;
  SELECT id_ky_thu,tu_ngay,chot_luc INTO v_id,v_ngay_ky,v_chot FROM KY_THU WHERE id_ky_thu=p_ky FOR UPDATE;
  IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ky thu khong ton tai'; END IF;
  IF v_chot IS NOT NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong duoc them sua khoan thu cua ky da chot'; END IF;
  IF v_ngay_ky<v_tu OR (v_den IS NOT NULL AND v_ngay_ky>=v_den) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ap dung phi khong co hieu luc tai ngay bat dau ky';
  END IF;
  SELECT COUNT(*) INTO v_n FROM KHOAN_PHAI_NOP k JOIN AP_DUNG_PHI a ON a.id_ap_dung=k.id_ap_dung
    JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
  WHERE k.id_ky_thu=p_ky AND a.id_can_ho=v_can_ho AND c.id_loai_thu=v_loai AND k.id_khoan_nop<>p_id FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Trung can ho ky thu loai phi ke ca khac phien ban'; END IF;
END$$

CREATE PROCEDURE sp_kt_minh_chung(IN p_khoan BIGINT, IN p_thanh_toan BIGINT)
BEGIN
DECLARE v_can_ho BIGINT DEFAULT NULL;
  DECLARE v_can_ho_tt BIGINT DEFAULT NULL;
  SELECT a.id_can_ho INTO v_can_ho FROM KHOAN_PHAI_NOP k JOIN AP_DUNG_PHI a ON a.id_ap_dung=k.id_ap_dung
    WHERE k.id_khoan_nop=p_khoan FOR SHARE;
  IF v_can_ho IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khoan phai nop khong ton tai'; END IF;
  IF p_thanh_toan IS NOT NULL THEN
    SELECT id_can_ho INTO v_can_ho_tt FROM THANH_TOAN WHERE id_thanh_toan=p_thanh_toan FOR SHARE;
    IF v_can_ho_tt IS NULL OR v_can_ho_tt<>v_can_ho THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Minh chung va thanh toan phai thuoc cung can ho'; END IF;
  END IF;
END$$

CREATE TRIGGER bi_so_huu BEFORE INSERT ON SO_HUU_CAN_HO
FOR EACH ROW
BEGIN
CALL sp_kt_so_huu(0,NEW.id_can_ho,NEW.id_ca_nhan,NEW.tu_ngay,NEW.den_ngay);
END$$

CREATE TRIGGER bu_so_huu BEFORE UPDATE ON SO_HUU_CAN_HO
FOR EACH ROW
BEGIN
IF NEW.id_so_huu<>OLD.id_so_huu OR NEW.id_can_ho<>OLD.id_can_ho OR NEW.id_ca_nhan<>OLD.id_ca_nhan THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong doi dinh danh so huu; ket thuc ban ghi cu va tao ban ghi moi'; END IF;
CALL sp_kt_so_huu(OLD.id_so_huu,NEW.id_can_ho,NEW.id_ca_nhan,NEW.tu_ngay,NEW.den_ngay);
END$$

CREATE TRIGGER bi_thanh_vien BEFORE INSERT ON THANH_VIEN_HO
FOR EACH ROW
BEGIN
CALL sp_kt_thanh_vien(0,NEW.id_ho,NEW.id_ca_nhan,NEW.la_chu_ho,NEW.tu_ngay,NEW.den_ngay);
END$$

CREATE TRIGGER bu_thanh_vien BEFORE UPDATE ON THANH_VIEN_HO
FOR EACH ROW
BEGIN
IF NEW.id_thanh_vien<>OLD.id_thanh_vien OR NEW.id_ho<>OLD.id_ho OR NEW.id_ca_nhan<>OLD.id_ca_nhan THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Chuyen ho phai ket thuc thanh vien cu va tao ban ghi moi'; END IF;
CALL sp_kt_thanh_vien(OLD.id_thanh_vien,NEW.id_ho,NEW.id_ca_nhan,NEW.la_chu_ho,NEW.tu_ngay,NEW.den_ngay);
END$$

CREATE TRIGGER bu_ho BEFORE UPDATE ON HO_GIA_DINH
FOR EACH ROW
BEGIN
DECLARE v_n BIGINT;
  IF NEW.id_ho<>OLD.id_ho OR NEW.id_can_ho<>OLD.id_can_ho THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong doi dinh danh ho hoac chuyen ho sang can ho khac'; END IF;
  SELECT COUNT(*) INTO v_n FROM THANH_VIEN_HO WHERE id_ho=OLD.id_ho
    AND (tu_ngay<NEW.tu_ngay OR (NEW.den_ngay IS NOT NULL AND (den_ngay IS NULL OR den_ngay>NEW.den_ngay))) FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Can ket thuc thanh vien truoc khi ket thuc thoi gian cu tru cua ho'; END IF;
END$$

CREATE TRIGGER bi_ap_dung BEFORE INSERT ON AP_DUNG_PHI
FOR EACH ROW
BEGIN
CALL sp_kt_ap_dung(0,NEW.id_can_ho,NEW.id_cau_hinh,NEW.tu_ngay,NEW.den_ngay);
END$$

CREATE TRIGGER bu_ap_dung BEFORE UPDATE ON AP_DUNG_PHI
FOR EACH ROW
BEGIN
IF NEW.id_ap_dung<>OLD.id_ap_dung OR NEW.id_can_ho<>OLD.id_can_ho OR NEW.id_cau_hinh<>OLD.id_cau_hinh THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong doi dinh danh ap dung phi; tao ban ghi moi'; END IF;
CALL sp_kt_ap_dung(OLD.id_ap_dung,NEW.id_can_ho,NEW.id_cau_hinh,NEW.tu_ngay,NEW.den_ngay);
END$$

CREATE TRIGGER bu_cau_hinh BEFORE UPDATE ON CAU_HINH_PHI
FOR EACH ROW
BEGIN
DECLARE v_n BIGINT;
  SELECT COUNT(*) INTO v_n FROM AP_DUNG_PHI WHERE id_cau_hinh=OLD.id_cau_hinh FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cau hinh da ap dung la bat bien; tao phien ban moi'; END IF;
END$$

CREATE TRIGGER bd_cau_hinh BEFORE DELETE ON CAU_HINH_PHI
FOR EACH ROW
BEGIN
DECLARE v_n BIGINT;
  SELECT COUNT(*) INTO v_n FROM AP_DUNG_PHI WHERE id_cau_hinh=OLD.id_cau_hinh FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Cau hinh da ap dung la bat bien; tao phien ban moi'; END IF;
END$$

CREATE TRIGGER bi_khoan_nop BEFORE INSERT ON KHOAN_PHAI_NOP
FOR EACH ROW
BEGIN
CALL sp_kt_khoan_nop(0,NEW.id_ap_dung,NEW.id_ky_thu);
END$$

CREATE TRIGGER bu_khoan_nop BEFORE UPDATE ON KHOAN_PHAI_NOP
FOR EACH ROW
BEGIN
DECLARE v_n BIGINT;
IF NEW.id_khoan_nop<>OLD.id_khoan_nop OR NEW.id_ap_dung<>OLD.id_ap_dung OR NEW.id_ky_thu<>OLD.id_ky_thu THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong doi dinh danh hoac nguon khoan phai nop'; END IF;
CALL sp_kt_khoan_nop(OLD.id_khoan_nop,NEW.id_ap_dung,NEW.id_ky_thu);
SELECT COUNT(*) INTO v_n FROM PHAN_BO_THANH_TOAN WHERE id_khoan_nop=OLD.id_khoan_nop FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khoan da nhan thanh toan khong duoc sua truc tiep'; END IF;
END$$

CREATE TRIGGER bd_khoan_nop BEFORE DELETE ON KHOAN_PHAI_NOP
FOR EACH ROW
BEGIN
DECLARE v_chot DATETIME;
  SELECT chot_luc INTO v_chot FROM KY_THU WHERE id_ky_thu=OLD.id_ky_thu FOR UPDATE;
  IF v_chot IS NOT NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong xoa khoan thu cua ky da chot'; END IF;
END$$

CREATE TRIGGER bu_ky_thu BEFORE UPDATE ON KY_THU
FOR EACH ROW
BEGIN
DECLARE v_n BIGINT;
  IF NEW.id_ky_thu<>OLD.id_ky_thu THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong doi ID ky thu'; END IF;
  IF OLD.chot_luc IS NOT NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ky da chot khong duoc sua hoac mo lai truc tiep'; END IF;
  IF NEW.tu_ngay<>OLD.tu_ngay OR NEW.den_ngay<>OLD.den_ngay THEN
    SELECT COUNT(*) INTO v_n FROM KHOAN_PHAI_NOP WHERE id_ky_thu=OLD.id_ky_thu FOR SHARE;
    IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong doi khoang ky thu sau khi da lap khoan phai nop'; END IF;
  END IF;
END$$

CREATE TRIGGER bd_ky_thu BEFORE DELETE ON KY_THU
FOR EACH ROW
BEGIN
IF OLD.chot_luc IS NOT NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong xoa ky da chot'; END IF;
END$$

CREATE TRIGGER bi_phan_bo BEFORE INSERT ON PHAN_BO_THANH_TOAN
FOR EACH ROW
BEGIN
DECLARE v_can_ho BIGINT DEFAULT NULL;
  DECLARE v_can_ho_khoan BIGINT DEFAULT NULL;
  DECLARE v_tien DECIMAL(14,2);
  DECLARE v_no DECIMAL(14,2);
  DECLARE v_da_phan_bo DECIMAL(24,2);
  SELECT id_can_ho,so_tien_thuc_nhan INTO v_can_ho,v_tien FROM THANH_TOAN
    WHERE id_thanh_toan=NEW.id_thanh_toan FOR UPDATE;
  IF v_can_ho IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Thanh toan chua ton tai'; END IF;
  SELECT a.id_can_ho,k.so_tien INTO v_can_ho_khoan,v_no FROM KHOAN_PHAI_NOP k
    JOIN AP_DUNG_PHI a ON a.id_ap_dung=k.id_ap_dung WHERE k.id_khoan_nop=NEW.id_khoan_nop FOR UPDATE;
  IF v_can_ho_khoan IS NULL OR v_can_ho_khoan<>v_can_ho THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong phan bo thanh toan sang can ho khac'; END IF;
  SELECT COALESCE(SUM(so_tien_phan_bo),0) INTO v_da_phan_bo FROM PHAN_BO_THANH_TOAN
    WHERE id_thanh_toan=NEW.id_thanh_toan FOR SHARE;
  IF v_da_phan_bo+NEW.so_tien_phan_bo>v_tien THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tong phan bo vuot so tien thuc nhan'; END IF;
  SELECT COALESCE(SUM(so_tien_phan_bo),0) INTO v_da_phan_bo FROM PHAN_BO_THANH_TOAN
    WHERE id_khoan_nop=NEW.id_khoan_nop FOR SHARE;
  IF v_da_phan_bo+NEW.so_tien_phan_bo>v_no THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Tong phan bo vuot so tien khoan phai nop'; END IF;
END$$

CREATE TRIGGER bi_minh_chung BEFORE INSERT ON MINH_CHUNG
FOR EACH ROW
BEGIN
CALL sp_kt_minh_chung(NEW.id_khoan_nop,NEW.id_thanh_toan);
END$$

CREATE TRIGGER bu_minh_chung BEFORE UPDATE ON MINH_CHUNG
FOR EACH ROW
BEGIN
IF OLD.id_thanh_toan IS NOT NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Minh chung da chap nhan khong duoc sua truc tiep'; END IF;
 IF NEW.id_minh_chung<>OLD.id_minh_chung OR NEW.id_khoan_nop<>OLD.id_khoan_nop OR NEW.id_nguoi_gui<>OLD.id_nguoi_gui THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong doi dinh danh hoac chu the cua minh chung'; END IF;
CALL sp_kt_minh_chung(NEW.id_khoan_nop,NEW.id_thanh_toan);
END$$

CREATE TRIGGER bd_minh_chung BEFORE DELETE ON MINH_CHUNG
FOR EACH ROW
BEGIN
IF OLD.id_thanh_toan IS NOT NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Khong xoa minh chung da chap nhan'; END IF;
END$$

CREATE TRIGGER bu_thanh_toan BEFORE UPDATE ON THANH_TOAN
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_thanh_toan BEFORE DELETE ON THANH_TOAN
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bu_phan_bo BEFORE UPDATE ON PHAN_BO_THANH_TOAN
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_phan_bo BEFORE DELETE ON PHAN_BO_THANH_TOAN
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bu_bien_nhan BEFORE UPDATE ON BIEN_NHAN
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_bien_nhan BEFORE DELETE ON BIEN_NHAN
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bu_nhat_ky BEFORE UPDATE ON NHAT_KY_HE_THONG
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_nhat_ky BEFORE DELETE ON NHAT_KY_HE_THONG
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bu_bien_dong BEFORE UPDATE ON BIEN_DONG_CU_TRU
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

CREATE TRIGGER bd_bien_dong BEFORE DELETE ON BIEN_DONG_CU_TRU
FOR EACH ROW
BEGIN
SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Ban ghi lich su da xac nhan khong duoc sua xoa truc tiep';
END$$

DELIMITER ;


-- ---------- Phuong tien va dang ky gui xe ----------
-- Mot loai xe gan mot loai khoan thu rieng (GUI_XE_MAY / GUI_O_TO...).
CREATE TABLE LOAI_XE (
  id_loai_xe BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_loai_xe VARCHAR(30) NOT NULL UNIQUE,
  ten_loai_xe VARCHAR(80) NOT NULL,
  id_loai_thu BIGINT NOT NULL UNIQUE,
  CONSTRAINT fk_loai_xe_khoan_thu FOREIGN KEY (id_loai_thu) REFERENCES LOAI_KHOAN_THU(id_loai_thu),
  CONSTRAINT ck_loai_xe_ma CHECK (CHAR_LENGTH(TRIM(ma_loai_xe))>0),
  CONSTRAINT ck_loai_xe_ten CHECK (CHAR_LENGTH(TRIM(ten_loai_xe))>0)
) ENGINE=InnoDB;

CREATE TABLE PHUONG_TIEN (
  id_phuong_tien BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_loai_xe BIGINT NOT NULL,
  bien_so VARCHAR(20) NOT NULL UNIQUE,
  mo_ta VARCHAR(255) NULL,
  CONSTRAINT fk_phuong_tien_loai FOREIGN KEY (id_loai_xe) REFERENCES LOAI_XE(id_loai_xe),
  CONSTRAINT ck_phuong_tien_bien_so CHECK (CHAR_LENGTH(bien_so) BETWEEN 4 AND 20)
) ENGINE=InnoDB;

CREATE TABLE DANG_KY_GUI_XE (
  id_dang_ky BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_can_ho BIGINT NOT NULL,
  id_phuong_tien BIGINT NOT NULL,
  tu_ngay DATE NOT NULL,
  den_ngay DATE NULL,
  CONSTRAINT uq_dang_ky_gui_xe UNIQUE (id_phuong_tien,tu_ngay),
  CONSTRAINT fk_dkgx_can_ho FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT fk_dkgx_phuong_tien FOREIGN KEY (id_phuong_tien) REFERENCES PHUONG_TIEN(id_phuong_tien),
  CONSTRAINT ck_dkgx_ngay CHECK (den_ngay IS NULL OR den_ngay>tu_ngay)
) ENGINE=InnoDB;
CREATE INDEX ix_dkgx_can_ho_ngay ON DANG_KY_GUI_XE(id_can_ho,tu_ngay,den_ngay);

DELIMITER $$
CREATE FUNCTION fn_tien_gui_xe(p_so_xe DECIMAL(12,3),p_don_gia DECIMAL(14,2),p_lam_tron VARCHAR(100))
RETURNS DECIMAL(14,2) DETERMINISTIC NO SQL
BEGIN
  IF p_lam_tron IN ('DONG','LAM_TRON_DONG') THEN RETURN ROUND(p_so_xe*p_don_gia,0); END IF;
  IF p_lam_tron IN ('HAI_SO_THAP_PHAN','LAM_TRON_2_SO') THEN RETURN ROUND(p_so_xe*p_don_gia,2); END IF;
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Phi gui xe can quy tac LAM_TRON_DONG hoac LAM_TRON_2_SO';
END$$

CREATE PROCEDURE sp_kt_dang_ky_gui_xe(IN p_id BIGINT,IN p_can_ho BIGINT,IN p_xe BIGINT,
  IN p_tu DATE,IN p_den DATE,IN p_tu_cu DATE,IN p_den_cu DATE)
BEGIN
  DECLARE v_id BIGINT DEFAULT NULL;
  DECLARE v_loai BIGINT;
  DECLARE v_loai_thu BIGINT;
  DECLARE v_n BIGINT;
  SELECT id_can_ho INTO v_id FROM CAN_HO WHERE id_can_ho=p_can_ho FOR UPDATE;
  IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Can ho khong ton tai'; END IF;
  SET v_id=NULL;
  SELECT id_phuong_tien,id_loai_xe INTO v_id,v_loai FROM PHUONG_TIEN WHERE id_phuong_tien=p_xe FOR UPDATE;
  IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Phuong tien khong ton tai'; END IF;
  SELECT id_loai_thu INTO v_loai_thu FROM LOAI_XE WHERE id_loai_xe=v_loai FOR SHARE;
  SELECT COUNT(*) INTO v_n FROM DANG_KY_GUI_XE
    WHERE id_phuong_tien=p_xe AND id_dang_ky<>p_id
      AND tu_ngay<COALESCE(p_den,'9999-12-31') AND p_tu<COALESCE(den_ngay,'9999-12-31') FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe da co dang ky gui trong khoang thoi gian nay'; END IF;
  SELECT COUNT(*) INTO v_n FROM KHOAN_PHAI_NOP k JOIN AP_DUNG_PHI a ON a.id_ap_dung=k.id_ap_dung
    JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh JOIN KY_THU y ON y.id_ky_thu=k.id_ky_thu
    WHERE a.id_can_ho=p_can_ho AND c.id_loai_thu=v_loai_thu
      AND ((y.tu_ngay>=p_tu AND (p_den IS NULL OR y.tu_ngay<p_den)) <>
        (p_id<>0 AND y.tu_ngay>=p_tu_cu AND (p_den_cu IS NULL OR y.tu_ngay<p_den_cu))) FOR SHARE;
  IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Thay doi dang ky se lam sai so xe cua ky da lap phi'; END IF;
END$$

CREATE TRIGGER bi_phuong_tien BEFORE INSERT ON PHUONG_TIEN FOR EACH ROW
BEGIN
  SET NEW.bien_so=UPPER(REPLACE(REPLACE(REPLACE(TRIM(NEW.bien_so),' ',''),'-',''),'.',''));
END$$
CREATE TRIGGER bu_phuong_tien BEFORE UPDATE ON PHUONG_TIEN FOR EACH ROW
BEGIN
  DECLARE v_n BIGINT;
  SET NEW.bien_so=UPPER(REPLACE(REPLACE(REPLACE(TRIM(NEW.bien_so),' ',''),'-',''),'.',''));
  IF NEW.id_phuong_tien<>OLD.id_phuong_tien OR NEW.id_loai_xe<>OLD.id_loai_xe OR NEW.bien_so<>OLD.bien_so THEN
    SELECT COUNT(*) INTO v_n FROM DANG_KY_GUI_XE WHERE id_phuong_tien=OLD.id_phuong_tien FOR SHARE;
    IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Xe da dang ky khong duoc doi dinh danh bien so hoac loai xe'; END IF;
  END IF;
END$$
CREATE TRIGGER bu_loai_xe BEFORE UPDATE ON LOAI_XE FOR EACH ROW
BEGIN
  DECLARE v_n BIGINT;
  IF NEW.id_loai_xe<>OLD.id_loai_xe OR NEW.id_loai_thu<>OLD.id_loai_thu THEN
    SELECT COUNT(*) INTO v_n FROM PHUONG_TIEN WHERE id_loai_xe=OLD.id_loai_xe FOR SHARE;
    IF v_n>0 THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Loai xe da su dung khong duoc doi lien ket khoan thu'; END IF;
  END IF;
END$$
CREATE TRIGGER bi_dang_ky_gui_xe BEFORE INSERT ON DANG_KY_GUI_XE FOR EACH ROW
BEGIN
  CALL sp_kt_dang_ky_gui_xe(0,NEW.id_can_ho,NEW.id_phuong_tien,NEW.tu_ngay,NEW.den_ngay,NULL,NULL);
END$$
CREATE TRIGGER bu_dang_ky_gui_xe BEFORE UPDATE ON DANG_KY_GUI_XE FOR EACH ROW
BEGIN
  IF NEW.id_dang_ky<>OLD.id_dang_ky OR NEW.id_can_ho<>OLD.id_can_ho OR NEW.id_phuong_tien<>OLD.id_phuong_tien THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Chuyen xe phai ket thuc dang ky cu va tao dang ky moi';
  END IF;
  CALL sp_kt_dang_ky_gui_xe(OLD.id_dang_ky,NEW.id_can_ho,NEW.id_phuong_tien,NEW.tu_ngay,NEW.den_ngay,OLD.tu_ngay,OLD.den_ngay);
END$$
CREATE TRIGGER bd_dang_ky_gui_xe BEFORE DELETE ON DANG_KY_GUI_XE FOR EACH ROW
BEGIN
  SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Khong xoa lich su gui xe; ket thuc bang den_ngay';
END$$

-- Kiem tra ca INSERT/UPDATE truc tiep, khong chi thong qua thu tuc lap phi.
CREATE PROCEDURE sp_kt_phi_gui_xe(IN p_ap_dung BIGINT,IN p_ky BIGINT,
  IN p_so_xe DECIMAL(12,3),IN p_don_gia DECIMAL(14,2),IN p_tien DECIMAL(14,2),OUT p_can_cu JSON)
kiem_tra:BEGIN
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
  SET p_can_cu=NULL;
  SELECT a.id_can_ho,c.id_loai_thu,c.don_gia,c.quy_tac_lam_tron,c.cach_tinh,c.chu_ky
    INTO v_can_ho,v_loai_thu,v_don_gia,v_lam_tron,v_cach_tinh,v_chu_ky
    FROM AP_DUNG_PHI a JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh WHERE a.id_ap_dung=p_ap_dung FOR SHARE;
  SELECT MAX(id_loai_xe) INTO v_loai_xe FROM LOAI_XE WHERE id_loai_thu=v_loai_thu FOR UPDATE;
  IF v_loai_xe IS NULL THEN LEAVE kiem_tra; END IF;
  SELECT tu_ngay,den_ngay INTO v_ngay,v_den FROM KY_THU WHERE id_ky_thu=p_ky FOR SHARE;
  IF v_cach_tinh<>'SO_LUONG' OR v_chu_ky<>'THANG' OR DAY(v_ngay)<>1 OR v_den<>DATE_ADD(v_ngay,INTERVAL 1 MONTH) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Phi gui xe dung SO_LUONG va ky thang [ngay 1, ngay 1 thang sau)';
  END IF;
  SELECT COUNT(*),COALESCE(JSON_ARRAYAGG(JSON_OBJECT('id_phuong_tien',p.id_phuong_tien,'bien_so',p.bien_so)),JSON_ARRAY())
    INTO v_n,v_ds FROM DANG_KY_GUI_XE d JOIN PHUONG_TIEN p ON p.id_phuong_tien=d.id_phuong_tien
    WHERE d.id_can_ho=v_can_ho AND p.id_loai_xe=v_loai_xe
      AND d.tu_ngay<=v_ngay AND (d.den_ngay IS NULL OR d.den_ngay>v_ngay) FOR SHARE;
  IF p_so_xe<>v_n OR p_don_gia<>v_don_gia OR p_tien<>fn_tien_gui_xe(v_n,v_don_gia,v_lam_tron) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Phi gui xe khong khop so xe dang ky don gia hoac cach lam tron';
  END IF;
  SET p_can_cu=JSON_OBJECT('nguon','DANG_KY_GUI_XE','ngay_tinh',v_ngay,'id_loai_xe',v_loai_xe,'phuong_tien',v_ds);
END$$
CREATE TRIGGER bi_khoan_gui_xe BEFORE INSERT ON KHOAN_PHAI_NOP FOR EACH ROW FOLLOWS bi_khoan_nop
BEGIN
  DECLARE v_can_cu JSON;
  CALL sp_kt_phi_gui_xe(NEW.id_ap_dung,NEW.id_ky_thu,NEW.so_luong_chot,NEW.don_gia_chot,NEW.so_tien,v_can_cu);
  IF v_can_cu IS NOT NULL THEN SET NEW.can_cu_tinh_chot=JSON_MERGE_PATCH(NEW.can_cu_tinh_chot,v_can_cu); END IF;
END$$
CREATE TRIGGER bu_khoan_gui_xe BEFORE UPDATE ON KHOAN_PHAI_NOP FOR EACH ROW FOLLOWS bu_khoan_nop
BEGIN
  DECLARE v_can_cu JSON;
  CALL sp_kt_phi_gui_xe(NEW.id_ap_dung,NEW.id_ky_thu,NEW.so_luong_chot,NEW.don_gia_chot,NEW.so_tien,v_can_cu);
  IF v_can_cu IS NOT NULL THEN SET NEW.can_cu_tinh_chot=JSON_MERGE_PATCH(NEW.can_cu_tinh_chot,v_can_cu); END IF;
END$$

-- Goi doc lap, khong goi ben trong transaction dang mo. Thu tuc tu commit/rollback.
-- SET TRANSACTION se bao loi neu caller da mo transaction, truoc khi vao handler ben trong.
CREATE PROCEDURE sp_lap_phi_gui_xe(IN p_can_ho BIGINT,IN p_ky BIGINT,IN p_loai_xe BIGINT)
BEGIN
  SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
  tinh_phi:BEGIN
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
    DECLARE EXIT HANDLER FOR SQLEXCEPTION BEGIN ROLLBACK; RESIGNAL; END;
    START TRANSACTION;
    SELECT id_can_ho INTO v_id FROM CAN_HO WHERE id_can_ho=p_can_ho FOR UPDATE;
    IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Can ho khong ton tai'; END IF;
    SET v_id=NULL;
    SELECT id_loai_xe,id_loai_thu INTO v_id,v_loai_thu FROM LOAI_XE WHERE id_loai_xe=p_loai_xe FOR UPDATE;
    IF v_id IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Loai xe khong ton tai'; END IF;
    SET v_id=NULL;
    SELECT id_ky_thu,tu_ngay,chot_luc INTO v_id,v_ngay,v_chot FROM KY_THU WHERE id_ky_thu=p_ky FOR UPDATE;
    IF v_id IS NULL OR v_chot IS NOT NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Ky thu khong ton tai hoac da chot'; END IF;
    SELECT COUNT(*),COALESCE(JSON_ARRAYAGG(JSON_OBJECT('id_phuong_tien',p.id_phuong_tien,'bien_so',p.bien_so)),JSON_ARRAY())
      INTO v_so_xe,v_ds FROM DANG_KY_GUI_XE d JOIN PHUONG_TIEN p ON p.id_phuong_tien=d.id_phuong_tien
      WHERE d.id_can_ho=p_can_ho AND p.id_loai_xe=p_loai_xe
        AND d.tu_ngay<=v_ngay AND (d.den_ngay IS NULL OR d.den_ngay>v_ngay) FOR SHARE;
    IF v_so_xe=0 THEN
      COMMIT; SELECT NULL AS id_khoan_nop,0 AS so_xe,0 AS so_tien; LEAVE tinh_phi;
    END IF;
    SELECT a.id_ap_dung,c.don_gia,c.quy_tac_lam_tron,l.nhom_khoan_thu
      INTO v_ap_dung,v_don_gia,v_lam_tron,v_nhom FROM AP_DUNG_PHI a
      JOIN CAU_HINH_PHI c ON c.id_cau_hinh=a.id_cau_hinh
      JOIN LOAI_KHOAN_THU l ON l.id_loai_thu=c.id_loai_thu
      WHERE a.id_can_ho=p_can_ho AND c.id_loai_thu=v_loai_thu
        AND a.tu_ngay<=v_ngay AND (a.den_ngay IS NULL OR a.den_ngay>v_ngay) FOR SHARE;
    IF v_ap_dung IS NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT='Chua cau hinh va ap dung phi cho loai xe cua can ho'; END IF;
    SET v_tien=fn_tien_gui_xe(v_so_xe,v_don_gia,v_lam_tron);
    INSERT INTO KHOAN_PHAI_NOP(id_ap_dung,id_ky_thu,so_luong_chot,don_gia_chot,so_tien,nhom_thu_chot,can_cu_tinh_chot)
      VALUES(v_ap_dung,p_ky,v_so_xe,v_don_gia,v_tien,v_nhom,
        JSON_OBJECT('nguon','DANG_KY_GUI_XE','ngay_tinh',v_ngay,'id_loai_xe',p_loai_xe,'phuong_tien',v_ds));
    SET v_khoan=LAST_INSERT_ID();
    COMMIT;
    SELECT v_khoan AS id_khoan_nop,v_so_xe AS so_xe,v_tien AS so_tien;
  END;
END$$
DELIMITER ;

CREATE TABLE PHIEN_DANG_NHAP (
  id_phien      VARCHAR(36) PRIMARY KEY,
  id_tai_khoan  BIGINT NOT NULL,
  tao_luc       DATETIME(6) NOT NULL,
  het_han_luc   DATETIME(6) NOT NULL,
  thu_hoi_luc   DATETIME(6) NULL,
  CONSTRAINT fk_phien_tai_khoan FOREIGN KEY (id_tai_khoan)
    REFERENCES TAI_KHOAN(id_tai_khoan) ON DELETE CASCADE,
  CONSTRAINT ck_phien_han CHECK (het_han_luc > tao_luc)
) ENGINE=InnoDB;
CREATE INDEX ix_phien_tai_khoan ON PHIEN_DANG_NHAP(id_tai_khoan);

-- Only SHA-256 hashes are stored. Consumed tokens remain until session cleanup
-- so replay can revoke the entire login session.
CREATE TABLE TOKEN_LAM_MOI (
  bam_token    CHAR(64) PRIMARY KEY,
  id_phien     VARCHAR(36) NOT NULL,
  tao_luc      DATETIME(6) NOT NULL,
  da_dung_luc  DATETIME(6) NULL,
  CONSTRAINT fk_token_phien FOREIGN KEY (id_phien)
    REFERENCES PHIEN_DANG_NHAP(id_phien) ON DELETE CASCADE
) ENGINE=InnoDB;
