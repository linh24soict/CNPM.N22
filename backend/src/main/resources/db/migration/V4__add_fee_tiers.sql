-- Fee bands are attached to a versioned fee configuration. Bounds use [from, to).
ALTER TABLE CAU_HINH_PHI
  ADD COLUMN che_do_bac_thang VARCHAR(30) NULL AFTER cach_tinh;

CREATE TABLE CAU_HINH_PHI_BAC_THANG (
  id_bac       BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_cau_hinh  BIGINT NOT NULL,
  thu_tu       INT NOT NULL,
  tu_muc       DECIMAL(10,3) NOT NULL,
  den_muc      DECIMAL(10,3) NULL,
  don_gia      DECIMAL(14,2) NOT NULL,
  CONSTRAINT uq_bac_thang_thu_tu UNIQUE (id_cau_hinh, thu_tu),
  CONSTRAINT fk_bac_thang_cau_hinh FOREIGN KEY (id_cau_hinh)
    REFERENCES CAU_HINH_PHI(id_cau_hinh),
  CONSTRAINT ck_bac_thang_thu_tu CHECK (thu_tu > 0),
  CONSTRAINT ck_bac_thang_muc CHECK (tu_muc >= 0 AND (den_muc IS NULL OR den_muc > tu_muc)),
  CONSTRAINT ck_bac_thang_don_gia CHECK (don_gia >= 0)
) ENGINE=InnoDB;
