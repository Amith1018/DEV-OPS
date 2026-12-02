#!/usr/bin/env bash
set -euo pipefail

echo "[CarePulse] Stopping Gunicorn service gracefully..."
if systemctl is-active --quiet carepulse-gunicorn; then
  systemctl stop carepulse-gunicorn
fi
echo "[CarePulse] Gunicorn stopped."
