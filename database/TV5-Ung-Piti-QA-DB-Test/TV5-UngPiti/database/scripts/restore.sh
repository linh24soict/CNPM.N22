#!/usr/bin/env bash
set -euo pipefail

: "${DB_NAME:=bluemoon}"
: "${DB_HOST:=127.0.0.1}"
: "${DB_PORT:=3306}"
: "${DB_USER:=root}"

if [[ $# -ne 1 || ! -f "$1" ]]; then
  echo "Usage: DB_NAME=bluemoon $0 path/to/backup.sql" >&2
  exit 2
fi

printf 'WARNING: this imports SQL into database %s on %s:%s. Continue? [y/N] ' "$DB_NAME" "$DB_HOST" "$DB_PORT"
read -r CONFIRM
[[ "$CONFIRM" == "y" || "$CONFIRM" == "Y" ]] || { echo "Restore cancelled."; exit 1; }

mysql --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
  --default-character-set=utf8mb4 "$DB_NAME" < "$1"
echo "Restore import completed into: $DB_NAME"
