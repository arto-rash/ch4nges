#!/usr/bin/env bash
# Build locally and ship to the Fermachi box. Usage: deploy/push.sh [--fresh]
# Reads host, key and sudo password from ../fermachi/backend/.env.server (never committed).
set -euo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd)
ENVF="$ROOT/../fermachi/backend/.env.server"
get() { grep -E "^$1=" "$ENVF" | head -1 | cut -d= -f2- | sed 's/^"//; s/"$//'; }
HOST=$(get IP_ADDRESS); KEY=$(get SSH_PATH); KEY=${KEY/#\~/$HOME}
SSH="ssh -i $KEY -o BatchMode=yes -o ServerAliveInterval=15 -o ServerAliveCountMax=8"
DEST="forge@$HOST:/home/forge/ch4nges"

cd "$ROOT/web" && npx next build >/dev/null
rm -rf "$ROOT/.ship" && mkdir -p "$ROOT/.ship/web"
cp -R .next/standalone/. "$ROOT/.ship/web/"
mkdir -p "$ROOT/.ship/web/.next" && cp -R .next/static "$ROOT/.ship/web/.next/static" && rsync -a --exclude tiles public/ "$ROOT/.ship/web/public/"

$SSH "forge@$HOST" "mkdir -p /home/forge/ch4nges"
rsync -az --delete -e "$SSH" "$ROOT/.ship/web/" "$DEST/web/"
rsync -az --delete -e "$SSH" --exclude vendor --exclude .env --exclude 'database/*.sqlite' --exclude 'storage/logs/*' --exclude 'storage/framework/*/*' --exclude 'storage/app/private/*' --exclude 'bootstrap/cache/*.php' "$ROOT/api/" "$DEST/api/"
rsync -az -e "$SSH" --exclude .venv --exclude __pycache__ --exclude 'data/osm.json' --exclude 'data/registry.geojson' --exclude 'data/ogim' --exclude 'data/geofabrik' --exclude 'data/cache' --exclude 'data/osm_wells' --exclude 'data/extra' --exclude 'out/tiles' "$ROOT/ml/" "$DEST/ml/"
rsync -az -e "$SSH" "$ROOT/deploy/" "$DEST/deploy/"
rm -rf "$ROOT/.ship"

FRESH=0; [ "${1:-}" = "--fresh" ] && FRESH=1
printf '%s\n' "$(get SUDO_PASSWORD)" | $SSH "forge@$HOST" "read -r SUDO_PASSWORD; export SUDO_PASSWORD FRESH=$FRESH; bash /home/forge/ch4nges/deploy/setup.sh"
