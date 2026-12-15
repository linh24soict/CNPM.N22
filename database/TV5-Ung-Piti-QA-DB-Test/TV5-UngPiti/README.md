# TV5 – Ung Piti (QA/DB/Test)

Đây là gói file công việc TV5 để chép vào repository CNPM.N22 đã clone sẵn. Không phải repository mới và không tự động push lên GitHub.

Các file trong gói:
- `database/schema.sql`: bản SQL BLUEMOON người dùng đã cung cấp.
- `database/normalization/README.md`: báo cáo rà soát 1NF/2NF/3NF và các điểm cần xác nhận.
- `database/scripts/backup.sh`, `restore.sh`: backup/restore MySQL.
- `tests/database/schema_smoke_test.sh`: kiểm tra các bảng cốt lõi.
- `.github/workflows/database-smoke-test.yml`: CI import schema và chạy smoke test.
- `docs/tv5-sprint1-deliverables.md`: mô tả bàn giao.

Trước khi chép `database/schema.sql` vào repository nhóm, kiểm tra với TV2/TV3 rằng đây là schema đã thống nhất. Không chạy restore trên database dùng chung/production.
