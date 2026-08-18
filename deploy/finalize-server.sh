#!/usr/bin/env bash
set -euo pipefail

if ! swapon --show=NAME --noheadings | grep -q /swapfile; then
  if [[ ! -f /swapfile ]]; then
    fallocate -l 2G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
  fi
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || printf '/swapfile none swap sw 0 0\n' >> /etc/fstab
fi

pm2 reset digital-human-api >/dev/null
pm2 save >/dev/null

echo '[SERVICES]'
systemctl is-enabled nginx docker pm2-root
systemctl is-active nginx docker pm2-root
echo '[PORTS]'
ss -lnt | grep -E ':(80|3000|5432|6379) '
echo '[MEMORY]'
free -h
echo '[CONTAINERS]'
cd /var/www/digital-human
docker compose --env-file .env -p digital-human -f deploy/docker-compose.prod.yml ps
echo '[PM2]'
pm2 status
