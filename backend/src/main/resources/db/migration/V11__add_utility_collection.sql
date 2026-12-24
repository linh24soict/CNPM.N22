-- S15: draft records for electricity, water and internet collected on behalf of providers.
CREATE TABLE THU_HO_TIEN_ICH (
  id_thu_ho       BIGINT AUTO_INCREMENT PRIMARY KEY,
  id_ky_thu       BIGINT NOT NULL,
  id_can_ho       BIGINT NOT NULL,
  loai_dich_vu    VARCHAR(20) NOT NULL,
  nha_cung_cap    VARCHAR(120) NOT NULL,
  ma_khach_hang   VARCHAR(60) NULL,
  chi_so_cu       DECIMAL(12,3) NULL,
  chi_so_moi      DECIMAL(12,3) NULL,
  so_tien         DECIMAL(14,2) NOT NULL,
  id_khoan_nop    BIGINT NULL,
  CONSTRAINT uq_thu_ho UNIQUE (id_ky_thu, id_can_ho, loai_dich_vu),
  CONSTRAINT fk_thu_ho_ky FOREIGN KEY (id_ky_thu) REFERENCES KY_THU(id_ky_thu),
  CONSTRAINT fk_thu_ho_can_ho FOREIGN KEY (id_can_ho) REFERENCES CAN_HO(id_can_ho),
  CONSTRAINT fk_thu_ho_khoan FOREIGN KEY (id_khoan_nop) REFERENCES KHOAN_PHAI_NOP(id_khoan_nop),
  CONSTRAINT ck_thu_ho_loai CHECK (loai_dich_vu IN ('DIEN','NUOC','INTERNET')),
  CONSTRAINT ck_thu_ho_tien CHECK (so_tien >= 0),
  CONSTRAINT ck_thu_ho_chi_so CHECK (chi_so_cu IS NULL OR (chi_so_cu >= 0 AND chi_so_moi >= chi_so_cu))
) ENGINE=InnoDB;

INSERT INTO LOAI_KHOAN_THU (ma_loai, ten_loai, nhom_khoan_thu) VALUES
  ('TH_DIEN', 'Thu hộ tiền điện', 'THU_HO'),
  ('TH_NUOC', 'Thu hộ tiền nước', 'THU_HO'),
  ('TH_INTERNET', 'Thu hộ tiền Internet', 'THU_HO');

-- The amount comes from the provider, so the configured unit price is 0.
INSERT INTO CAU_HINH_PHI (id_loai_thu, phien_ban, don_gia, cach_tinh, chu_ky, quy_tac_lam_tron, tu_ngay)
SELECT id_loai_thu, 1, 0, 'THU_HO', 'THANG', 'LAM_TRON_DONG', '2000-01-01'
FROM LOAI_KHOAN_THU WHERE ma_loai IN ('TH_DIEN','TH_NUOC','TH_INTERNET');
