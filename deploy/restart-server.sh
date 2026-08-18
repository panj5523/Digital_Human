#!/usr/bin/env bash
set -euo pipefail

cd /var/www/digital-human
sed -i 's/^AI_TEMPERATURE=.*/AI_TEMPERATURE=0.8/' .env
pm2 restart digital-human-api --update-env
pm2 save

for _ in $(seq 1 20); do
  if curl -fsS http://127.0.0.1:3000/api/health; then
    printf '\n'
    pm2 status
    exit 0
  fi
  sleep 1
done

pm2 logs digital-human-api --lines 80 --nostream
exit 1
