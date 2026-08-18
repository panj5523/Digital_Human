#!/usr/bin/env bash
set -euo pipefail

cd /var/www/digital-human

postgres_password="$(sed -n 's/^POSTGRES_PASSWORD=//p' .env | tail -n 1)"
redis_password="$(sed -n 's/^REDIS_PASSWORD=//p' .env | tail -n 1)"
postgres_password="${postgres_password:-$(openssl rand -hex 24)}"
redis_password="${redis_password:-$(openssl rand -hex 24)}"

set_env() {
  local key="$1"
  local value="$2"
  if grep -q "^${key}=" .env; then
    sed -i "s#^${key}=.*#${key}=${value}#" .env
  else
    printf '%s=%s\n' "$key" "$value" >> .env
  fi
}

set_env NODE_ENV production
set_env API_PORT 3000
set_env API_HOST 127.0.0.1
set_env WEB_ORIGIN http://112.124.43.132
set_env DATABASE_URL "postgresql://digital_human:${postgres_password}@127.0.0.1:5432/digital_human?schema=public"
set_env REDIS_URL "redis://:${redis_password}@127.0.0.1:6379"
set_env POSTGRES_PASSWORD "$postgres_password"
set_env REDIS_PASSWORD "$redis_password"
chmod 600 .env

compose=(docker compose --env-file .env -p digital-human -f deploy/docker-compose.prod.yml)
"${compose[@]}" up -d

for _ in $(seq 1 30); do
  container_count="$("${compose[@]}" ps -q | wc -l)"
  healthy_count="$("${compose[@]}" ps --format json | grep -c '"Health":"healthy"' || true)"
  if [[ "$container_count" -eq 2 && "$healthy_count" -eq 2 ]]; then
    "${compose[@]}" ps
    exit 0
  fi
  sleep 2
done

"${compose[@]}" ps
exit 1
