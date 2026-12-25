# 1. Product Vision & Kịch bản Nghiệp vụ — BlueMoon (CNPM.N22)

## 1.1. Tuyên bố tầm nhìn (Product Vision)
* **Đối tượng sử dụng**: Quản trị viên (`ADMIN`), Ban Quản Lý (`MANAGER`), Kế Toán (`ACCOUNTANT`) và Cư Dân (`RESIDENT`) tại chung cư BlueMoon.
* **Giải pháp**: Ứng dụng Desktop đa nền tảng (Electron + React + Ant Design) kết nối REST API (Java 21 + Spring Boot 4.2 + Spring Security JWT) và cơ sở dữ liệu MySQL 8.x (Flyway V1–V12).
* **Giá trị mang lại**: Thay thế quy trình sổ sách/Excel thủ công bằng hệ thống tập trung, tự động tính phí theo cấu hình, đối soát thanh toán minh bạch và xuất biên nhận PDF điện tử.

## 1.2. Mục tiêu đo lường
* **MT-01**: Hoàn thành 100% 15 nhóm chức năng nghiệp vụ (`S00–S15`) chạy thông suốt từ đầu đến cuối.
* **MT-02**: Tính phí, làm tròn và đối soát công nợ chính xác; tỷ lệ kiểm thử tự động đạt ≥ 95%.
* **MT-03**: Bảo vệ 100% API bằng JWT & RBAC; tự động khóa tài khoản sau 5 lần đăng nhập sai liên tiếp.
* **MT-04**: Phản hồi API dưới 1 giây và đóng gói được bộ cài Desktop `.exe` / `.dmg`.

## 1.3. Tổng hợp Kịch bản Hiện trạng (AS-IS) vs Viễn cảnh (Visionary)

| Bước quy trình | Hiện trạng (AS-IS) & Điểm nghẽn | Giải pháp Viễn cảnh (Visionary) trên BlueMoon |
| :--- | :--- | :--- |
| **Quản lý tòa nhà, căn hộ & cư trú** | Hồ sơ giấy, nhiều bản Excel rời rạc, khó theo dõi lịch sử chuyển đi/đến và chủ sở hữu. | Quản lý tập trung danh mục tòa nhà, căn hộ, phân biệt chủ sở hữu với cư dân, lưu lịch sử biến động cư trú không ghi đè. |
| **Cấu hình & tính phí định kỳ** | Nhập và tính tay trên Excel, dễ dùng nhầm phiên bản đơn giá hoặc sai công thức diện tích. | Cấu hình tập trung (bắt buộc, thu hộ, tự nguyện), tự động tính theo diện tích/bậc thang và lưu snapshot căn cứ tính. |
| **Thông báo & nộp minh chứng** | Nhắc thủ công qua Zalo/giấy; cư dân gửi ảnh qua chat dễ thất lạc hoặc nhầm lẫn. | Thông báo kỳ thu trong app; cư dân tra cứu công nợ theo căn hộ phân quyền và tải ảnh minh chứng ở trạng thái chờ đối soát. |
| **Đối soát, biên nhận & báo cáo** | Đối chiếu sao kê và viết phiếu thu tay, dễ ghi nhận trùng hoặc chậm cập nhật nợ. | Kế toán đối soát, phân bổ tiền thực nhận trên 1 màn hình, tự động sinh biên nhận PDF và tổng hợp báo cáo thu – nợ. |
# 1. Product Vision (BlueMoon)
- Muc tieu: So hoa quan ly can ho, cu tru, thu phi S00-S15.
- Nen tang: Electron Desktop + Spring Boot + MySQL 8.x.
