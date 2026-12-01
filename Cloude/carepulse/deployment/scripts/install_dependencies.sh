#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/opt/carepulse/backend"
DEPLOY_DIR="/opt/carepulse/deployment"
ENV_DIR="/etc/carepulse"
ENV_FILE="${ENV_DIR}/backend.env"

echo "[CarePulse] Installing system and Python dependencies..."

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y python3 python3-venv python3-pip nginx curl jq

mkdir -p "${APP_DIR}" "${ENV_DIR}" /var/log/carepulse
chown -R ubuntu:www-data /opt/carepulse /var/log/carepulse

# Create secure environment file placeholder if not yet provisioned
if [ ! -f "${ENV_FILE}" ]; then
  if [ -f "${APP_DIR}/.env" ]; then
    cp "${APP_DIR}/.env" "${ENV_FILE}"
  else
    cp "${APP_DIR}/.env.example" "${ENV_FILE}"
    echo "[WARNING] Created ${ENV_FILE} from .env.example — populate real production secrets before starting."
  fi
fi
chown root:www-data "${ENV_FILE}"
chmod 640 "${ENV_FILE}"

# Create or update virtual environment
if [ ! -d "${APP_DIR}/venv" ]; then
  python3 -m venv "${APP_DIR}/venv"
fi

"${APP_DIR}/venv/bin/pip" install --upgrade pip
"${APP_DIR}/venv/bin/pip" install -r "${APP_DIR}/requirements.txt"

# Install Gunicorn systemd unit
cp "${DEPLOY_DIR}/gunicorn.service" /etc/systemd/system/carepulse-gunicorn.service
systemctl daemon-reload
systemctl enable carepulse-gunicorn

# Install Nginx reverse proxy configuration
cp "${DEPLOY_DIR}/nginx.conf" /etc/nginx/sites-available/carepulse
ln -sfn /etc/nginx/sites-available/carepulse /etc/nginx/sites-enabled/carepulse
rm -f /etc/nginx/sites-enabled/default
nginx -t

echo "[CarePulse] Dependencies and service configuration completed."
