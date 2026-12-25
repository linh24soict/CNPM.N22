# 4. Danh sách User Stories & Tiêu chí Chấp nhận (US01 – US15)

## EP01: Quản lý tòa nhà và hồ sơ cư dân
* **US01 (Ban quản lý — Must Have)**: Là một Ban quản lý, tôi muốn quản lý tập trung danh sách tòa nhà, tầng, căn hộ và trạng thái sử dụng để tra cứu và theo dõi cấu trúc chung cư thống nhất.
  * `AC01`: Tạo, cập nhật và tra cứu được tòa nhà, tầng và căn hộ.
  * `AC02`: Mỗi căn hộ được gắn đúng tòa nhà và tầng.
  * `AC03`: Trạng thái sử dụng của căn hộ được lưu và hiển thị.
  * `AC04`: Hệ thống không cho phép trùng mã căn hộ trong cùng phạm vi quản lý.
* **US02 (Ban quản lý — Must Have)**: Là một Ban quản lý, tôi muốn lưu thông tin chủ sở hữu, hộ gia đình và cư dân của từng căn hộ để quản lý hồ sơ cư trú đầy đủ.
  * `AC01`: Lưu được hồ sơ chủ sở hữu, hộ gia đình và cư dân.
  * `AC02`: Mỗi hồ sơ được gắn với đúng căn hộ.
  * `AC03`: Phân biệt được chủ sở hữu với người đang cư trú.
  * `AC04`: Người không có quyền không được xem hoặc sửa hồ sơ.
* **US03 (Ban quản lý — Must Have)**: Là một Ban quản lý, tôi muốn cập nhật việc chuyển đến, chuyển đi và thay đổi thành viên để theo dõi đúng tình trạng cư trú và lịch sử biến động.
  * `AC01`: Ghi nhận được chuyển đến, chuyển đi và thay đổi thành viên.
  * `AC02`: Mỗi thay đổi có thời điểm hiệu lực.
  * `AC03`: Thông tin hiện tại của căn hộ được cập nhật sau khi thay đổi hợp lệ.
  * `AC04`: Tra cứu được lịch sử thay đổi mà không ghi đè dấu vết cũ.

## EP02: Cấu hình và lập khoản thu
* **US04 (Kế toán — Must Have)**: Là một Kế toán, tôi muốn cấu hình loại khoản thu, mức thu, kỳ thu và đối tượng áp dụng để quản lý các khoản phí thống nhất.
  * `AC01`: Tạo và cập nhật được danh mục khoản thu.
  * `AC02`: Cấu hình được đơn giá, chu kỳ và thời gian áp dụng.
  * `AC03`: Phân biệt được khoản bắt buộc, khoản thu hộ và khoản tự nguyện.
  * `AC04`: Thay đổi cấu hình không làm sai lệch khoản thu đã chốt.
* **US05 (Kế toán — Must Have)**: Là một Kế toán, tôi muốn hệ thống tính phí dịch vụ định kỳ theo diện tích và đơn giá được cấu hình để giảm sai sót khi tính phí cho từng căn hộ.
  * `AC01`: Lấy đúng diện tích căn hộ và đơn giá của kỳ áp dụng.
  * `AC02`: Tính số tiền theo công thức đã được xác nhận.
  * `AC03`: Áp dụng thống nhất quy tắc làm tròn.
  * `AC04`: Lưu được căn cứ tính để phục vụ đối chiếu.
* **US06 (Kế toán — Must Have)**: Là một Kế toán, tôi muốn lập kỳ thu và phát sinh danh sách khoản phải nộp cho từng căn hộ để quản lý nghĩa vụ thanh toán theo kỳ.
  * `AC01`: Tạo được kỳ thu với thời gian và hạn nộp hợp lệ.
  * `AC02`: Phát sinh đúng khoản phải nộp cho các căn hộ thuộc phạm vi áp dụng.
  * `AC03`: Mỗi khoản thu truy vết được căn hộ, kỳ thu và cấu hình nguồn.
  * `AC04`: Không phát sinh trùng cùng khoản thu cho một căn hộ trong cùng kỳ.
* **US07 (Cư dân / Chủ hộ — Must Have)**: Là một Cư dân hoặc Chủ hộ, tôi muốn xem rõ từng khoản phí, cách tính, hạn nộp và tổng phải thanh toán để kiểm tra nghĩa vụ của căn hộ.
  * `AC01`: Hiển thị từng khoản phí và số tiền tương ứng.
  * `AC02`: Hiển thị căn cứ tính và hạn nộp.
  * `AC03`: Tổng phải thanh toán bằng tổng các khoản áp dụng.
  * `AC04`: Khoản tự nguyện được phân biệt rõ với khoản bắt buộc.

## EP03: Thông báo, thanh toán và công nợ
* **US08 (Ban quản lý / Kế toán — Must Have)**: Là một Ban quản lý hoặc Kế toán, tôi muốn gửi thông báo kỳ thu và nhắc các căn hộ chưa thanh toán để hạn chế bỏ sót và chậm nộp.
  * `AC01`: Chọn được kỳ thu và các căn hộ cần thông báo.
  * `AC02`: Thông báo hiển thị khoản phải nộp và hạn nộp.
  * `AC03`: Chỉ nhắc các khoản chưa thanh toán hoặc đã quá hạn.
  * `AC04`: Hệ thống lưu trạng thái gửi theo kênh được cấu hình.
* **US09 (Cư dân / Chủ hộ — Must Have)**: Là một Cư dân hoặc Chủ hộ, tôi muốn tra cứu lịch sử đã nộp và các khoản còn phải nộp để theo dõi tình hình thanh toán của căn hộ mình.
  * `AC01`: Hiển thị lịch sử khoản đã thanh toán theo kỳ.
  * `AC02`: Hiển thị các khoản còn nợ và trạng thái hiện tại.
  * `AC03`: Có thể lọc theo kỳ thu hoặc loại khoản thu.
  * `AC04`: Chỉ hiển thị dữ liệu căn hộ được phân quyền.
* **US10 (Cư dân / Chủ hộ — Must Have)**: Là một Cư dân hoặc Chủ hộ, tôi muốn gửi thông tin chuyển khoản hoặc ảnh minh chứng để Kế toán kiểm tra giao dịch thanh toán.
  * `AC01`: Gửi được thông tin giao dịch hoặc tệp minh chứng hợp lệ.
  * `AC02`: Minh chứng được gắn với đúng căn hộ, kỳ thu và khoản phải nộp.
  * `AC03`: Sau khi gửi, minh chứng ở trạng thái chờ đối soát.
  * `AC04`: Việc gửi minh chứng không tự động chuyển khoản thu sang đã thanh toán.
* **US11 (Kế toán — Must Have)**: Là một Kế toán, tôi muốn đối soát giao dịch và xác nhận tiền thực nhận để cập nhật trạng thái thanh toán và công nợ chính xác.
  * `AC01`: Xem được khoản phải thu và minh chứng liên quan.
  * `AC02`: Ghi nhận được số tiền thực nhận và mã giao dịch.
  * `AC03`: Cập nhật trạng thái khoản thu sau khi xác nhận hợp lệ.
  * `AC04`: Lưu người xác nhận và thời điểm xác nhận; không ghi nhận trùng giao dịch.
* **US12 (Kế toán — Must Have)**: Là một Kế toán, tôi muốn lưu biên nhận và lịch sử giao dịch để tra cứu và đối chiếu khi có thắc mắc.
  * `AC01`: Lưu được biên nhận hoặc chứng từ của giao dịch đã xác nhận.
  * `AC02`: Biên nhận được gắn đúng căn hộ, kỳ thu và giao dịch.
  * `AC03`: Tra cứu và tải lại được biên nhận theo quyền.
  * `AC04`: Lịch sử giao dịch đã xác nhận không bị sửa hoặc xóa tùy tiện.

## EP04: Báo cáo thu phí và công nợ
* **US13 (Ban quản trị / Kế toán — Must Have)**: Là một Ban quản trị hoặc Kế toán, tôi muốn xem báo cáo số phải thu, đã thu và còn nợ để theo dõi kết quả thu phí và đối chiếu công nợ.
  * `AC01`: Tổng hợp đúng số phải thu, đã thu và còn nợ.
  * `AC02`: Lọc được theo kỳ, loại phí, căn hộ và trạng thái.
  * `AC03`: Số liệu báo cáo khớp với các khoản thu và giao dịch đã xác nhận.
  * `AC04`: Xuất được dữ liệu báo cáo theo định dạng được hỗ trợ.

## EP05: Dịch vụ mở rộng
* **US14 (Ban quản lý — Could Have)**: Là một Ban quản lý, tôi muốn theo dõi phương tiện đăng ký của từng căn hộ và phí gửi xe để quản lý dịch vụ gửi xe khi phạm vi mở rộng được phê duyệt.
  * `AC01`: Lưu được thông tin phương tiện và căn hộ đăng ký.
  * `AC02`: Theo dõi được trạng thái hiệu lực của đăng ký.
  * `AC03`: Gắn được loại và mức phí gửi xe áp dụng.
  * `AC04`: Chức năng chỉ đưa vào triển khai sau khi phạm vi được xác nhận.
* **US15 (Ban quản lý / Kế toán — Could Have)**: Là một Ban quản lý hoặc Kế toán, tôi muốn ghi nhận chỉ số hoặc dữ liệu điện nước từ nguồn cung cấp để lập khoản thu hộ khi phạm vi mở rộng được phê duyệt.
  * `AC01`: Nhập hoặc tiếp nhận được dữ liệu điện nước từ nguồn đã xác định.
  * `AC02`: Dữ liệu được gắn đúng căn hộ và kỳ ghi nhận.
  * `AC03`: Khoản thu hộ được tính từ dữ liệu và quy tắc đã xác nhận.
  * `AC04`: Hệ thống không mặc định tự đọc ảnh công tơ khi chưa có yêu cầu và giải pháp được duyệt.
