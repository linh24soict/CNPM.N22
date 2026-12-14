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
