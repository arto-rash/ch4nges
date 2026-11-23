#!/usr/bin/env bash
# Upload the worldwide well tiles (ml/out/tiles) to the server, outside the app
# folder so deploys never touch them. nginx serves them at /tiles/ with range
# requests (see deploy/nginx.conf).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV="$ROOT/../fermachi/backend/.env.server"
get() { grep -E "^$1=" "$ENV" | head -1 | cut -d= -f2- | tr -d "\"'"; }
HOST=$(get IP_ADDRESS); KEY=$(get SSH_PATH); KEY=${KEY/#\~/$HOME}
SSH="ssh -i $KEY -o BatchMode=yes"
$SSH "forge@$HOST" "mkdir -p /home/forge/ch4nges-data/tiles"
rsync -az --partial --progress -e "$SSH" "$ROOT/ml/out/tiles/" "forge@$HOST:/home/forge/ch4nges-data/tiles/"
