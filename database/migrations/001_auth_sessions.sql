-- S00: apply once to an existing bluemoon database with the original 26 tables.
-- Fresh installations use database/schema.sql; do not apply both scripts.
USE bluemoon;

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
