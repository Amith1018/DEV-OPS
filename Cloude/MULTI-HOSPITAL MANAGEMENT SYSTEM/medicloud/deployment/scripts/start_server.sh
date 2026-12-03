#!/usr/bin/env bash
set -euo pipefail

systemctl enable medicloud-gunicorn
systemctl restart medicloud-gunicorn
nginx -t
systemctl restart nginx
