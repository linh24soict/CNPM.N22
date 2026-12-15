
-- V1: Create all database tables and indexes.
-- Source: database/schema.sql on develop.
-- Database: bluemoon
-- MySQL 8.0.16+

-- =============================================
-- 1. BUILDING AND RESIDENTIAL MANAGEMENT
-- =============================================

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
  email         VARCHAR(150) NULL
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

-- =============================================
-- 2. ACCOUNTS AND PERMISSIONS
-- =============================================

CREATE TABLE TAI_KHOAN (
  id_tai_khoan  BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_ca_nhan    BIGINT NULL UNIQUE,
  ten_dang_nhap VARCHAR(100) NOT NULL UNIQUE,
  mat_khau_bam  VARCHAR(255) NOT NULL,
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
  CONSTRAINT fk_tkvt_vt FOREIGN KEY (id_vai_tro) REFERENCES VAI_TRO(id_vai_tro)
) ENGINE=InnoDB;

CREATE TABLE QUYEN_CAN_HO (
  id_tai_khoan BIGINT NOT NULL,
  id_can_ho    BIGINT NOT NULL,
  cap_luc      DATETIME NOT NULL,
  thu_hoi_luc  DATETIME NULL,
  PRIMARY KEY (id_tai_khoan, id_can_ho),
  CONSTRAINT fk_qch_tk FOREIGN KEY (id_tai_khoan) REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT fk_qch_ch FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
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
  CONSTRAINT fk_bd_tv FOREIGN KEY (id_thanh_vien) REFERENCES THANH_VIEN_HO(id_thanh_vien),
  CONSTRAINT fk_bd_tk FOREIGN KEY (id_nguoi_ghi_nhan) REFERENCES TAI_KHOAN(id_tai_khoan)
) ENGINE=InnoDB;

-- =============================================
-- 3. FEES AND COLLECTION
-- =============================================

CREATE TABLE LOAI_KHOAN_THU (
  id_loai_thu     BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_loai         VARCHAR(30) NOT NULL UNIQUE,
  ten_loai        VARCHAR(120) NOT NULL,
  nhom_khoan_thu  VARCHAR(30) NOT NULL,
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
  CONSTRAINT fk_adp_ch FOREIGN KEY (id_cau_hinh) REFERENCES CAU_HINH_PHI(id_cau_hinh),
  CONSTRAINT fk_adp_cah FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT ck_ap_dung_ngay CHECK (den_ngay IS NULL OR den_ngay > tu_ngay)
) ENGINE=InnoDB;

CREATE TABLE KY_THU (
  id_ky_thu   BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_ky       VARCHAR(30) NOT NULL UNIQUE,
  ten_ky      VARCHAR(100) NOT NULL,
  tu_ngay     DATE NOT NULL,
  den_ngay    DATE NOT NULL,
  han_nop     DATE NOT NULL,
  trang_thai  VARCHAR(30) NOT NULL,
  chot_luc    DATETIME NULL,
  CONSTRAINT ck_ky_ngay CHECK (den_ngay > tu_ngay AND han_nop >= tu_ngay),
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
  CONSTRAINT fk_kpn_ky FOREIGN KEY (id_ky_thu) REFERENCES KY_THU(id_ky_thu),
  CONSTRAINT ck_khoan_nop_so CHECK (so_luong_chot >= 0 AND don_gia_chot >= 0 AND so_tien >= 0)
) ENGINE=InnoDB;

-- =============================================
-- 4. PAYMENTS
-- =============================================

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
  CONSTRAINT fk_tt_ch FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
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
  CONSTRAINT fk_mc_kpn FOREIGN KEY (id_khoan_nop) REFERENCES KHOAN_PHAI_NOP(id_khoan_nop),
  CONSTRAINT fk_mc_tk FOREIGN KEY (id_nguoi_gui) REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT fk_mc_tt FOREIGN KEY (id_thanh_toan) REFERENCES THANH_TOAN(id_thanh_toan),
  CONSTRAINT ck_minh_chung_noi_dung CHECK (NULLIF(TRIM(thong_tin_giao_dich),'') IS NOT NULL OR NULLIF(TRIM(duong_dan_tep),'') IS NOT NULL),
  CONSTRAINT ck_minh_chung_tien CHECK (so_tien_khai_bao IS NULL OR so_tien_khai_bao > 0),
  CONSTRAINT ck_minh_chung_trang_thai CHECK (trang_thai IN ('CHO_DOI_SOAT','DA_CHAP_NHAN','BI_TU_CHOI')),
  CONSTRAINT ck_minh_chung_doi_soat CHECK ((trang_thai = 'DA_CHAP_NHAN') = (id_thanh_toan IS NOT NULL))
) ENGINE=InnoDB;

CREATE TABLE PHAN_BO_THANH_TOAN (
  id_thanh_toan BIGINT NOT NULL,
  id_khoan_nop BIGINT NOT NULL,
  so_tien_phan_bo DECIMAL(14,2) NOT NULL,
  PRIMARY KEY (id_thanh_toan, id_khoan_nop),
  CONSTRAINT fk_pb_tt FOREIGN KEY (id_thanh_toan) REFERENCES THANH_TOAN(id_thanh_toan),
  CONSTRAINT fk_pb_kpn FOREIGN KEY (id_khoan_nop) REFERENCES KHOAN_PHAI_NOP(id_khoan_nop),
  CONSTRAINT ck_phan_bo_tien CHECK (so_tien_phan_bo > 0)
) ENGINE=InnoDB;

CREATE TABLE BIEN_NHAN (
  id_bien_nhan BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_thanh_toan BIGINT NOT NULL UNIQUE,
  so_bien_nhan VARCHAR(40) NOT NULL UNIQUE,
  duong_dan_tep VARCHAR(500) NOT NULL,
  phat_hanh_luc DATETIME NOT NULL,
  CONSTRAINT fk_bn_tt FOREIGN KEY (id_thanh_toan) REFERENCES THANH_TOAN(id_thanh_toan),
  CONSTRAINT ck_bien_nhan_tep CHECK (CHAR_LENGTH(TRIM(duong_dan_tep)) > 0),
  CONSTRAINT ck_bien_nhan_so CHECK (CHAR_LENGTH(TRIM(so_bien_nhan)) > 0)
) ENGINE=InnoDB;

-- =============================================
-- 5. NOTIFICATIONS
-- =============================================

CREATE TABLE THONG_BAO (
  id_thong_bao BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_ky_thu BIGINT NOT NULL,
  id_nguoi_tao BIGINT NOT NULL,
  loai_thong_bao VARCHAR(30) NOT NULL,
  tieu_de VARCHAR(180) NOT NULL,
  noi_dung TEXT NOT NULL,
  tao_luc DATETIME NOT NULL,
  CONSTRAINT fk_tb_ky FOREIGN KEY (id_ky_thu) REFERENCES KY_THU(id_ky_thu),
  CONSTRAINT fk_tb_tk FOREIGN KEY (id_nguoi_tao) REFERENCES TAI_KHOAN(id_tai_khoan)
) ENGINE=InnoDB;

CREATE TABLE GUI_THONG_BAO (
  id_luot_gui BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_thong_bao BIGINT NOT NULL,
  id_can_ho BIGINT NOT NULL,
  id_nguoi_nhan BIGINT NULL,
  kenh_gui VARCHAR(30) NOT NULL,
  dia_chi_nhan VARCHAR(180) NOT NULL,
  trang_thai_gui VARCHAR(30) NOT NULL,
  gui_luc DATETIME NULL,
  CONSTRAINT uq_gui_tb UNIQUE (id_thong_bao, id_can_ho, kenh_gui, dia_chi_nhan),
  CONSTRAINT fk_gtb_tb FOREIGN KEY (id_thong_bao) REFERENCES THONG_BAO(id_thong_bao),
  CONSTRAINT fk_gtb_ch FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT fk_gtb_tk FOREIGN KEY (id_nguoi_nhan) REFERENCES TAI_KHOAN(id_tai_khoan),
  CONSTRAINT ck_gui_thong_bao_dich CHECK (CHAR_LENGTH(TRIM(dia_chi_nhan)) > 0 AND CHAR_LENGTH(TRIM(kenh_gui)) > 0)
) ENGINE=InnoDB;

-- =============================================
-- 6. PARKING
-- =============================================

CREATE TABLE LOAI_XE (
  id_loai_xe BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_loai_xe VARCHAR(30) NOT NULL UNIQUE,
  ten_loai_xe VARCHAR(80) NOT NULL,
  id_loai_thu BIGINT NOT NULL UNIQUE,
  CONSTRAINT fk_loai_xe_khoan_thu FOREIGN KEY (id_loai_thu) REFERENCES LOAI_KHOAN_THU(id_loai_thu),
  CONSTRAINT ck_loai_xe_ma CHECK (CHAR_LENGTH(TRIM(ma_loai_xe)) > 0),
  CONSTRAINT ck_loai_xe_ten CHECK (CHAR_LENGTH(TRIM(ten_loai_xe)) > 0)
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
  CONSTRAINT uq_dang_ky_gui_xe UNIQUE (id_phuong_tien, tu_ngay),
  CONSTRAINT fk_dkgx_can_ho FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT fk_dkgx_phuong_tien FOREIGN KEY (id_phuong_tien) REFERENCES PHUONG_TIEN(id_phuong_tien),
  CONSTRAINT ck_dkgx_ngay CHECK (den_ngay IS NULL OR den_ngay > tu_ngay)
) ENGINE=InnoDB;

-- =============================================
-- 7. ADDITIONAL INDEXES
-- =============================================

CREATE INDEX ix_tv_ca_nhan_ngay
  ON THANH_VIEN_HO (id_ca_nhan, tu_ngay, den_ngay);

CREATE INDEX ix_tv_chu_ho_ngay
  ON THANH_VIEN_HO (id_ho, la_chu_ho, tu_ngay, den_ngay);

CREATE INDEX ix_ap_dung_can_ho_ngay
  ON AP_DUNG_PHI (id_can_ho, tu_ngay, den_ngay);

CREATE INDEX ix_phan_bo_khoan
  ON PHAN_BO_THANH_TOAN (id_khoan_nop, so_tien_phan_bo);

CREATE INDEX ix_dkgx_can_ho_ngay
  ON DANG_KY_GUI_XE (id_can_ho, tu_ngay, den_ngay);
