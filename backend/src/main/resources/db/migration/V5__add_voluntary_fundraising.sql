-- A fundraising campaign is represented as a voluntary fee type plus a fee period.
-- Each campaign has its own fee type so overlapping campaigns cannot conflict with
-- the existing fee-application overlap rules. Registered amounts still flow through
-- KHOAN_PHAI_NOP and PHAN_BO_THANH_TOAN for regular payment reconciliation.
ALTER TABLE KY_THU
  ADD COLUMN loai_ky VARCHAR(20) NOT NULL DEFAULT 'DINH_KY' AFTER han_nop,
  ADD CONSTRAINT ck_ky_loai CHECK (loai_ky IN ('DINH_KY','TU_NGUYEN'));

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
