-- Preserve the original records. Existing buildings may not have a known floor limit.
ALTER TABLE TOA_NHA
    ADD COLUMN tong_so_tang INT NULL,
    ADD COLUMN mo_ta VARCHAR(500) NULL,
    ADD COLUMN tao_luc DATETIME(6) NULL,
    ADD COLUMN cap_nhat_luc DATETIME(6) NULL;

ALTER TABLE CAN_HO
    ADD COLUMN loai_can_ho VARCHAR(30) NULL,
    ADD COLUMN ghi_chu VARCHAR(500) NULL,
    ADD COLUMN tao_luc DATETIME(6) NULL,
    ADD COLUMN cap_nhat_luc DATETIME(6) NULL;
