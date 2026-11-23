#!/usr/bin/env bash
# After new code is in place: dependencies, migrations, caches, restart. No sudo password needed.
set -euo pipefail
APP=/home/forge/ch4nges
cd "$APP/api"
composer install --no-dev --optimize-autoloader --no-interaction --quiet
php artisan migrate --force
php artisan config:cache --quiet
php artisan route:cache --quiet

REQ_HASH=$(sha256sum "$APP/ml/requirements.txt" | cut -d' ' -f1)
if [ "$(cat "$APP/ml/.venv/.req-hash" 2>/dev/null)" != "$REQ_HASH" ]; then
  "$HOME/.local/bin/uv" pip install --quiet --python "$APP/ml/.venv/bin/python" -r "$APP/ml/requirements.txt"
  echo "$REQ_HASH" > "$APP/ml/.venv/.req-hash"
fi

sudo -n /usr/bin/supervisorctl restart 'ch4nges:*'
for i in $(seq 1 30); do
  curl -fsS -o /dev/null http://127.0.0.1:3041/sign-in && curl -fsS -o /dev/null http://127.0.0.1:8042/up && { echo "deployed $(date -u +%FT%TZ)"; exit 0; }
  sleep 1
done
echo "health check failed"; exit 1
