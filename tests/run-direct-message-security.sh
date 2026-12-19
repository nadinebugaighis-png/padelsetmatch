#!/usr/bin/env bash
set -euo pipefail
# This database is local, temporary and never uses Cloud connection settings.
ROOT=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d /tmp/direct-message-tests.XXXXXX)
PORT=55473
if [ "$(id -u)" = 0 ]; then
  chown nobody "$TMP"
  AS_USER=(runuser -u nobody --)
else
  AS_USER=()
fi
cleanup() {
  "${AS_USER[@]}" pg_ctl -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap cleanup EXIT
"${AS_USER[@]}" initdb -D "$TMP/data" -A trust --no-locale >/dev/null
"${AS_USER[@]}" pg_ctl -D "$TMP/data" -l "$TMP/server.log" -o "-k $TMP -p $PORT -h ''" -w start >/dev/null
psql -X -h "$TMP" -p "$PORT" -U "$("${AS_USER[@]}" id -un)" -d postgres -v ON_ERROR_STOP=1 -f "$ROOT/tests/direct-message-security.sql"