#!/usr/bin/env bash
set -euo pipefail

cd /opt/medicloud/backend
python3 -m venv venv || true
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt

# Apply database migrations non-destructively
export FLASK_APP=run.py
flask db upgrade || true

cp /opt/medicloud/deployment/gunicorn.service /etc/systemd/system/medicloud-gunicorn.service
cp /opt/medicloud/deployment/nginx.conf /etc/nginx/sites-available/medicloud
ln -sf /etc/nginx/sites-available/medicloud /etc/nginx/sites-enabled/medicloud
rm -f /etc/nginx/sites-enabled/default
chown -R ubuntu:www-data /opt/medicloud
systemctl daemon-reload
