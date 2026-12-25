# Đối chiếu tác giả commit S00–S01

Đã tìm ba commit placeholder được yêu cầu đối chiếu trong lịch sử nhánh TV1. Git lưu cả ba với cùng author name/email mẫu, không có thông tin định danh đủ để quy chúng cho một thành viên cụ thể.

| Commit | Nội dung | Author name trong Git | Author email trong Git | Người thật |
| --- | --- | --- | --- | --- |
| `fa009e4` | `feat(S00): noi API vao giao dien` | `Ten cua ban` | `email@cua-ban.com` | Chưa xác định |
| `2a1b28e` | `feat(S01): add status filter to account list API` | `Ten cua ban` | `email@cua-ban.com` | Chưa xác định |
| `75f9987` | `feat(S01): complete status filter service, tests and API docs` | `Ten cua ban` | `email@cua-ban.com` | Chưa xác định |

Không thể gán đúng cột thành viên chỉ từ Git history vì đây là thông tin placeholder, không phải email/username GitHub đã xác thực. Nhóm cần xác nhận ai tạo các commit này rồi mới ghi tên người đó vào bảng tổng kết. Không nên tự quy các commit cho người có commit kế tiếp, người merge PR, hoặc thành viên đang làm S00/S01.
