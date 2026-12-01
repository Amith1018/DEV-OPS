#!/usr/bin/env bash
set -euo pipefail

echo "[CarePulse] Validating local Nginx -> Gunicorn -> RDS health endpoint..."
for attempt in $(seq 1 10); do
  if curl -fsS "http://127.0.0.1/health" | grep -q '"healthy"'; then
    echo "[CarePulse] Health validation succeeded on attempt ${attempt}."
    exit 0
  fi
  sleep 3
done

echo "[CarePulse] Health validation failed after 10 attempts."
systemctl status carepulse-gunicorn --no-pager || true
exit 1
