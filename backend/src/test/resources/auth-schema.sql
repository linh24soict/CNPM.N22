-- Isolated H2 auth fixture. The MySQL smoke test uses Flyway.
CREATE TABLE IF NOT EXISTS TAI_KHOAN (
  id_tai_khoan BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_ca_nhan BIGINT NULL UNIQUE,
  ten_dang_nhap VARCHAR(100) NOT NULL UNIQUE,
  mat_khau_bam VARCHAR(255) NOT NULL,
  so_lan_dang_nhap_sai INT NOT NULL DEFAULT 0,
  trang_thai VARCHAR(30) NOT NULL,
  tao_luc TIMESTAMP NOT NULL
);
DROP TABLE IF EXISTS PHAN_BO_THANH_TOAN;
CREATE TABLE PHAN_BO_THANH_TOAN (
    id_thanh_toan   BIGINT NOT NULL,
    id_khoan_nop    BIGINT NOT NULL,
    so_tien_phan_bo DECIMAL(14,2) NOT NULL,
    PRIMARY KEY (id_thanh_toan, id_khoan_nop)
);
CREATE TABLE IF NOT EXISTS VAI_TRO (
  id_vai_tro BIGINT PRIMARY KEY,
  ma_vai_tro VARCHAR(30) NOT NULL UNIQUE,
  ten_vai_tro VARCHAR(80) NOT NULL
);
CREATE TABLE IF NOT EXISTS TAI_KHOAN_VAI_TRO (
  id_tai_khoan BIGINT NOT NULL REFERENCES TAI_KHOAN(id_tai_khoan),
  id_vai_tro BIGINT NOT NULL REFERENCES VAI_TRO(id_vai_tro),
  PRIMARY KEY (id_tai_khoan, id_vai_tro)
);

CREATE TABLE IF NOT EXISTS PHIEN_DANG_NHAP (
  id_phien      VARCHAR(36) PRIMARY KEY,
  id_tai_khoan  BIGINT NOT NULL,
  tao_luc       DATETIME(6) NOT NULL,
  het_han_luc   DATETIME(6) NOT NULL,
  thu_hoi_luc   DATETIME(6) NULL,
  CONSTRAINT fk_phien_tai_khoan FOREIGN KEY (id_tai_khoan)
    REFERENCES TAI_KHOAN(id_tai_khoan) ON DELETE CASCADE,
  CONSTRAINT ck_phien_han CHECK (het_han_luc > tao_luc)
);

-- Only SHA-256 hashes are stored. Consumed tokens remain until session cleanup
-- so replay can revoke the entire login session.
CREATE TABLE IF NOT EXISTS TOKEN_LAM_MOI (
  bam_token    CHAR(64) PRIMARY KEY,
  id_phien     VARCHAR(36) NOT NULL,
  tao_luc      DATETIME(6) NOT NULL,
  da_dung_luc  DATETIME(6) NULL,
  CONSTRAINT fk_token_phien FOREIGN KEY (id_phien)
    REFERENCES PHIEN_DANG_NHAP(id_phien) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS CA_NHAN (
  id_ca_nhan BIGINT AUTO_INCREMENT PRIMARY KEY,
  ho_ten VARCHAR(120) NOT NULL,
  email VARCHAR(150) UNIQUE,
  dien_thoai VARCHAR(20),
  xoa_luc TIMESTAMP(6)
);
CREATE TABLE IF NOT EXISTS TOA_NHA (
  id_toa BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_toa VARCHAR(20) NOT NULL UNIQUE,
  ten_toa VARCHAR(100) NOT NULL,
  dia_chi VARCHAR(255),
  tong_so_tang INT,
  trang_thai VARCHAR(30) NOT NULL DEFAULT 'DANG_HOAT_DONG',
  mo_ta VARCHAR(500),
  tao_luc TIMESTAMP,
  cap_nhat_luc TIMESTAMP
);
CREATE TABLE IF NOT EXISTS CAN_HO (
  id_can_ho BIGINT PRIMARY KEY,
  id_toa BIGINT REFERENCES TOA_NHA(id_toa),
  ma_can_ho VARCHAR(30) NOT NULL,
  dien_tich DECIMAL(12,3)
);
CREATE TABLE IF NOT EXISTS QUYEN_CAN_HO (
  id_tai_khoan BIGINT NOT NULL,
  id_can_ho BIGINT NOT NULL,
  cap_luc TIMESTAMP NOT NULL,
  thu_hoi_luc TIMESTAMP,
  PRIMARY KEY (id_tai_khoan, id_can_ho)
);

CREATE TABLE IF NOT EXISTS LOAI_KHOAN_THU (
  id_loai_thu BIGINT PRIMARY KEY,
  ma_loai VARCHAR(30) NOT NULL,
  ten_loai VARCHAR(120) NOT NULL,
  nhom_khoan_thu VARCHAR(30) NOT NULL,
  mo_ta VARCHAR(4000),
  trang_thai VARCHAR(20) NOT NULL DEFAULT 'HOAT_DONG',
  ly_do_huy VARCHAR(500),
  huy_luc TIMESTAMP
);
CREATE TABLE IF NOT EXISTS CAU_HINH_PHI (
  id_cau_hinh BIGINT PRIMARY KEY,
  id_loai_thu BIGINT NOT NULL,
  phien_ban INT NOT NULL DEFAULT 1,
  don_gia DECIMAL(14,2) NOT NULL,
  cach_tinh VARCHAR(30) NOT NULL,
  che_do_bac_thang VARCHAR(30),
  chu_ky VARCHAR(30) NOT NULL DEFAULT 'THANG',
  quy_tac_lam_tron VARCHAR(30) NOT NULL,
  tu_ngay DATE NOT NULL,
  den_ngay DATE
);
CREATE TABLE IF NOT EXISTS CAU_HINH_PHI_BAC_THANG (
  id_cau_hinh BIGINT NOT NULL,
  thu_tu INT NOT NULL,
  tu_muc DECIMAL(12,3) NOT NULL,
  den_muc DECIMAL(12,3),
  don_gia DECIMAL(14,2) NOT NULL
);
CREATE TABLE IF NOT EXISTS AP_DUNG_PHI (
  id_ap_dung BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_cau_hinh BIGINT NOT NULL,
  id_can_ho BIGINT NOT NULL,
  tu_ngay DATE NOT NULL,
  den_ngay DATE
);
CREATE TABLE IF NOT EXISTS KY_THU (
  id_ky_thu BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_ky VARCHAR(30) NOT NULL UNIQUE,
  ten_ky VARCHAR(100) NOT NULL,
  tu_ngay DATE NOT NULL,
  den_ngay DATE NOT NULL,
  han_nop DATE NOT NULL,
  trang_thai VARCHAR(30) NOT NULL,
  chot_luc TIMESTAMP
);
CREATE TABLE IF NOT EXISTS KHOAN_PHAI_NOP (
  id_khoan_nop BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_ap_dung BIGINT NOT NULL,
  id_ky_thu BIGINT NOT NULL,
  so_luong_chot DECIMAL(12,3) NOT NULL,
  don_gia_chot DECIMAL(14,2) NOT NULL,
  so_tien DECIMAL(14,2) NOT NULL,
  nhom_thu_chot VARCHAR(30) NOT NULL,
  can_cu_tinh_chot VARCHAR(4000) NOT NULL
);
CREATE TABLE IF NOT EXISTS NHAT_KY_HE_THONG (
  id_nhat_ky BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_tai_khoan BIGINT,
  hanh_dong VARCHAR(60) NOT NULL,
  loai_doi_tuong VARCHAR(60) NOT NULL,
  ma_doi_tuong VARCHAR(64) NOT NULL,
  du_lieu_truoc JSON,
  du_lieu_sau JSON,
  thoi_diem TIMESTAMP NOT NULL
);

CREATE TABLE IF NOT EXISTS PHAN_BO_THANH_TOAN (
    id_thanh_toan BIGINT NOT NULL,
    id_khoan_nop BIGINT NOT NULL,
    so_tien_phan_bo DECIMAL(14,2) NOT NULL,
    PRIMARY KEY (id_thanh_toan, id_khoan_nop)
);
