-- MySQL 8.0.16+ manual test data. Loaded only by the dev Flyway profile.
-- All keys use TEST_ and each section has natural-key guards for repeatability.
SET NAMES utf8mb4;

INSERT INTO VAI_TRO(ma_vai_tro,ten_vai_tro)
SELECT x.code,x.name FROM (
  SELECT 'ADMIN' code,'Quản trị viên' name UNION ALL
  SELECT 'QUAN_LY','Ban quản lý' UNION ALL SELECT 'KE_TOAN','Kế toán' UNION ALL SELECT 'CU_DAN','Cư dân'
) x WHERE NOT EXISTS (SELECT 1 FROM VAI_TRO r WHERE r.ma_vai_tro=x.code);

INSERT INTO TOA_NHA(ma_toa,ten_toa,dia_chi,trang_thai,tong_so_tang,mo_ta,tao_luc,cap_nhat_luc)
SELECT x.code,x.name,'Hà Nội','DANG_HOAT_DONG',x.floors,'Dữ liệu kiểm thử thủ công TEST_',NOW(),NOW()
FROM (SELECT 'TEST_A' code,'Tòa thử nghiệm A' name,12 floors UNION ALL
      SELECT 'TEST_B','Tòa thử nghiệm B',8) x
WHERE NOT EXISTS (SELECT 1 FROM TOA_NHA b WHERE b.ma_toa=x.code);

INSERT INTO CAN_HO(id_toa,ma_can_ho,dien_tich,trang_thai,so_tang,loai_can_ho,ghi_chu,tao_luc,cap_nhat_luc)
SELECT b.id_toa,x.code,x.area,x.status,x.floor,'CAN_HO','Seed TEST_',NOW(),NOW()
FROM (SELECT 'TEST_A' building,'TEST_A101' code,50.00 area,'OCCUPIED' status,1 floor UNION ALL
 SELECT 'TEST_A','TEST_A102',50.01,'OCCUPIED',1 UNION ALL
 SELECT 'TEST_A','TEST_A201',75.50,'OCCUPIED',2 UNION ALL
 SELECT 'TEST_A','TEST_A301',100.00,'VACANT',3 UNION ALL
 SELECT 'TEST_A','TEST_A401',82.25,'MAINTENANCE',4 UNION ALL
 SELECT 'TEST_B','TEST_B101',60.00,'OCCUPIED',1 UNION ALL
 SELECT 'TEST_B','TEST_B201',91.75,'OCCUPIED',2 UNION ALL
 SELECT 'TEST_B','TEST_B301',67.00,'OCCUPIED',3 UNION ALL
 SELECT 'TEST_B','TEST_B102',60.01,'OCCUPIED',1 UNION ALL
 SELECT 'TEST_B','TEST_B401',44.00,'VACANT',4) x
JOIN TOA_NHA b ON b.ma_toa=x.building
WHERE NOT EXISTS (SELECT 1 FROM CAN_HO a WHERE a.id_toa=b.id_toa AND a.ma_can_ho=x.code);

INSERT INTO CA_NHAN(ho_ten,ngay_sinh,so_dinh_danh,dien_thoai,email,gioi_tinh)
SELECT x.name,DATE_SUB(CURRENT_DATE,INTERVAL x.age YEAR),x.cccd,x.phone,x.email,x.gender
FROM (SELECT 'Nguyễn An Không Nợ' name,35 age,'TEST_CCCD-001' cccd,'0900001001' phone,'test.an@bluemoon.local' email,'NAM' gender UNION ALL
 SELECT 'Trần Bình Trong Hạn',32,'TEST_CCCD-002','0900001002','test.binh@bluemoon.local','NU' UNION ALL
 SELECT 'Lê Chi Quá Hạn',40,'TEST_CCCD-003','0900001003','test.chi@bluemoon.local','NU' UNION ALL
 SELECT 'Phạm Dũng Hai Căn',29,'TEST_CCCD-004','0900001004','test.dung@bluemoon.local','NAM' UNION ALL
 SELECT 'Đỗ Chủ Cũ',55,'TEST_CCCD-005','0900001005','test.chucu@bluemoon.local','NAM' UNION ALL
 SELECT 'Vũ Chủ Cho Thuê',51,'TEST_CCCD-006','0900001006','test.chothue@bluemoon.local','NU' UNION ALL
 SELECT 'Ngô Thành Viên Tương Lai',24,'TEST_CCCD-007','0900001007','test.tuonglai@bluemoon.local','NAM') x
WHERE NOT EXISTS (SELECT 1 FROM CA_NHAN p WHERE p.email=x.email);

-- Existing project BCrypt hash; password for all TEST_ accounts: Demo@123.
INSERT INTO TAI_KHOAN(id_ca_nhan,ten_dang_nhap,mat_khau_bam,trang_thai,tao_luc)
SELECT p.id_ca_nhan,x.login,'$2y$12$6LXpar1zuYrdFVZ4sdbYN.FdcdSoiDltEbXgSFd/8j0Pw3HO3jewO',x.status,NOW()
FROM (SELECT 'test.an@bluemoon.local' email,'TEST_cudan_khongno' login,'HOAT_DONG' status UNION ALL
 SELECT 'test.binh@bluemoon.local','TEST_cudan_tronghan','HOAT_DONG' UNION ALL
 SELECT 'test.chi@bluemoon.local','TEST_cudan_quahan','HOAT_DONG' UNION ALL
 SELECT 'test.dung@bluemoon.local','TEST_cudan_hai_can','HOAT_DONG' UNION ALL
 SELECT NULL,'TEST_admin','HOAT_DONG' UNION ALL SELECT NULL,'TEST_manager','HOAT_DONG' UNION ALL
 SELECT NULL,'TEST_accountant','HOAT_DONG' UNION ALL SELECT NULL,'TEST_bikhoa','BI_KHOA') x
LEFT JOIN CA_NHAN p ON p.email=x.email
WHERE NOT EXISTS (SELECT 1 FROM TAI_KHOAN a WHERE a.ten_dang_nhap=x.login);

INSERT INTO TAI_KHOAN_VAI_TRO(id_tai_khoan,id_vai_tro)
SELECT a.id_tai_khoan,r.id_vai_tro FROM (
 SELECT 'TEST_admin' login,'ADMIN' role_code UNION ALL SELECT 'TEST_manager','QUAN_LY' UNION ALL
 SELECT 'TEST_accountant','KE_TOAN' UNION ALL SELECT 'TEST_bikhoa','CU_DAN' UNION ALL
 SELECT 'TEST_cudan_khongno','CU_DAN' UNION ALL SELECT 'TEST_cudan_tronghan','CU_DAN' UNION ALL
 SELECT 'TEST_cudan_quahan','CU_DAN' UNION ALL SELECT 'TEST_cudan_hai_can','CU_DAN'
) x JOIN TAI_KHOAN a ON a.ten_dang_nhap=x.login JOIN VAI_TRO r ON r.ma_vai_tro=x.role_code
WHERE NOT EXISTS(SELECT 1 FROM TAI_KHOAN_VAI_TRO z WHERE z.id_tai_khoan=a.id_tai_khoan AND z.id_vai_tro=r.id_vai_tro);

-- Households, owner history and currently active residents.
INSERT INTO HO_GIA_DINH(id_can_ho,ma_ho,tu_ngay)
SELECT a.id_can_ho,x.code,DATE_SUB(CURRENT_DATE,INTERVAL 18 MONTH)
FROM (SELECT 'TEST_A101' apt,'TEST_HO_A101' code UNION ALL SELECT 'TEST_A102','TEST_HO_A102' UNION ALL
 SELECT 'TEST_B101','TEST_HO_B101' UNION ALL SELECT 'TEST_B201','TEST_HO_B201') x
JOIN CAN_HO a ON a.ma_can_ho=x.apt
WHERE NOT EXISTS(SELECT 1 FROM HO_GIA_DINH h WHERE h.ma_ho=x.code);

SET @test_ho_a101=(SELECT id_ho FROM HO_GIA_DINH WHERE ma_ho='TEST_HO_A101');
SET @test_ho_a102=(SELECT id_ho FROM HO_GIA_DINH WHERE ma_ho='TEST_HO_A102');
SET @test_ho_b101=(SELECT id_ho FROM HO_GIA_DINH WHERE ma_ho='TEST_HO_B101');
SET @test_ho_b201=(SELECT id_ho FROM HO_GIA_DINH WHERE ma_ho='TEST_HO_B201');
SET @test_person_an=(SELECT id_ca_nhan FROM CA_NHAN WHERE email='test.an@bluemoon.local');
SET @test_person_binh=(SELECT id_ca_nhan FROM CA_NHAN WHERE email='test.binh@bluemoon.local');
SET @test_person_chi=(SELECT id_ca_nhan FROM CA_NHAN WHERE email='test.chi@bluemoon.local');
SET @test_person_dung=(SELECT id_ca_nhan FROM CA_NHAN WHERE email='test.dung@bluemoon.local');
SET @test_person_future=(SELECT id_ca_nhan FROM CA_NHAN WHERE email='test.tuonglai@bluemoon.local');
INSERT INTO THANH_VIEN_HO(id_ho,id_ca_nhan,quan_he_voi_chu_ho,la_chu_ho,tu_ngay)
SELECT @test_ho_a101,@test_person_an,'CHU_HO',1,DATE_SUB(CURRENT_DATE,INTERVAL 18 MONTH)
WHERE @test_ho_a101 IS NOT NULL AND @test_person_an IS NOT NULL AND NOT EXISTS(SELECT 1 FROM THANH_VIEN_HO WHERE id_ho=@test_ho_a101 AND id_ca_nhan=@test_person_an);
INSERT INTO THANH_VIEN_HO(id_ho,id_ca_nhan,quan_he_voi_chu_ho,la_chu_ho,tu_ngay)
SELECT @test_ho_a102,@test_person_binh,'CHU_HO',1,DATE_SUB(CURRENT_DATE,INTERVAL 18 MONTH)
WHERE @test_ho_a102 IS NOT NULL AND @test_person_binh IS NOT NULL AND NOT EXISTS(SELECT 1 FROM THANH_VIEN_HO WHERE id_ho=@test_ho_a102 AND id_ca_nhan=@test_person_binh);
INSERT INTO THANH_VIEN_HO(id_ho,id_ca_nhan,quan_he_voi_chu_ho,la_chu_ho,tu_ngay)
SELECT @test_ho_b101,@test_person_chi,'CHU_HO',1,DATE_SUB(CURRENT_DATE,INTERVAL 18 MONTH)
WHERE @test_ho_b101 IS NOT NULL AND @test_person_chi IS NOT NULL AND NOT EXISTS(SELECT 1 FROM THANH_VIEN_HO WHERE id_ho=@test_ho_b101 AND id_ca_nhan=@test_person_chi);
INSERT INTO THANH_VIEN_HO(id_ho,id_ca_nhan,quan_he_voi_chu_ho,la_chu_ho,tu_ngay)
SELECT @test_ho_b201,@test_person_dung,'CHU_HO',1,DATE_SUB(CURRENT_DATE,INTERVAL 18 MONTH)
WHERE @test_ho_b201 IS NOT NULL AND @test_person_dung IS NOT NULL AND NOT EXISTS(SELECT 1 FROM THANH_VIEN_HO WHERE id_ho=@test_ho_b201 AND id_ca_nhan=@test_person_dung);
INSERT INTO THANH_VIEN_HO(id_ho,id_ca_nhan,quan_he_voi_chu_ho,la_chu_ho,tu_ngay,den_ngay)
SELECT @test_ho_a101,@test_person_future,'CON',0,DATE_SUB(CURRENT_DATE,INTERVAL 18 MONTH),DATE_SUB(CURRENT_DATE,INTERVAL 2 MONTH)
WHERE @test_ho_a101 IS NOT NULL AND @test_person_future IS NOT NULL AND NOT EXISTS(SELECT 1 FROM THANH_VIEN_HO WHERE id_ho=@test_ho_a101 AND id_ca_nhan=@test_person_future);
INSERT INTO THANH_VIEN_HO(id_ho,id_ca_nhan,quan_he_voi_chu_ho,la_chu_ho,tu_ngay)
SELECT @test_ho_a101,@test_person_future,'CON',0,DATE_SUB(CURRENT_DATE,INTERVAL 1 MONTH)
WHERE @test_ho_a101 IS NOT NULL AND @test_person_future IS NOT NULL
AND NOT EXISTS(SELECT 1 FROM THANH_VIEN_HO WHERE id_ho=@test_ho_a101 AND id_ca_nhan=@test_person_future AND tu_ngay=DATE_SUB(CURRENT_DATE,INTERVAL 1 MONTH));

SET @test_apt_a101=(SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho='TEST_A101');
SET @test_apt_b101=(SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho='TEST_B101');
SET @test_person_owner_old=(SELECT id_ca_nhan FROM CA_NHAN WHERE email='test.chucu@bluemoon.local');
SET @test_person_owner_current=(SELECT id_ca_nhan FROM CA_NHAN WHERE email='test.an@bluemoon.local');
SET @test_person_owner_landlord=(SELECT id_ca_nhan FROM CA_NHAN WHERE email='test.chothue@bluemoon.local');
INSERT INTO SO_HUU_CAN_HO(id_can_ho,id_ca_nhan,tu_ngay,den_ngay)
SELECT @test_apt_a101,@test_person_owner_old,DATE_SUB(CURRENT_DATE,INTERVAL 5 YEAR),DATE_SUB(CURRENT_DATE,INTERVAL 2 YEAR)
WHERE @test_apt_a101 IS NOT NULL AND @test_person_owner_old IS NOT NULL AND NOT EXISTS(SELECT 1 FROM SO_HUU_CAN_HO WHERE id_can_ho=@test_apt_a101 AND id_ca_nhan=@test_person_owner_old);
INSERT INTO SO_HUU_CAN_HO(id_can_ho,id_ca_nhan,tu_ngay)
SELECT @test_apt_a101,@test_person_owner_current,DATE_SUB(CURRENT_DATE,INTERVAL 2 YEAR)
WHERE @test_apt_a101 IS NOT NULL AND @test_person_owner_current IS NOT NULL AND NOT EXISTS(SELECT 1 FROM SO_HUU_CAN_HO WHERE id_can_ho=@test_apt_a101 AND id_ca_nhan=@test_person_owner_current);
INSERT INTO SO_HUU_CAN_HO(id_can_ho,id_ca_nhan,tu_ngay)
SELECT @test_apt_b101,@test_person_owner_landlord,DATE_SUB(CURRENT_DATE,INTERVAL 3 YEAR)
WHERE @test_apt_b101 IS NOT NULL AND @test_person_owner_landlord IS NOT NULL AND NOT EXISTS(SELECT 1 FROM SO_HUU_CAN_HO WHERE id_can_ho=@test_apt_b101 AND id_ca_nhan=@test_person_owner_landlord);

-- Staff account IDs are resolved by stable login; access is deliberately apartment scoped.
INSERT INTO QUYEN_CAN_HO(id_tai_khoan,id_can_ho,cap_luc)
SELECT a.id_tai_khoan,h.id_can_ho,NOW()
FROM (SELECT 'TEST_cudan_khongno' login,'TEST_A101' apt UNION ALL
 SELECT 'TEST_cudan_tronghan','TEST_A102' UNION ALL SELECT 'TEST_cudan_quahan','TEST_B101' UNION ALL
 SELECT 'TEST_cudan_hai_can','TEST_B201' UNION ALL SELECT 'TEST_cudan_hai_can','TEST_B301') x
JOIN TAI_KHOAN a ON a.ten_dang_nhap=x.login JOIN CAN_HO h ON h.ma_can_ho=x.apt
WHERE NOT EXISTS(SELECT 1 FROM QUYEN_CAN_HO q WHERE q.id_tai_khoan=a.id_tai_khoan AND q.id_can_ho=h.id_can_ho);

INSERT INTO BIEN_DONG_CU_TRU(id_thanh_vien,id_nguoi_ghi_nhan,loai_bien_dong,ngay_hieu_luc,noi_dung_thay_doi,ghi_nhan_luc)
SELECT m.id_thanh_vien,a.id_tai_khoan,'MOVE_IN',DATE_ADD(NOW(),INTERVAL 30 DAY),
 JSON_OBJECT('nguon','TEST_','ghiChu','Biến động hiệu lực tương lai dùng kiểm thử'),NOW()
FROM THANH_VIEN_HO m JOIN HO_GIA_DINH h ON h.id_ho=m.id_ho
JOIN CA_NHAN p ON p.id_ca_nhan=m.id_ca_nhan JOIN TAI_KHOAN a ON a.ten_dang_nhap='TEST_admin'
WHERE h.ma_ho='TEST_HO_A101' AND p.email='test.an@bluemoon.local'
AND NOT EXISTS(SELECT 1 FROM BIEN_DONG_CU_TRU e WHERE e.id_thanh_vien=m.id_thanh_vien AND e.loai_bien_dong='MOVE_IN' AND JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.nguon'))='TEST_');
INSERT INTO BIEN_DONG_CU_TRU(id_thanh_vien,id_nguoi_ghi_nhan,loai_bien_dong,ngay_hieu_luc,noi_dung_thay_doi,ghi_nhan_luc)
SELECT m.id_thanh_vien,a.id_tai_khoan,'MOVE_IN',TIMESTAMP(m.tu_ngay,' 10:00:00'),JSON_OBJECT('nguon','TEST_','ghiChu','Chuyển đến trong dữ liệu lịch sử'),NOW()
FROM THANH_VIEN_HO m JOIN HO_GIA_DINH h ON h.id_ho=m.id_ho JOIN CA_NHAN p ON p.id_ca_nhan=m.id_ca_nhan
JOIN TAI_KHOAN a ON a.ten_dang_nhap='TEST_admin'
WHERE h.ma_ho='TEST_HO_A101' AND p.email='test.an@bluemoon.local'
AND NOT EXISTS(SELECT 1 FROM BIEN_DONG_CU_TRU e WHERE e.id_thanh_vien=m.id_thanh_vien AND e.loai_bien_dong='MOVE_IN' AND JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.ghiChu'))='Chuyển đến trong dữ liệu lịch sử');
INSERT INTO BIEN_DONG_CU_TRU(id_thanh_vien,id_nguoi_ghi_nhan,loai_bien_dong,ngay_hieu_luc,noi_dung_thay_doi,ghi_nhan_luc)
SELECT m.id_thanh_vien,a.id_tai_khoan,'MOVE_OUT',TIMESTAMP(m.den_ngay,' 18:00:00'),JSON_OBJECT('nguon','TEST_','ghiChu','Chuyển đi đã kết thúc'),NOW()
FROM THANH_VIEN_HO m JOIN CA_NHAN p ON p.id_ca_nhan=m.id_ca_nhan JOIN TAI_KHOAN a ON a.ten_dang_nhap='TEST_admin'
WHERE p.email='test.tuonglai@bluemoon.local' AND m.den_ngay IS NOT NULL
AND NOT EXISTS(SELECT 1 FROM BIEN_DONG_CU_TRU e WHERE e.id_thanh_vien=m.id_thanh_vien AND e.loai_bien_dong='MOVE_OUT' AND JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.nguon'))='TEST_');
INSERT INTO BIEN_DONG_CU_TRU(id_thanh_vien,id_nguoi_ghi_nhan,loai_bien_dong,ngay_hieu_luc,noi_dung_thay_doi,ghi_nhan_luc)
SELECT m.id_thanh_vien,a.id_tai_khoan,'UPDATE_MEMBER',TIMESTAMP(m.tu_ngay,' 12:00:00'),JSON_OBJECT('nguon','TEST_','ghiChu','Cập nhật quan hệ thành viên'),NOW()
FROM THANH_VIEN_HO m JOIN CA_NHAN p ON p.id_ca_nhan=m.id_ca_nhan JOIN TAI_KHOAN a ON a.ten_dang_nhap='TEST_admin'
WHERE p.email='test.tuonglai@bluemoon.local' AND m.den_ngay IS NULL
AND NOT EXISTS(SELECT 1 FROM BIEN_DONG_CU_TRU e WHERE e.id_thanh_vien=m.id_thanh_vien AND e.loai_bien_dong='UPDATE_MEMBER' AND JSON_UNQUOTE(JSON_EXTRACT(e.noi_dung_thay_doi,'$.nguon'))='TEST_');

-- Fee categories and effective configuration versions.
INSERT INTO LOAI_KHOAN_THU(ma_loai,ten_loai,nhom_khoan_thu,mo_ta)
SELECT x.code,x.name,x.group_code,'TEST_ dữ liệu kiểm thử thủ công'
FROM (SELECT 'TEST_QUAN_LY' code,'Phí quản lý thử nghiệm' name,'DINH_KY' group_code UNION ALL
 SELECT 'TEST_WIFI','Wifi cố định','DINH_KY' UNION ALL SELECT 'TEST_LUY_TIEN','Phí bậc lũy tiến','DINH_KY' UNION ALL
 SELECT 'TEST_CHON_BAC','Phí chọn bậc','DINH_KY' UNION ALL SELECT 'TEST_QUY_TU_NGUYEN','Quỹ tự nguyện','TU_NGUYEN' UNION ALL
 SELECT 'TEST_XE_MAY','Phí xe máy TEST','GUI_XE' UNION ALL SELECT 'TEST_O_TO','Phí ô tô TEST','GUI_XE') x
WHERE NOT EXISTS(SELECT 1 FROM LOAI_KHOAN_THU l WHERE l.ma_loai=x.code);

INSERT INTO CAU_HINH_PHI(id_loai_thu,phien_ban,don_gia,cach_tinh,chu_ky,quy_tac_lam_tron,tu_ngay,den_ngay,che_do_bac_thang)
SELECT l.id_loai_thu,x.version,x.price,x.method,'THANG',x.rounding,x.start_date,x.end_date,x.tier_mode
FROM (SELECT 'TEST_QUAN_LY' code,1 version,10000 price,'DIEN_TICH' method,'LAM_TRON_DONG' rounding,DATE_SUB(CURRENT_DATE,INTERVAL 4 MONTH) start_date,CURRENT_DATE end_date,NULL tier_mode UNION ALL
 SELECT 'TEST_WIFI',1,300000,'CO_DINH','LAM_TRON_DONG',DATE_SUB(CURRENT_DATE,INTERVAL 4 MONTH),NULL,NULL UNION ALL
 SELECT 'TEST_LUY_TIEN',1,0,'DIEN_TICH_BAC_THANG','LAM_TRON_NGHIN',DATE_SUB(CURRENT_DATE,INTERVAL 4 MONTH),NULL,'LUY_TIEN' UNION ALL
 SELECT 'TEST_CHON_BAC',1,0,'DIEN_TICH_BAC_THANG','LAM_TRON_DONG',DATE_SUB(CURRENT_DATE,INTERVAL 4 MONTH),NULL,'CHON_BAC' UNION ALL
 SELECT 'TEST_QUAN_LY',2,12000,'DIEN_TICH','LAM_TRON_NGHIN',DATE_ADD(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 1 MONTH),NULL,NULL UNION ALL
 SELECT 'TEST_QUY_TU_NGUYEN',1,0,'SO_TIEN_TU_NGUYEN','LAM_TRON_DONG',DATE_SUB(CURRENT_DATE,INTERVAL 4 MONTH),NULL,NULL UNION ALL
 SELECT 'TEST_XE_MAY',1,120000,'SO_LUONG','LAM_TRON_DONG',DATE_SUB(CURRENT_DATE,INTERVAL 4 MONTH),NULL,NULL UNION ALL
 SELECT 'TEST_O_TO',1,700000,'SO_LUONG','LAM_TRON_DONG',DATE_SUB(CURRENT_DATE,INTERVAL 4 MONTH),NULL,NULL) x
JOIN LOAI_KHOAN_THU l ON l.ma_loai=x.code
WHERE NOT EXISTS(SELECT 1 FROM CAU_HINH_PHI c WHERE c.id_loai_thu=l.id_loai_thu AND c.phien_ban=x.version);

INSERT INTO CAU_HINH_PHI_BAC_THANG(id_cau_hinh,thu_tu,tu_muc,den_muc,don_gia)
SELECT c.id_cau_hinh,x.step_no,x.from_area,x.to_area,x.price
FROM (SELECT 'TEST_LUY_TIEN' code,1 step_no,0.000 from_area,50.000 to_area,1000.00 price UNION ALL
 SELECT 'TEST_LUY_TIEN',2,50.000,NULL,2000.00 UNION ALL
 SELECT 'TEST_CHON_BAC',1,0.000,60.000,1500.00 UNION ALL
 SELECT 'TEST_CHON_BAC',2,60.000,NULL,1200.00) x
JOIN LOAI_KHOAN_THU l ON l.ma_loai=x.code JOIN CAU_HINH_PHI c ON c.id_loai_thu=l.id_loai_thu AND c.phien_ban=1
WHERE NOT EXISTS(SELECT 1 FROM CAU_HINH_PHI_BAC_THANG t WHERE t.id_cau_hinh=c.id_cau_hinh AND t.thu_tu=x.step_no);

DROP TEMPORARY TABLE IF EXISTS tmp_test_manual_apps;
CREATE TEMPORARY TABLE tmp_test_manual_apps(id_cau_hinh BIGINT NOT NULL,id_can_ho BIGINT NOT NULL,tu_ngay DATE NOT NULL,den_ngay DATE NULL,PRIMARY KEY(id_cau_hinh,id_can_ho));
INSERT INTO tmp_test_manual_apps
SELECT c.id_cau_hinh,a.id_can_ho,c.tu_ngay,c.den_ngay
FROM CAU_HINH_PHI c JOIN LOAI_KHOAN_THU l ON l.id_loai_thu=c.id_loai_thu
JOIN CAN_HO a ON LEFT(a.ma_can_ho,5)='TEST_' AND a.ma_can_ho<>'TEST_A301'
WHERE ((l.ma_loai IN ('TEST_QUAN_LY','TEST_WIFI','TEST_LUY_TIEN','TEST_CHON_BAC') AND c.phien_ban=1)
   OR (l.ma_loai='TEST_QUAN_LY' AND c.phien_ban=2)
   OR (l.ma_loai='TH_DIEN' AND c.phien_ban=1 AND a.ma_can_ho='TEST_A101'))
AND NOT EXISTS(SELECT 1 FROM AP_DUNG_PHI d WHERE d.id_cau_hinh=c.id_cau_hinh AND d.id_can_ho=a.id_can_ho);
INSERT INTO AP_DUNG_PHI(id_cau_hinh,id_can_ho,tu_ngay,den_ngay)
SELECT x.id_cau_hinh,x.id_can_ho,x.tu_ngay,x.den_ngay FROM tmp_test_manual_apps x;
DROP TEMPORARY TABLE IF EXISTS tmp_test_manual_apps;

-- Four complete, consecutive calendar-month periods: three history periods and current open.
INSERT INTO KY_THU(ma_ky,ten_ky,tu_ngay,den_ngay,han_nop,trang_thai,chot_luc)
SELECT CONCAT('TEST_',DATE_FORMAT(x.start_date,'%Y%m')),CONCAT('Kỳ thử nghiệm ',DATE_FORMAT(x.start_date,'%m/%Y')),
 x.start_date,DATE_ADD(x.start_date,INTERVAL 1 MONTH),x.due_date,'DANG_LAP',NULL
FROM (SELECT DATE_SUB(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 3 MONTH) start_date,
 DATE_ADD(DATE_SUB(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 3 MONTH),INTERVAL 27 DAY) due_date UNION ALL
 SELECT DATE_SUB(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 2 MONTH),
 DATE_ADD(DATE_SUB(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 2 MONTH),INTERVAL 27 DAY) UNION ALL
 SELECT DATE_SUB(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 1 MONTH),
 DATE_ADD(DATE_SUB(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 1 MONTH),INTERVAL 27 DAY) UNION ALL
 SELECT DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),
 DATE_ADD(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 1 MONTH) UNION ALL
 SELECT DATE_ADD(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 1 MONTH),
 DATE_ADD(DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY),INTERVAL 2 MONTH)) x
WHERE NOT EXISTS(SELECT 1 FROM KY_THU k WHERE k.ma_ky=CONCAT('TEST_',DATE_FORMAT(x.start_date,'%Y%m')));

-- Build source rows before the insert: the KPN trigger locks CAN_HO/KY_THU,
-- so its INSERT...SELECT must read only the temporary map (not those base tables).
DROP TEMPORARY TABLE IF EXISTS tmp_test_manual_kpn;
CREATE TEMPORARY TABLE tmp_test_manual_kpn (
 id_ap_dung BIGINT NOT NULL, id_ky_thu BIGINT NOT NULL, id_can_ho BIGINT NOT NULL,
 id_cau_hinh BIGINT NOT NULL, so_luong DECIMAL(12,3) NOT NULL, don_gia DECIMAL(14,2) NOT NULL,
 so_tien DECIMAL(14,2) NOT NULL, nhom VARCHAR(30) NOT NULL, can_cu JSON NOT NULL,
 PRIMARY KEY(id_ap_dung,id_ky_thu)
);
INSERT INTO tmp_test_manual_kpn
SELECT d.id_ap_dung,k.id_ky_thu,a.id_can_ho,c.id_cau_hinh,
 CASE WHEN c.cach_tinh='CO_DINH' THEN 1 ELSE a.dien_tich END,
 CASE WHEN c.cach_tinh='DIEN_TICH_BAC_THANG' AND c.che_do_bac_thang='CHON_BAC'
      THEN CASE WHEN a.dien_tich>=60 THEN 1200 ELSE 1500 END
      WHEN c.cach_tinh='DIEN_TICH_BAC_THANG' AND c.che_do_bac_thang='LUY_TIEN'
      THEN (LEAST(a.dien_tich,50)*1000+GREATEST(a.dien_tich-50,0)*2000)/a.dien_tich
      ELSE c.don_gia END,
 CASE WHEN c.cach_tinh='CO_DINH' THEN
      CASE WHEN c.quy_tac_lam_tron='LAM_TRON_NGHIN' THEN ROUND(c.don_gia/1000,0)*1000 ELSE ROUND(c.don_gia,0) END
      WHEN c.cach_tinh='DIEN_TICH' THEN
      CASE WHEN c.quy_tac_lam_tron='LAM_TRON_NGHIN' THEN ROUND(a.dien_tich*c.don_gia/1000,0)*1000 ELSE ROUND(a.dien_tich*c.don_gia,0) END
      WHEN c.che_do_bac_thang='CHON_BAC' THEN
      CASE WHEN c.quy_tac_lam_tron='LAM_TRON_NGHIN' THEN ROUND(a.dien_tich*(CASE WHEN a.dien_tich>=60 THEN 1200 ELSE 1500 END)/1000,0)*1000 ELSE ROUND(a.dien_tich*(CASE WHEN a.dien_tich>=60 THEN 1200 ELSE 1500 END),0) END
      ELSE CASE WHEN c.quy_tac_lam_tron='LAM_TRON_NGHIN' THEN ROUND((LEAST(a.dien_tich,50)*1000+GREATEST(a.dien_tich-50,0)*2000)/1000,0)*1000 ELSE ROUND(LEAST(a.dien_tich,50)*1000+GREATEST(a.dien_tich-50,0)*2000,0) END END,
 'DINH_KY',JSON_OBJECT('nguon',c.cach_tinh,'id_ky_thu',k.id_ky_thu,'ngay_tinh',k.tu_ngay,
 'id_can_ho',a.id_can_ho,'dien_tich',a.dien_tich,
 'so_luong_chot',CASE WHEN c.cach_tinh='CO_DINH' THEN 1 ELSE a.dien_tich END,
 'don_gia_chot',CASE WHEN c.cach_tinh='DIEN_TICH_BAC_THANG' AND c.che_do_bac_thang='CHON_BAC' THEN CASE WHEN a.dien_tich>=60 THEN 1200 ELSE 1500 END
   WHEN c.cach_tinh='DIEN_TICH_BAC_THANG' AND c.che_do_bac_thang='LUY_TIEN' THEN (LEAST(a.dien_tich,50)*1000+GREATEST(a.dien_tich-50,0)*2000)/a.dien_tich ELSE c.don_gia END,
 'so_tien',CASE WHEN c.cach_tinh='CO_DINH' THEN c.don_gia WHEN c.cach_tinh='DIEN_TICH' THEN
   CASE WHEN c.quy_tac_lam_tron='LAM_TRON_NGHIN' THEN ROUND(a.dien_tich*c.don_gia/1000,0)*1000 ELSE ROUND(a.dien_tich*c.don_gia,0) END
   WHEN c.che_do_bac_thang='CHON_BAC' THEN CASE WHEN c.quy_tac_lam_tron='LAM_TRON_NGHIN' THEN ROUND(a.dien_tich*(CASE WHEN a.dien_tich>=60 THEN 1200 ELSE 1500 END)/1000,0)*1000 ELSE ROUND(a.dien_tich*(CASE WHEN a.dien_tich>=60 THEN 1200 ELSE 1500 END),0) END
   ELSE CASE WHEN c.quy_tac_lam_tron='LAM_TRON_NGHIN' THEN ROUND((LEAST(a.dien_tich,50)*1000+GREATEST(a.dien_tich-50,0)*2000)/1000,0)*1000 ELSE ROUND(LEAST(a.dien_tich,50)*1000+GREATEST(a.dien_tich-50,0)*2000,0) END END,
 'id_cau_hinh',c.id_cau_hinh,'cach_tinh',c.cach_tinh,'che_do_bac_thang',c.che_do_bac_thang,
 'quy_tac_lam_tron',c.quy_tac_lam_tron,'cac_bac_ap_dung',
 CASE WHEN c.cach_tinh<>'DIEN_TICH_BAC_THANG' THEN JSON_ARRAY()
      WHEN c.che_do_bac_thang='LUY_TIEN' THEN JSON_ARRAY(
        JSON_OBJECT('order',1,'from',0,'to',50,'quantity',LEAST(a.dien_tich,50),'unitPrice',1000,'amount',LEAST(a.dien_tich,50)*1000),
        JSON_OBJECT('order',2,'from',50,'to',NULL,'quantity',GREATEST(a.dien_tich-50,0),'unitPrice',2000,'amount',GREATEST(a.dien_tich-50,0)*2000))
      ELSE JSON_ARRAY(JSON_OBJECT('order',CASE WHEN a.dien_tich>=60 THEN 2 ELSE 1 END,
        'from',CASE WHEN a.dien_tich>=60 THEN 60 ELSE 0 END,'to',CASE WHEN a.dien_tich>=60 THEN NULL ELSE 60 END,
        'quantity',a.dien_tich,'unitPrice',CASE WHEN a.dien_tich>=60 THEN 1200 ELSE 1500 END,
        'amount',a.dien_tich*(CASE WHEN a.dien_tich>=60 THEN 1200 ELSE 1500 END))) END,'testData',TRUE)
FROM KY_THU k JOIN AP_DUNG_PHI d ON 1=1 JOIN CAN_HO a ON a.id_can_ho=d.id_can_ho
JOIN CAU_HINH_PHI c ON c.id_cau_hinh=d.id_cau_hinh JOIN LOAI_KHOAN_THU l ON l.id_loai_thu=c.id_loai_thu
WHERE LEFT(k.ma_ky,5)='TEST_'
AND k.tu_ngay<=DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY)
AND l.ma_loai IN ('TEST_QUAN_LY','TEST_WIFI','TEST_LUY_TIEN','TEST_CHON_BAC')
AND c.phien_ban=1 AND NOT EXISTS(SELECT 1 FROM KHOAN_PHAI_NOP p WHERE p.id_ap_dung=d.id_ap_dung AND p.id_ky_thu=k.id_ky_thu);
INSERT INTO KHOAN_PHAI_NOP(id_ap_dung,id_ky_thu,so_luong_chot,don_gia_chot,so_tien,nhom_thu_chot,can_cu_tinh_chot)
SELECT id_ap_dung,id_ky_thu,so_luong,don_gia,so_tien,nhom,can_cu FROM tmp_test_manual_kpn;

-- Close only the three historical periods after their payables have been inserted.
UPDATE KY_THU SET trang_thai='DA_CHOT',chot_luc=TIMESTAMP(tu_ngay,' 09:00:00')
WHERE LEFT(ma_ky,5)='TEST_' AND chot_luc IS NULL
AND tu_ngay < DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY);
DROP TEMPORARY TABLE IF EXISTS tmp_test_manual_kpn;

-- Exact payment allocations: one fully settled apartment, one partial, one unpaid/overdue.
-- Payments are stable by external reference and totals equal all allocation rows.
DROP TEMPORARY TABLE IF EXISTS tmp_test_manual_alloc;
CREATE TEMPORARY TABLE tmp_test_manual_alloc(
 id_thanh_toan BIGINT NOT NULL,id_khoan_nop BIGINT NOT NULL,so_tien DECIMAL(14,2) NOT NULL,
 PRIMARY KEY(id_thanh_toan,id_khoan_nop));
INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
SELECT a.id_can_ho,acct.id_tai_khoan,'CHUYEN_KHOAN','TEST_TT-FULL',
 SUM(p.so_tien),NOW(),NOW()
FROM CAN_HO a JOIN TAI_KHOAN acct ON acct.ten_dang_nhap='TEST_accountant'
JOIN AP_DUNG_PHI d ON d.id_can_ho=a.id_can_ho JOIN KHOAN_PHAI_NOP p ON p.id_ap_dung=d.id_ap_dung
JOIN KY_THU k ON k.id_ky_thu=p.id_ky_thu
WHERE a.ma_can_ho='TEST_A101' AND LEFT(k.ma_ky,5)='TEST_'
AND NOT EXISTS(SELECT 1 FROM THANH_TOAN t WHERE t.nguon_giao_dich='CHUYEN_KHOAN' AND t.ma_giao_dich_ngoai='TEST_TT-FULL')
GROUP BY a.id_can_ho,acct.id_tai_khoan;
INSERT INTO tmp_test_manual_alloc
SELECT t.id_thanh_toan,p.id_khoan_nop,p.so_tien FROM THANH_TOAN t
JOIN CAN_HO a ON a.id_can_ho=t.id_can_ho JOIN AP_DUNG_PHI d ON d.id_can_ho=a.id_can_ho
JOIN KHOAN_PHAI_NOP p ON p.id_ap_dung=d.id_ap_dung JOIN KY_THU k ON k.id_ky_thu=p.id_ky_thu
JOIN CAU_HINH_PHI c ON c.id_cau_hinh=d.id_cau_hinh JOIN LOAI_KHOAN_THU l ON l.id_loai_thu=c.id_loai_thu
WHERE t.ma_giao_dich_ngoai='TEST_TT-FULL' AND a.ma_can_ho='TEST_A101' AND LEFT(k.ma_ky,5)='TEST_'
AND l.ma_loai IN ('TEST_QUAN_LY','TEST_WIFI','TEST_LUY_TIEN','TEST_CHON_BAC')
AND NOT EXISTS(SELECT 1 FROM PHAN_BO_THANH_TOAN z WHERE z.id_thanh_toan=t.id_thanh_toan AND z.id_khoan_nop=p.id_khoan_nop);
INSERT INTO PHAN_BO_THANH_TOAN(id_thanh_toan,id_khoan_nop,so_tien_phan_bo)
SELECT id_thanh_toan,id_khoan_nop,so_tien FROM tmp_test_manual_alloc;
TRUNCATE TABLE tmp_test_manual_alloc;
INSERT INTO BIEN_NHAN(id_thanh_toan,so_bien_nhan,duong_dan_tep,phat_hanh_luc)
SELECT id_thanh_toan,'TEST_BN-FULL','TEST_/receipts/TEST_BN-FULL.html',NOW() FROM THANH_TOAN t
WHERE t.ma_giao_dich_ngoai='TEST_TT-FULL' AND NOT EXISTS(SELECT 1 FROM BIEN_NHAN b WHERE b.id_thanh_toan=t.id_thanh_toan);

INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
SELECT a.id_can_ho,acct.id_tai_khoan,'TIEN_MAT','TEST_TT-PAST',SUM(p.so_tien),NOW(),NOW()
FROM CAN_HO a JOIN TAI_KHOAN acct ON acct.ten_dang_nhap='TEST_accountant'
JOIN AP_DUNG_PHI d ON d.id_can_ho=a.id_can_ho JOIN KHOAN_PHAI_NOP p ON p.id_ap_dung=d.id_ap_dung
JOIN KY_THU k ON k.id_ky_thu=p.id_ky_thu
WHERE a.ma_can_ho='TEST_A102' AND LEFT(k.ma_ky,5)='TEST_'
AND k.tu_ngay < DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY)
AND NOT EXISTS(SELECT 1 FROM THANH_TOAN t WHERE t.nguon_giao_dich='TIEN_MAT' AND t.ma_giao_dich_ngoai='TEST_TT-PAST')
GROUP BY a.id_can_ho,acct.id_tai_khoan;
INSERT INTO tmp_test_manual_alloc
SELECT t.id_thanh_toan,p.id_khoan_nop,p.so_tien FROM THANH_TOAN t JOIN CAN_HO a ON a.id_can_ho=t.id_can_ho
JOIN AP_DUNG_PHI d ON d.id_can_ho=a.id_can_ho JOIN KHOAN_PHAI_NOP p ON p.id_ap_dung=d.id_ap_dung
JOIN KY_THU k ON k.id_ky_thu=p.id_ky_thu WHERE t.ma_giao_dich_ngoai='TEST_TT-PAST' AND a.ma_can_ho='TEST_A102'
AND LEFT(k.ma_ky,5)='TEST_' AND k.tu_ngay < DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY)
AND NOT EXISTS(SELECT 1 FROM PHAN_BO_THANH_TOAN z WHERE z.id_thanh_toan=t.id_thanh_toan AND z.id_khoan_nop=p.id_khoan_nop);
INSERT INTO PHAN_BO_THANH_TOAN(id_thanh_toan,id_khoan_nop,so_tien_phan_bo)
SELECT id_thanh_toan,id_khoan_nop,so_tien FROM tmp_test_manual_alloc;
TRUNCATE TABLE tmp_test_manual_alloc;

INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
SELECT a.id_can_ho,acct.id_tai_khoan,'VI_DIEN_TU','TEST_TT-PART',100000,NOW(),NOW()
FROM CAN_HO a JOIN TAI_KHOAN acct ON acct.ten_dang_nhap='TEST_accountant'
WHERE a.ma_can_ho='TEST_A102' AND NOT EXISTS(SELECT 1 FROM THANH_TOAN t WHERE t.nguon_giao_dich='VI_DIEN_TU' AND t.ma_giao_dich_ngoai='TEST_TT-PART');
INSERT INTO tmp_test_manual_alloc
SELECT t.id_thanh_toan,p.id_khoan_nop,100000
FROM THANH_TOAN t JOIN CAN_HO a ON a.id_can_ho=t.id_can_ho JOIN AP_DUNG_PHI d ON d.id_can_ho=a.id_can_ho
JOIN KHOAN_PHAI_NOP p ON p.id_ap_dung=d.id_ap_dung JOIN KY_THU k ON k.id_ky_thu=p.id_ky_thu
WHERE t.ma_giao_dich_ngoai='TEST_TT-PART' AND a.ma_can_ho='TEST_A102' AND k.tu_ngay=DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY)
AND p.so_tien>=150000
AND NOT EXISTS(SELECT 1 FROM PHAN_BO_THANH_TOAN z WHERE z.id_thanh_toan=t.id_thanh_toan AND z.id_khoan_nop=p.id_khoan_nop)
AND p.id_khoan_nop=(SELECT MIN(p2.id_khoan_nop) FROM KHOAN_PHAI_NOP p2 JOIN AP_DUNG_PHI d2 ON d2.id_ap_dung=p2.id_ap_dung
 JOIN CAN_HO a2 ON a2.id_can_ho=d2.id_can_ho JOIN KY_THU k2 ON k2.id_ky_thu=p2.id_ky_thu
 WHERE a2.ma_can_ho='TEST_A102' AND k2.tu_ngay=DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY) AND p2.so_tien>=150000);
INSERT INTO PHAN_BO_THANH_TOAN(id_thanh_toan,id_khoan_nop,so_tien_phan_bo)
SELECT id_thanh_toan,id_khoan_nop,so_tien FROM tmp_test_manual_alloc;
TRUNCATE TABLE tmp_test_manual_alloc;
INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
SELECT a.id_can_ho,acct.id_tai_khoan,'CHUYEN_KHOAN','TEST_TT-PART2',50000,NOW(),NOW()
FROM CAN_HO a JOIN TAI_KHOAN acct ON acct.ten_dang_nhap='TEST_accountant'
WHERE a.ma_can_ho='TEST_A102' AND NOT EXISTS(SELECT 1 FROM THANH_TOAN t WHERE t.nguon_giao_dich='CHUYEN_KHOAN' AND t.ma_giao_dich_ngoai='TEST_TT-PART2');
INSERT INTO tmp_test_manual_alloc
SELECT t.id_thanh_toan,pb.id_khoan_nop,50000 FROM THANH_TOAN t
JOIN PHAN_BO_THANH_TOAN pb ON pb.id_thanh_toan=(SELECT id_thanh_toan FROM THANH_TOAN WHERE ma_giao_dich_ngoai='TEST_TT-PART')
JOIN KHOAN_PHAI_NOP p ON p.id_khoan_nop=pb.id_khoan_nop
WHERE t.ma_giao_dich_ngoai='TEST_TT-PART2' AND NOT EXISTS(SELECT 1 FROM PHAN_BO_THANH_TOAN z WHERE z.id_thanh_toan=t.id_thanh_toan AND z.id_khoan_nop=pb.id_khoan_nop);
INSERT INTO PHAN_BO_THANH_TOAN(id_thanh_toan,id_khoan_nop,so_tien_phan_bo)
SELECT id_thanh_toan,id_khoan_nop,so_tien FROM tmp_test_manual_alloc;
TRUNCATE TABLE tmp_test_manual_alloc;
INSERT INTO BIEN_NHAN(id_thanh_toan,so_bien_nhan,duong_dan_tep,phat_hanh_luc)
SELECT id_thanh_toan,'TEST_BN-PART','TEST_/receipts/TEST_BN-PART.html',NOW() FROM THANH_TOAN t
WHERE t.ma_giao_dich_ngoai='TEST_TT-PART' AND NOT EXISTS(SELECT 1 FROM BIEN_NHAN b WHERE b.id_thanh_toan=t.id_thanh_toan);
INSERT INTO BIEN_NHAN(id_thanh_toan,so_bien_nhan,duong_dan_tep,phat_hanh_luc)
SELECT id_thanh_toan,'TEST_BN-PART2','TEST_/receipts/TEST_BN-PART2.html',NOW() FROM THANH_TOAN t
WHERE t.ma_giao_dich_ngoai='TEST_TT-PART2' AND NOT EXISTS(SELECT 1 FROM BIEN_NHAN b WHERE b.id_thanh_toan=t.id_thanh_toan);

-- S10/S11 pending, accepted and rejected evidence, with and without image references.
SET @test_evidence_ap_a102=(SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho='TEST_A102');
SET @test_evidence_ap_b101=(SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho='TEST_B101');
SET @test_evidence_ap_a101=(SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho='TEST_A101');
SET @test_evidence_account_binh=(SELECT id_tai_khoan FROM TAI_KHOAN WHERE ten_dang_nhap='TEST_cudan_tronghan');
SET @test_evidence_account_chi=(SELECT id_tai_khoan FROM TAI_KHOAN WHERE ten_dang_nhap='TEST_cudan_quahan');
SET @test_evidence_account_an=(SELECT id_tai_khoan FROM TAI_KHOAN WHERE ten_dang_nhap='TEST_cudan_khongno');
SET @test_evidence_accountant=(SELECT id_tai_khoan FROM TAI_KHOAN WHERE ten_dang_nhap='TEST_accountant');
SET @test_evidence_kpn_a102=(SELECT MIN(p.id_khoan_nop) FROM KHOAN_PHAI_NOP p JOIN AP_DUNG_PHI d ON d.id_ap_dung=p.id_ap_dung JOIN KY_THU k ON k.id_ky_thu=p.id_ky_thu WHERE d.id_can_ho=@test_evidence_ap_a102 AND k.tu_ngay=DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY) AND p.so_tien>=150000);
SET @test_evidence_kpn_b101=(SELECT MIN(p.id_khoan_nop) FROM KHOAN_PHAI_NOP p JOIN AP_DUNG_PHI d ON d.id_ap_dung=p.id_ap_dung WHERE d.id_can_ho=@test_evidence_ap_b101);
SET @test_evidence_kpn_a101=(SELECT MIN(p.id_khoan_nop) FROM KHOAN_PHAI_NOP p JOIN AP_DUNG_PHI d ON d.id_ap_dung=p.id_ap_dung WHERE d.id_can_ho=@test_evidence_ap_a101);
SET @test_evidence_payment=(SELECT id_thanh_toan FROM THANH_TOAN WHERE ma_giao_dich_ngoai='TEST_TT-PART');
INSERT INTO MINH_CHUNG(id_khoan_nop,id_can_ho,id_nguoi_gui,thong_tin_giao_dich,nguon_giao_dich,ma_giao_dich_ngoai,duong_dan_tep,so_tien_khai_bao,trang_thai,gui_luc,ly_do_tu_choi)
SELECT @test_evidence_kpn_a102,@test_evidence_ap_a102,@test_evidence_account_binh,'TEST_ chờ duyệt có ảnh','CHUYEN_KHOAN','TEST_MC-PENDING-IMAGE','/uploads/evidences/TEST_payment_sample.png',250000,'CHO_DOI_SOAT',NOW(),NULL
WHERE @test_evidence_kpn_a102 IS NOT NULL AND NOT EXISTS(SELECT 1 FROM MINH_CHUNG WHERE nguon_giao_dich='CHUYEN_KHOAN' AND ma_giao_dich_ngoai='TEST_MC-PENDING-IMAGE');
INSERT INTO MINH_CHUNG(id_khoan_nop,id_can_ho,id_nguoi_gui,thong_tin_giao_dich,nguon_giao_dich,ma_giao_dich_ngoai,duong_dan_tep,so_tien_khai_bao,trang_thai,gui_luc,ly_do_tu_choi)
SELECT @test_evidence_kpn_b101,@test_evidence_ap_b101,@test_evidence_account_chi,'TEST_ chờ duyệt không ảnh','CHUYEN_KHOAN','TEST_MC-PENDING-TEXT',NULL,999999,'CHO_DOI_SOAT',NOW(),NULL
WHERE @test_evidence_kpn_b101 IS NOT NULL AND NOT EXISTS(SELECT 1 FROM MINH_CHUNG WHERE nguon_giao_dich='CHUYEN_KHOAN' AND ma_giao_dich_ngoai='TEST_MC-PENDING-TEXT');
INSERT INTO MINH_CHUNG(id_khoan_nop,id_can_ho,id_nguoi_gui,id_thanh_toan,thong_tin_giao_dich,nguon_giao_dich,ma_giao_dich_ngoai,so_tien_khai_bao,trang_thai,gui_luc,ly_do_tu_choi)
SELECT @test_evidence_kpn_a102,@test_evidence_ap_a102,@test_evidence_account_binh,@test_evidence_payment,'TEST_ đã xác nhận','VI_DIEN_TU','TEST_MC-ACCEPTED',100000,'DA_CHAP_NHAN',NOW(),NULL
WHERE @test_evidence_kpn_a102 IS NOT NULL AND @test_evidence_payment IS NOT NULL AND NOT EXISTS(SELECT 1 FROM MINH_CHUNG WHERE ma_giao_dich_ngoai='TEST_MC-ACCEPTED');
INSERT INTO MINH_CHUNG(id_khoan_nop,id_can_ho,id_nguoi_gui,thong_tin_giao_dich,nguon_giao_dich,ma_giao_dich_ngoai,so_tien_khai_bao,trang_thai,gui_luc,ly_do_tu_choi)
SELECT @test_evidence_kpn_b101,@test_evidence_ap_b101,@test_evidence_account_chi,'TEST_ bị từ chối do sai số tiền','CHUYEN_KHOAN','TEST_MC-REJECTED',1,'BI_TU_CHOI',NOW(),'Số tiền không khớp sao kê'
WHERE @test_evidence_kpn_b101 IS NOT NULL AND NOT EXISTS(SELECT 1 FROM MINH_CHUNG WHERE ma_giao_dich_ngoai='TEST_MC-REJECTED');
INSERT INTO MINH_CHUNG(id_khoan_nop,id_can_ho,id_nguoi_gui,thong_tin_giao_dich,nguon_giao_dich,ma_giao_dich_ngoai,so_tien_khai_bao,trang_thai,gui_luc,ly_do_tu_choi)
SELECT @test_evidence_kpn_a101,@test_evidence_ap_a101,@test_evidence_account_an,'TEST_ mã giao dịch trùng payment đã có','CHUYEN_KHOAN','TEST_TT-FULL',500000,'CHO_DOI_SOAT',NOW(),NULL
WHERE @test_evidence_kpn_a101 IS NOT NULL AND NOT EXISTS(SELECT 1 FROM MINH_CHUNG WHERE ma_giao_dich_ngoai='TEST_TT-FULL');

-- Read/unread notifications for current cycle.
INSERT INTO THONG_BAO(id_ky_thu,id_nguoi_tao,loai_thong_bao,tieu_de,noi_dung,tao_luc)
SELECT k.id_ky_thu,a.id_tai_khoan,'THONG_BAO_KY_THU','TEST_ Thông báo kỳ thu','Thông báo thu phí thử nghiệm.',NOW()
FROM KY_THU k JOIN TAI_KHOAN a ON a.ten_dang_nhap='TEST_accountant'
WHERE k.tu_ngay=DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY)
AND NOT EXISTS(SELECT 1 FROM THONG_BAO n WHERE n.tieu_de='TEST_ Thông báo kỳ thu' AND n.id_ky_thu=k.id_ky_thu);
INSERT INTO GUI_THONG_BAO(id_thong_bao,id_can_ho,id_nguoi_nhan,kenh_gui,dia_chi_nhan,trang_thai_gui,gui_luc,doc_luc,noi_dung_gui)
SELECT n.id_thong_bao,a.id_can_ho,u.id_tai_khoan,'IN_APP',u.ten_dang_nhap,'SENT',NOW(),x.read_at,'TEST_ nhắc kỳ thu'
FROM THONG_BAO n JOIN (SELECT 'TEST_A101' apt,'TEST_cudan_khongno' login,NOW() read_at UNION ALL
 SELECT 'TEST_A102','TEST_cudan_tronghan',NULL UNION ALL SELECT 'TEST_B101','TEST_cudan_quahan',NULL) x
JOIN CAN_HO a ON a.ma_can_ho=x.apt JOIN TAI_KHOAN u ON u.ten_dang_nhap=x.login
WHERE n.tieu_de='TEST_ Thông báo kỳ thu'
AND NOT EXISTS(SELECT 1 FROM GUI_THONG_BAO g WHERE g.id_thong_bao=n.id_thong_bao AND g.id_can_ho=a.id_can_ho AND g.kenh_gui='IN_APP' AND g.dia_chi_nhan=u.ten_dang_nhap);

-- Parking: two classes, active and historical registrations, two vehicles in one apartment.
INSERT INTO LOAI_XE(ma_loai_xe,ten_loai_xe,id_loai_thu)
SELECT x.code,x.name,l.id_loai_thu FROM (SELECT 'TEST_XE_MAY' code,'Xe máy thử nghiệm' name,'TEST_XE_MAY' fee UNION ALL SELECT 'TEST_O_TO','Ô tô thử nghiệm','TEST_O_TO') x
JOIN LOAI_KHOAN_THU l ON l.ma_loai=x.fee WHERE NOT EXISTS(SELECT 1 FROM LOAI_XE v WHERE v.ma_loai_xe=x.code);
INSERT INTO PHUONG_TIEN(id_loai_xe,bien_so,mo_ta)
SELECT v.id_loai_xe,x.plate,x.description FROM (SELECT 'TEST_XE_MAY' vehicle,'TEST29A0001' plate,'Xe máy đang gửi' description UNION ALL
 SELECT 'TEST_XE_MAY','TEST29A0002','Xe máy thứ hai cùng căn' UNION ALL SELECT 'TEST_O_TO','TEST30A0001','Ô tô đã kết thúc') x
JOIN LOAI_XE v ON v.ma_loai_xe=x.vehicle WHERE NOT EXISTS(SELECT 1 FROM PHUONG_TIEN p WHERE p.bien_so=x.plate);
DROP TEMPORARY TABLE IF EXISTS tmp_test_manual_parking;
CREATE TEMPORARY TABLE tmp_test_manual_parking(id_can_ho BIGINT NOT NULL,id_phuong_tien BIGINT NOT NULL,tu_ngay DATE NOT NULL,den_ngay DATE NULL,PRIMARY KEY(id_phuong_tien,tu_ngay));
INSERT INTO tmp_test_manual_parking
SELECT a.id_can_ho,p.id_phuong_tien,DATE_SUB(CURRENT_DATE,INTERVAL 1 YEAR),NULL
FROM CAN_HO a JOIN PHUONG_TIEN p ON p.bien_so IN ('TEST29A0001','TEST29A0002')
WHERE a.ma_can_ho='TEST_A101' AND NOT EXISTS(SELECT 1 FROM DANG_KY_GUI_XE d WHERE d.id_phuong_tien=p.id_phuong_tien);
INSERT INTO tmp_test_manual_parking
SELECT a.id_can_ho,p.id_phuong_tien,DATE_SUB(CURRENT_DATE,INTERVAL 2 YEAR),DATE_SUB(CURRENT_DATE,INTERVAL 1 YEAR)
FROM CAN_HO a JOIN PHUONG_TIEN p ON p.bien_so='TEST30A0001'
WHERE a.ma_can_ho='TEST_B201' AND NOT EXISTS(SELECT 1 FROM DANG_KY_GUI_XE d WHERE d.id_phuong_tien=p.id_phuong_tien);
INSERT INTO DANG_KY_GUI_XE(id_can_ho,id_phuong_tien,tu_ngay,den_ngay)
SELECT id_can_ho,id_phuong_tien,tu_ngay,den_ngay FROM tmp_test_manual_parking;
DROP TEMPORARY TABLE IF EXISTS tmp_test_manual_parking;

-- Utilities: one confirmed receivable and unconfirmed drafts.
SET @test_utility_apartment=(SELECT id_can_ho FROM CAN_HO WHERE ma_can_ho='TEST_A101');
SET @test_utility_period=(SELECT id_ky_thu FROM KY_THU WHERE tu_ngay=DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY) AND LEFT(ma_ky,5)='TEST_');
SET @test_utility_config=(SELECT c.id_cau_hinh FROM CAU_HINH_PHI c JOIN LOAI_KHOAN_THU l ON l.id_loai_thu=c.id_loai_thu WHERE l.ma_loai='TH_DIEN' AND c.phien_ban=1);
SET @test_utility_application=(SELECT id_ap_dung FROM AP_DUNG_PHI WHERE id_cau_hinh=@test_utility_config AND id_can_ho=@test_utility_apartment ORDER BY id_ap_dung LIMIT 1);
INSERT INTO KHOAN_PHAI_NOP(id_ap_dung,id_ky_thu,so_luong_chot,don_gia_chot,so_tien,nhom_thu_chot,can_cu_tinh_chot)
SELECT @test_utility_application,@test_utility_period,1,360000,360000,'THU_HO',JSON_OBJECT('nguon','THU_HO_TIEN_ICH',
 'id_ky_thu',@test_utility_period,'id_can_ho',@test_utility_apartment,'so_luong_chot',1,
 'don_gia_chot',360000,'so_tien',360000,'id_cau_hinh',@test_utility_config,'cach_tinh','THU_HO',
 'quy_tac_lam_tron','LAM_TRON_DONG','testData',TRUE)
WHERE @test_utility_application IS NOT NULL AND @test_utility_period IS NOT NULL
AND NOT EXISTS(SELECT 1 FROM KHOAN_PHAI_NOP p WHERE p.id_ap_dung=@test_utility_application AND p.id_ky_thu=@test_utility_period);
SET @test_utility_payable=(SELECT id_khoan_nop FROM KHOAN_PHAI_NOP WHERE id_ap_dung=@test_utility_application AND id_ky_thu=@test_utility_period);
SET @test_accountant=(SELECT id_tai_khoan FROM TAI_KHOAN WHERE ten_dang_nhap='TEST_accountant');
INSERT INTO THANH_TOAN(id_can_ho,id_nguoi_xac_nhan,nguon_giao_dich,ma_giao_dich_ngoai,so_tien_thuc_nhan,nhan_luc,xac_nhan_luc)
SELECT @test_utility_apartment,@test_accountant,'TIEN_MAT','TEST_TT-UTILITY',360000,NOW(),NOW()
WHERE @test_utility_payable IS NOT NULL AND @test_accountant IS NOT NULL
AND NOT EXISTS(SELECT 1 FROM THANH_TOAN WHERE nguon_giao_dich='TIEN_MAT' AND ma_giao_dich_ngoai='TEST_TT-UTILITY');
SET @test_utility_payment=(SELECT id_thanh_toan FROM THANH_TOAN WHERE nguon_giao_dich='TIEN_MAT' AND ma_giao_dich_ngoai='TEST_TT-UTILITY');
INSERT INTO PHAN_BO_THANH_TOAN(id_thanh_toan,id_khoan_nop,so_tien_phan_bo)
SELECT @test_utility_payment,@test_utility_payable,360000
WHERE @test_utility_payment IS NOT NULL AND @test_utility_payable IS NOT NULL
AND NOT EXISTS(SELECT 1 FROM PHAN_BO_THANH_TOAN WHERE id_thanh_toan=@test_utility_payment AND id_khoan_nop=@test_utility_payable);
INSERT INTO BIEN_NHAN(id_thanh_toan,so_bien_nhan,duong_dan_tep,phat_hanh_luc)
SELECT @test_utility_payment,'TEST_BN-UTILITY','TEST_/receipts/TEST_BN-UTILITY.html',NOW()
WHERE @test_utility_payment IS NOT NULL
AND NOT EXISTS(SELECT 1 FROM BIEN_NHAN WHERE id_thanh_toan=@test_utility_payment);
INSERT INTO THU_HO_TIEN_ICH(id_ky_thu,id_can_ho,loai_dich_vu,nha_cung_cap,ma_khach_hang,chi_so_cu,chi_so_moi,so_tien,id_khoan_nop)
SELECT k.id_ky_thu,a.id_can_ho,x.service,x.provider,x.customer,x.old_index,x.new_index,x.amount,x.payable
FROM (SELECT 'TEST_A101' apt,'DIEN' service,'Điện lực Hà Nội' provider,'TEST_E-001' customer,1200.000 old_index,1320.000 new_index,360000.00 amount,NULL payable UNION ALL
 SELECT 'TEST_A102','NUOC','Công ty Nước sạch','TEST_W-002',350.000,368.000,210000.00,NULL UNION ALL
 SELECT 'TEST_B101','INTERNET','Nhà mạng thử nghiệm','TEST_I-003',NULL,NULL,180000.00,NULL) x
JOIN CAN_HO a ON a.ma_can_ho=x.apt
JOIN KY_THU k ON k.tu_ngay=DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY) AND LEFT(k.ma_ky,5)='TEST_'
WHERE NOT EXISTS(SELECT 1 FROM THU_HO_TIEN_ICH r WHERE r.id_ky_thu=k.id_ky_thu AND r.id_can_ho=a.id_can_ho AND r.loai_dich_vu=x.service);
UPDATE THU_HO_TIEN_ICH r JOIN CAN_HO a ON a.id_can_ho=r.id_can_ho JOIN KY_THU k ON k.id_ky_thu=r.id_ky_thu
JOIN AP_DUNG_PHI d ON d.id_can_ho=a.id_can_ho JOIN CAU_HINH_PHI c ON c.id_cau_hinh=d.id_cau_hinh
JOIN LOAI_KHOAN_THU l ON l.id_loai_thu=c.id_loai_thu AND l.ma_loai='TH_DIEN'
JOIN KHOAN_PHAI_NOP p ON p.id_ap_dung=d.id_ap_dung AND p.id_ky_thu=k.id_ky_thu
SET r.id_khoan_nop=p.id_khoan_nop WHERE a.ma_can_ho='TEST_A101' AND r.loai_dich_vu='DIEN'
AND k.tu_ngay=DATE_SUB(CURRENT_DATE,INTERVAL DAYOFMONTH(CURRENT_DATE)-1 DAY);

-- TEST voluntary fee config exists for registration API; keep it outside automatic obligations.
INSERT INTO CAU_HINH_PHI(id_loai_thu,phien_ban,don_gia,cach_tinh,chu_ky,quy_tac_lam_tron,tu_ngay)
SELECT l.id_loai_thu,2,50000,'SO_TIEN_CO_DINH','THANG','LAM_TRON_DONG',DATE_SUB(CURRENT_DATE,INTERVAL 4 MONTH)
FROM LOAI_KHOAN_THU l WHERE l.ma_loai='TEST_QUY_TU_NGUYEN'
AND NOT EXISTS(SELECT 1 FROM CAU_HINH_PHI c WHERE c.id_loai_thu=l.id_loai_thu AND c.phien_ban=2);
