# TV5 – Sprint 1 deliverables

**Owner:** Ung Piti (TV5)  
**Branch:** `tv5/chore/db-backup-test-setup`

## Scope

- Review the original BLUEMOON SQL schema and document normalization considerations.
- Provide MySQL backup and restore scripts.
- Provide a database schema smoke test and GitHub Actions workflow.

## Files

- `database/schema.sql`: source schema supplied for BLUEMOON.
- `database/normalization/README.md`: normalization review and open questions.
- `database/scripts/backup.sh`: logical backup including routines, triggers and events.
- `database/scripts/restore.sh`: guarded SQL import; confirm target database before import.
- `tests/database/schema_smoke_test.sh`: checks required base tables.
- `.github/workflows/database-smoke-test.yml`: imports schema into MySQL 8.0 and runs smoke test.

## Validation status

The scripts and workflow are prepared. CI execution and a real restore drill must be run in the team's repository before reporting PASS. The smoke test checks schema presence, not all business rules.

## Run locally

```bash
mysql -u root -p -e "CREATE DATABASE bluemoon_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p bluemoon_test < database/schema.sql
DB_NAME=bluemoon_test DB_USER=root tests/database/schema_smoke_test.sh
```
