#!/usr/bin/env bash
# Starts what the end-to-end tests drive: the API from a built actin_pwa_backend
# checkout and the built member app as static files. Postgres and Redis must already
# be running (CI uses service containers; locally, docker compose in the backend).
#
#   ACTIN_BACKEND_DIR=../actin_pwa_backend   backend checkout with dist/ (pnpm build)
#   APP_DIST=.output/public                  member app built with APP_BACKEND=$E2E_API_URL
#   DATABASE_URL, REDIS_CONNECTION           test databases (defaults below)
#
# Logs and PIDs go to e2e/.stack/. Stop everything with e2e/scripts/stop-stack.sh.
set -euo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
state="$here/.stack"
mkdir -p "$state"

: "${ACTIN_BACKEND_DIR:?set ACTIN_BACKEND_DIR to an actin_pwa_backend checkout with dist/}"
: "${APP_DIST:=$here/../.output/public}"
: "${API_PORT:=8080}"
: "${APP_PORT:=3000}"
export DATABASE_URL="${DATABASE_URL:-postgres://postgres:postgres@localhost:5432/actin_e2e}"
export REDIS_CONNECTION="${REDIS_CONNECTION:-redis://localhost:6379}"

[ -f "$ACTIN_BACKEND_DIR/dist/main.js" ] || { echo "No $ACTIN_BACKEND_DIR/dist/main.js: run pnpm build there first." >&2; exit 1; }
[ -f "$APP_DIST/index.html" ] || { echo "No $APP_DIST/index.html: run pnpm generate first." >&2; exit 1; }

# MOCK_OTP keeps sign-in codes in Redis instead of texting them; the tests read
# them from there. MinIO is not used by these screens.
(
  cd "$ACTIN_BACKEND_DIR"
  PORT="$API_PORT" IS_DEV=true MOCK_OTP=true NODE_CLUSTER=false \
  JWT_SECRET_KEY="${JWT_SECRET_KEY:-e2e-$(date +%s)}" \
  MINIO_SERVER=minio.invalid AI_PROVIDER= \
    nohup node dist/main > "$state/api.log" 2>&1 &
  echo $! > "$state/api.pid"
)

# -s: single-page app fallback, as nginx does in the image.
nohup npx -y serve@14.2.4 -s -l "$APP_PORT" "$APP_DIST" > "$state/app.log" 2>&1 &
echo $! > "$state/app.pid"

wait_for() {
  for _ in $(seq 1 90); do
    if curl -s -o /dev/null "$1"; then return 0; fi
    sleep 1
  done
  echo "$2 did not start; last log lines:" >&2
  tail -50 "$3" >&2
  exit 1
}
wait_for "http://localhost:$API_PORT/auth/info" "The API" "$state/api.log"
wait_for "http://localhost:$APP_PORT/" "The member app" "$state/app.log"
echo "API on :$API_PORT, app on :$APP_PORT (logs in $state)"
