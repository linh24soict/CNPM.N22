# Sơ đồ UML BlueMoon

Bộ sơ đồ mô tả chức năng, luồng nghiệp vụ và cách triển khai của phiên bản hiện có trong repository. Các sơ đồ dùng Mermaid để xem trực tiếp trên GitHub hoặc trong trình soạn thảo hỗ trợ Mermaid.

| Loại | Nội dung |
| --- | --- |
| [Use Case](use-case.md) | Vai trò và nhóm chức năng S00–S15 |
| [Activity](activity.md) | Cư dân gửi minh chứng và kế toán đối soát |
| [Class](class.md) | Các khái niệm miền và quan hệ dữ liệu chính |
| [Sequence](sequence.md) | Đăng nhập, cấp JWT và gọi API được bảo vệ |
| [Component](component.md) | Electron, React, REST API, dịch vụ, MySQL và file |
| [Deployment](deployment.md) | Các node khi chạy local hoặc môi trường triển khai |

Sơ đồ lớp là mô hình khái niệm theo schema/API, không thay thế ERD vật lý trong `database/schema.sql` và Flyway.
