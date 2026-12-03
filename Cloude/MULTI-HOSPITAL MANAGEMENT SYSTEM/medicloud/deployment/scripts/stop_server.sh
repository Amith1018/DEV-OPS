#!/usr/bin/env bash
set -euo pipefail

systemctl stop medicloud-gunicorn || true
