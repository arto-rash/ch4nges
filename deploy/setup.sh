#!/usr/bin/env bash
# Runs on the server as forge, from /home/forge/ch4nges. Idempotent.
# Needs SUDO_PASSWORD in the environment for the nginx and supervisor steps.
set -euo pipefail
cd /home/forge/ch4nges
mkdir -p logs
sudo_() { printf '%s\n' "$SUDO_PASSWORD" | sudo -S -p '' "$@"; }

# Python: uv in the home directory (python3-venv is not installed system-wide).
if [ ! -x "$HOME/.local/bin/uv" ]; then curl -LsSf https://astral.sh/uv/install.sh | sh >/dev/null; fi
UV="$HOME/.local/bin/uv"
[ -x ml/.venv/bin/python ] || "$UV" venv --quiet --python 3.12 ml/.venv
"$UV" pip install --quiet --python ml/.venv/bin/python -r ml/requirements.txt

# API
cd api
composer install --no-dev --optimize-autoloader --no-interaction --quiet
if [ ! -f .env ]; then
  cp .env.example .env
  sed -i "s#^APP_ENV=.*#APP_ENV=demo#; s#^APP_DEBUG=.*#APP_DEBUG=false#; s#^APP_URL=.*#APP_URL=https://ch4nges.artoghrul.com#; s#^DEMO_LOGINS=.*#DEMO_LOGINS=true#; s#^LOG_LEVEL=.*#LOG_LEVEL=warning#" .env
  sed -i "s#^ML_TOKEN=.*#ML_TOKEN=$(openssl rand -hex 24)#" .env
  echo "PIPELINE_OUT=/home/forge/ch4nges/ml/out" >> .env
  echo "DB_DATABASE=/home/forge/ch4nges/api/database/database.sqlite" >> .env
  php artisan key:generate --force --quiet
fi
touch database/database.sqlite
FRESH=${FRESH:-0}
if [ "$FRESH" = "1" ] || [ ! -s database/database.sqlite ]; then
  php artisan migrate:fresh --force --seed
else
  php artisan migrate --force
fi
php artisan config:cache --quiet && php artisan route:cache --quiet
chmod -R ug+rw storage bootstrap/cache database
ML_TOKEN=$(grep -E '^ML_TOKEN=' .env | cut -d= -f2-)
cd ..

# nginx + supervisor
sed "s#__ML_TOKEN__#$ML_TOKEN#" deploy/supervisor.conf > /tmp/ch4nges-supervisor.conf
sudo_ cp /tmp/ch4nges-supervisor.conf /etc/supervisor/conf.d/ch4nges.conf && rm /tmp/ch4nges-supervisor.conf
if [ ! -f /etc/nginx/sites-available/ch4nges ] || ! grep -q "ssl_certificate" /etc/nginx/sites-available/ch4nges; then
  sudo_ cp deploy/nginx.conf /etc/nginx/sites-available/ch4nges
fi
sudo_ ln -sf /etc/nginx/sites-available/ch4nges /etc/nginx/sites-enabled/ch4nges
sudo_ nginx -t
sudo_ systemctl reload nginx
sudo_ supervisorctl reread >/dev/null
sudo_ supervisorctl update
sudo_ supervisorctl restart 'ch4nges:*'
# Let CI deploys restart the app (and nothing else) without a password.
printf '%s\n' 'forge ALL=(root) NOPASSWD: /usr/bin/supervisorctl restart ch4nges\:*' > /tmp/ch4nges-sudoers
sudo_ visudo -cf /tmp/ch4nges-sudoers >/dev/null && sudo_ install -m 440 /tmp/ch4nges-sudoers /etc/sudoers.d/ch4nges
rm -f /tmp/ch4nges-sudoers
echo "deployed"
