#!/usr/bin/env bash
set -euo pipefail

cd /var/www/digital-human
sed -i 's#^WEB_ORIGIN=.*#WEB_ORIGIN=https://panj.pw#' .env
pm2 restart digital-human-api --update-env
pm2 save

cp deploy/nginx-domain.conf /etc/nginx/sites-available/digital-human
ln -sfn /etc/nginx/sites-available/digital-human /etc/nginx/sites-enabled/digital-human
nginx -t
systemctl reload nginx

if ! command -v certbot >/dev/null 2>&1; then
  apt-get update
  DEBIAN_FRONTEND=noninteractive apt-get install -y certbot python3-certbot-nginx
fi

certbot --nginx \
  --domain panj.pw \
  --non-interactive \
  --agree-tos \
  --register-unsafely-without-email \
  --redirect

nginx -t
systemctl reload nginx
systemctl enable --now certbot.timer
