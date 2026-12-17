#!/usr/bin/env bash
set -euo pipefail

: "${DB_NAME:=bluemoon_test}"
: "${DB_HOST:=127.0.0.1}"
: "${DB_PORT:=3306}"
: "${DB_USER:=root}"

command -v mysql >/dev/null || { echo "ERROR: mysql client not found" >&2; exit 1; }

# This test expects the schema to have been imported into a disposable test DB.
TABLE_COUNT="$(mysql --batch --skip-column-names --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
  -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='${DB_NAME}' AND table_type='BASE TABLE';")"

if [[ "$TABLE_COUNT" -lt 1 ]]; then
  echo "FAIL: no base tables found in ${DB_NAME}" >&2
  exit 1
fi

for REQUIRED in TOA_NHA CAN_HO CA_NHAN TAI_KHOAN VAI_TRO TAI_KHOAN_VAI_TRO KY_THU KHOAN_PHAI_NOP THANH_TOAN PHUONG_TIEN DANG_KY_GUI_XE; do
  EXISTS="$(mysql --batch --skip-column-names --host="$DB_HOST" --port="$DB_PORT" --user="$DB_USER" \
    -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='${DB_NAME}' AND table_name='${REQUIRED}';")"
  [[ "$EXISTS" == "1" ]] || { echo "FAIL: missing table ${REQUIRED}" >&2; exit 1; }
done

echo "PASS: ${TABLE_COUNT} base tables found; required tables exist in ${DB_NAME}."
