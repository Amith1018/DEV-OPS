#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/carepulse/backend"
ENV_FILE="/etc/carepulse/backend.env"

echo "[CarePulse] Running database migrations and starting backend services..."

if [ -f "${ENV_FILE}" ]; then
  set -a
  # shellcheck disable=SC1090
  source "${ENV_FILE}"
  set +a
fi

cd "${APP_DIR}"

# Run non-destructive Flask-Migrate upgrade when database is configured
if [ "${RUN_MIGRATIONS:-true}" = "true" ]; then
  "${APP_DIR}/venv/bin/flask" --app run.py db upgrade || {
    echo "[CarePulse] Warning: flask db upgrade failed or database already initialized."
  }
fi

systemctl daemon-reload
systemctl restart carepulse-gunicorn
systemctl restart nginx

echo "[CarePulse] Services restarted."
