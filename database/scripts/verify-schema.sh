#!/usr/bin/env bash
set -Eeuo pipefail
: "${MYSQL_DATABASE:=cnpm_n22}"
: "${MYSQL_HOST:=127.0.0.1}"
: "${MYSQL_PORT:=3306}"
: "${MYSQL_USER:=root}"
: "${MYSQL_PASSWORD:?Set MYSQL_PASSWORD before running verification.}"
[[ "$MYSQL_DATABASE" =~ ^[A-Za-z0-9_]+$ ]] || { echo "Invalid MYSQL_DATABASE identifier." >&2; exit 2; }
command -v mysql >/dev/null 2>&1 || { echo "ERROR: mysql client is not installed." >&2; exit 1; }

found="$(MYSQL_PWD="$MYSQL_PASSWORD" mysql --batch --skip-column-names \
  --host="$MYSQL_HOST" --port="$MYSQL_PORT" --user="$MYSQL_USER" \
  -e "SELECT SCHEMA_NAME FROM INFORMATION_SCHEMA.SCHEMATA WHERE SCHEMA_NAME='${MYSQL_DATABASE}';")"
[[ "$found" == "$MYSQL_DATABASE" ]] || { echo "Database '$MYSQL_DATABASE' does not exist." >&2; exit 1; }
count="$(MYSQL_PWD="$MYSQL_PASSWORD" mysql --batch --skip-column-names \
  --host="$MYSQL_HOST" --port="$MYSQL_PORT" --user="$MYSQL_USER" "$MYSQL_DATABASE" \
  -e "SELECT COUNT(*) FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA='${MYSQL_DATABASE}';")"
echo "Database exists: $MYSQL_DATABASE"
echo "Current table count: $count"
echo "NOTE: zero tables is expected until the project schema is implemented."
