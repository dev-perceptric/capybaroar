#!/usr/bin/env bash
# Turns on AppSumo lifetime plans for the live app. Run it on the server as root: sudo bash set-appsumo.sh
#
# AppSumo gives the private key when the listing's two addresses are set, and the client id and secret once it has
# checked them. So this runs twice: first with only the private key (press Enter at the other two), then with all three.
# The addresses are https://app.capybaroar.com/api/appsumo/webhook and https://app.capybaroar.com/appsumo
# It asks for the keys (typed here, never shown), saves them in the app's env file (after a backup next to it), restarts
# only the app and checks that it got them. If the app didn't, it puts the old file back. Docs: docs/appsumo.md
set -euo pipefail

IMAGE=ghcr.io/dev-perceptric/capybaroar-web
APP_URL=${APP_URL:-https://app.capybaroar.com}

say() { echo "appsumo: $*"; }
die() { echo "appsumo: $*" >&2; exit 1; }

command -v docker >/dev/null || die "docker isn't here. Run this on the Capybaroar server."

# The app's running container, and the compose project that started it.
IDS=()
for id in $(docker ps -q); do
  image=$(docker inspect -f '{{.Config.Image}}' "$id")
  image=${image%@*}
  case "$image" in "$IMAGE" | "$IMAGE":*) IDS+=("$id") ;; esac
done
[ "${#IDS[@]}" -gt 0 ] || die "no running container uses $IMAGE. Nothing was changed."
label() { docker inspect -f "{{index .Config.Labels \"com.docker.compose.$1\"}}" "${IDS[0]}"; }
PROJECT=$(label project)
SERVICE=$(label service)
DIR=$(label project.working_dir)
FILES=$(label project.config_files)
[ -n "$PROJECT" ] && [ -n "$SERVICE" ] && [ -d "$DIR" ] || die "the app wasn't started by docker compose. Nothing was changed."
cd "$DIR"
IFS=, read -r -a LIST <<< "$FILES"
ARGS=(-p "$PROJECT")
for f in "${LIST[@]}"; do ARGS+=(-f "$f"); done

# The env file that already holds the app's settings: the .env, or one the compose file names.
ENV_FILE=""
while IFS= read -r f; do
  f=${f//[\"\']/}
  case "$f" in /*) ;; *) f="$DIR/$f" ;; esac
  if [ -f "$f" ] && grep -qE '^(export )?SUPABASE_SERVICE_ROLE_KEY=' "$f"; then ENV_FILE=$f; break; fi
done < <(sed -nE 's/^[[:space:]]*(env_file:|-|path:|- path:)[[:space:]]*([^[:space:]#]*env[^[:space:]#]*).*$/\2/p' "${LIST[@]}"; echo .env)
[ -n "$ENV_FILE" ] || die "couldn't find the app's env file in $DIR. Nothing was changed."
say "app: $SERVICE in $PROJECT, settings: $ENV_FILE"

ask() {
  local value
  read -rsp "$1: " value < "${TTY:-/dev/tty}"
  echo >&2
  printf '%s' "$value" | tr -d '[:space:]'
}
KEY=$(ask "Private key")
ID=$(ask "Client id (Enter if you don't have it yet)")
SECRET=$(ask "Client secret (Enter if you don't have it yet)")
[[ "$KEY" =~ ^[A-Za-z0-9._-]{16,}$ ]] || die "that doesn't look like a private key. Nothing was changed."
[[ "$ID$SECRET" =~ ^[A-Za-z0-9._~+/=-]*$ ]] || die "the client id or secret has a character that can't be in it. Nothing was changed."
[ -z "$ID" ] && [ -z "$SECRET" ] || { [ -n "$ID" ] && [ -n "$SECRET" ]; } || die "the client id and secret go together. Nothing was changed."

umask 077
BACKUP="$ENV_FILE.before-appsumo-$(date +%Y%m%d%H%M%S)"
cp -p "$ENV_FILE" "$BACKUP"
NEW=$(mktemp)
trap 'rm -f "$NEW"' EXIT
NAMES="APPSUMO_PRIVATE_KEY"
WANT=1
[ -z "$ID" ] || { NAMES="$NAMES|APPSUMO_CLIENT_ID|APPSUMO_CLIENT_SECRET"; WANT=3; }
{
  # Everything already there except the lines this sets. The awk also ends the file with a newline.
  grep -vE "^(export )?($NAMES)=" "$ENV_FILE" | awk 1 || true
  printf 'APPSUMO_PRIVATE_KEY=%s\n' "$KEY"
  [ -z "$ID" ] || printf 'APPSUMO_CLIENT_ID=%s\nAPPSUMO_CLIENT_SECRET=%s\n' "$ID" "$SECRET"
} > "$NEW"
# Written into the same file, so its owner and permissions stay.
cat "$NEW" > "$ENV_FILE"

restart() { docker compose "${ARGS[@]}" up -d --no-deps "$SERVICE"; }
undo() {
  cat "$BACKUP" > "$ENV_FILE"
  restart || true
  die "$1 The old settings are back."
}
say "restarting the app"
restart || undo "the app didn't restart."
BOX=$(docker compose "${ARGS[@]}" ps -q "$SERVICE" | head -n 1)
SEEN=$(docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$BOX" | grep -cE "^($NAMES)=.+" || true)
[ "$SEEN" = "$WANT" ] || undo "the app didn't get the keys, so its compose file doesn't pass this env file on."

for _ in $(seq 1 30); do
  CODE=$(curl -s -m 10 -o /dev/null -w '%{http_code}' "$APP_URL/api/version" || true)
  if [ "$CODE" = 200 ]; then
    say "done. The old settings are in $BACKUP"
    exit 0
  fi
  sleep 2
done
die "the keys are in, but $APP_URL answers $CODE. The old settings are in $BACKUP"
