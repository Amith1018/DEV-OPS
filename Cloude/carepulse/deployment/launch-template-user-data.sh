#!/usr/bin/env bash
# EC2 Auto Scaling Launch Template User Data (Ubuntu 22.04 / 24.04)
# Ensures every newly launched ASG instance receives consistent configuration,
# secrets from AWS Secrets Manager, and starts Gunicorn + Nginx automatically.

set -euo pipefail
exec > >(tee /var/log/carepulse-userdata.log | logger -t carepulse-userdata -s 2>/dev/console) 2>&1

AWS_REGION="${AWS_REGION:-ap-south-1}"
APP_REPO_URL="${APP_REPO_URL:-https://github.com/Amith1018/DEV-OPS.git}"
APP_BRANCH="${APP_BRANCH:-master}"
APP_SUBDIR="${APP_SUBDIR:-Cloude/carepulse}"
SECRET_ID="${SECRET_ID:-carepulse/production/backend}"

export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y git python3 python3-venv python3-pip nginx curl jq awscli ruby-full wget

# Install AWS CodeDeploy agent (required for automated CodeDeploy / ASG deployments)
if ! systemctl is-active --quiet codedeploy-agent; then
  cd /tmp
  wget -q "https://aws-codedeploy-${AWS_REGION}.s3.${AWS_REGION}.amazonaws.com/latest/install" -O codedeploy-install
  chmod +x codedeploy-install
  ./codedeploy-install auto || true
  systemctl enable codedeploy-agent || true
  systemctl start codedeploy-agent || true
fi

# Clone or update CarePulse application code
rm -rf /tmp/carepulse-src
git clone --depth 1 --branch "${APP_BRANCH}" "${APP_REPO_URL}" /tmp/carepulse-src

mkdir -p /opt/carepulse /etc/carepulse /var/log/carepulse
cp -r "/tmp/carepulse-src/${APP_SUBDIR}/backend" /opt/carepulse/
cp -r "/tmp/carepulse-src/${APP_SUBDIR}/database" /opt/carepulse/
cp -r "/tmp/carepulse-src/${APP_SUBDIR}/deployment" /opt/carepulse/
rm -rf /tmp/carepulse-src

chmod +x /opt/carepulse/deployment/scripts/*.sh

# Fetch production environment variables from AWS Secrets Manager (JSON key-value secret)
if aws secretsmanager get-secret-value --region "${AWS_REGION}" --secret-id "${SECRET_ID}" --query SecretString --output text > /tmp/secret.json 2>/dev/null; then
  jq -r 'to_entries | .[] | "\(.key)=\(.value)"' /tmp/secret.json > /etc/carepulse/backend.env
  rm -f /tmp/secret.json
  chmod 640 /etc/carepulse/backend.env
  chown root:www-data /etc/carepulse/backend.env
else
  echo "[WARNING] Could not retrieve secret ${SECRET_ID}; falling back to .env.example."
fi

/opt/carepulse/deployment/scripts/install_dependencies.sh
/opt/carepulse/deployment/scripts/start_server.sh
/opt/carepulse/deployment/scripts/validate_service.sh
