# Database smoke test

Requires MySQL 8.0.16+ and the schema imported into a **disposable** database named `bluemoon_test` (or `DB_NAME`).

Example:

```bash
mysql -u root -p -e "CREATE DATABASE bluemoon_test CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p bluemoon_test < database/schema.sql
DB_NAME=bluemoon_test DB_USER=root tests/database/schema_smoke_test.sh
```

The smoke test checks table presence only. Business-rule tests for triggers/procedures should be added once the team confirms seed data and expected scenarios. Never run destructive restore tests against a shared or production database.
