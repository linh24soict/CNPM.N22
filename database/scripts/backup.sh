#!/usr/bin/env bash
set -euo pipefail

: "${DB_NAME:=bluemoon}"
: "${DB_HOST:=127.0.0.1}"
: "${DB_PORT:=3306}"
: "${DB_USER:=root}"
: "${BACKUP_DIR:=./backups}"

command -v mysqldump >/dev/null || { echo "ERROR: mysqldump not found" >&2; exit 1; }
mkdir -p "$BACKUP_DIR"
STAMP="$(date +%Y%m%d_%H%M%S)"
OUT="$BACKUP_DIR/${DB_NAME}_${STAMP}.sql"

# Password is read by the MySQL client from MYSQL_PWD or a local option file;
# do not put credentials directly in this script or commit them.
mysqldump --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
  --single-transaction --routines --triggers --events --hex-blob \
  --default-character-set=utf8mb4 "$DB_NAME" > "$OUT"

echo "Backup created: $OUT"
