-- Minimal auth fixture for H2. MySQL integration runs against database/schema.sql.
CREATE TABLE IF NOT EXISTS TAI_KHOAN (
  id_tai_khoan BIGINT PRIMARY KEY,
  ten_dang_nhap VARCHAR(100) NOT NULL UNIQUE,
  mat_khau_bam VARCHAR(255) NOT NULL,
  trang_thai VARCHAR(30) NOT NULL,
  tao_luc TIMESTAMP NOT NULL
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
