ALTER TABLE GUI_THONG_BAO ADD COLUMN doc_luc DATETIME(6) NULL;
CREATE INDEX ix_gtb_inbox ON GUI_THONG_BAO (id_nguoi_nhan, kenh_gui, id_thong_bao, doc_luc);
CREATE INDEX ix_gtb_queue ON GUI_THONG_BAO (kenh_gui, trang_thai_gui, id_luot_gui);

UPDATE GUI_THONG_BAO SET trang_thai_gui='SENT', gui_luc=CURRENT_TIMESTAMP
WHERE kenh_gui='IN_APP' AND trang_thai_gui='QUEUED';
