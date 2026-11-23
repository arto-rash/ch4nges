#!/usr/bin/env bash
# Forced command for the CI deploy key (see ~/.ssh/authorized_keys on the box).
# Reads a release bundle (tar.gz) from stdin, installs it, migrates and restarts.
# Data, the .env, the database, the Python venv and the map outputs stay put.
set -euo pipefail
APP=/home/forge/ch4nges
STAGE=$(mktemp -d /home/forge/ch4nges-release.XXXXXX)
trap 'rm -rf "$STAGE"' EXIT
exec 9>/home/forge/ch4nges-deploy.lock
flock -w 600 9

tar -xzf - -C "$STAGE"
test -f "$STAGE/web/server.js" && test -f "$STAGE/api/artisan" || { echo "bundle incomplete"; exit 1; }

rsync -a --delete "$STAGE/web/" "$APP/web/"
rsync -a --delete --exclude .env --exclude vendor --exclude 'database/*.sqlite' --exclude 'storage/' --exclude 'bootstrap/cache/*.php' "$STAGE/api/" "$APP/api/"
rsync -a --exclude .venv --exclude data --exclude out "$STAGE/ml/" "$APP/ml/"
rsync -a "$STAGE/deploy/" "$APP/deploy/"

bash "$APP/deploy/update.sh"
