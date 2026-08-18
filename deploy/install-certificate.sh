#!/usr/bin/env bash
set -euo pipefail

if [[ ! -x /opt/digital-human-certbot/bin/certbot ]]; then
  DEBIAN_FRONTEND=noninteractive apt-get install -y python3-venv
  python3 -m venv /opt/digital-human-certbot
  /opt/digital-human-certbot/bin/pip install \
    --index-url https://mirrors.aliyun.com/pypi/simple/ \
    certbot certbot-nginx
fi

/opt/digital-human-certbot/bin/certbot \
  --nginx \
  --domain panj.pw \
  --non-interactive \
  --agree-tos \
  --register-unsafely-without-email \
  --redirect

cp deploy/digital-human-certbot.service /etc/systemd/system/
cp deploy/digital-human-certbot.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now digital-human-certbot.timer
nginx -t
systemctl reload nginx
