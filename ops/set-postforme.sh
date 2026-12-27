#!/usr/bin/env bash
# Turns on YouTube through Post for Me for the live app. Run it on the server as root: sudo bash set-postforme.sh
#
# First, in Post for Me: make a project only for Capybaroar and set its redirect URL to
# https://app.capybaroar.com/integrations/social/youtube
# This asks for that project's API key (typed here, never shown, sent only to Post for Me), checks it, saves it in the
# app's env file (after a backup next to it), restarts only the app and checks that it got the key. If the app didn't,
# it puts the old file back.
set -euo pipefail

IMAGE=ghcr.io/dev-perceptric/capybaroar-web
APP_URL=${APP_URL:-https://app.capybaroar.com}

say() { echo "postforme: $*"; }
die() { echo "postforme: $*" >&2; exit 1; }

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
KEY=$(ask "API key of the Capybaroar project in Post for Me")
[[ "$KEY" =~ ^[A-Za-z0-9._-]{16,}$ ]] || die "that doesn't look like an API key. Nothing was changed."

# The key must be able to start a YouTube sign-in. It goes to curl on stdin, so it never shows in the process list.
CODE=$(printf 'header = "Authorization: Bearer %s"\n' "$KEY" | curl -s -o /dev/null -w '%{http_code}' -K - -X POST -H 'Content-Type: application/json' -d '{"platform":"youtube","external_id":"capybaroar-key-check"}' https://api.postforme.dev/v1/social-accounts/auth-url || true)
case "$CODE" in
  200 | 201) say "the key can start a YouTube sign-in" ;;
  401 | 403) die "Post for Me doesn't accept that key. Nothing was changed." ;;
  *) die "Post for Me answered $CODE. Nothing was changed." ;;
esac

umask 077
BACKUP="$ENV_FILE.before-postforme-$(date +%Y%m%d%H%M%S)"
cp -p "$ENV_FILE" "$BACKUP"
NEW=$(mktemp)
trap 'rm -f "$NEW"' EXIT
NAMES="POSTFORME_API_KEY"
{
  # Everything already there except the lines this sets. The awk also ends the file with a newline.
  grep -vE "^(export )?($NAMES)=" "$ENV_FILE" | awk 1 || true
  printf 'POSTFORME_API_KEY=%s\n' "$KEY"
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
ID=$(docker compose "${ARGS[@]}" ps -q "$SERVICE" | head -n 1)
SEEN=$(docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$ID" | grep -cE "^($NAMES)=.+" || true)
[ "$SEEN" = 1 ] || undo "the app didn't get the key, so its compose file doesn't pass this env file on."

for _ in $(seq 1 30); do
  CODE=$(curl -s -m 10 -o /dev/null -w '%{http_code}' "$APP_URL/api/version" || true)
  if [ "$CODE" = 200 ]; then
    say "done. Connect YouTube from Channels to try it. The old settings are in $BACKUP"
    exit 0
  fi
  sleep 2
done
die "the key is in, but $APP_URL answers $CODE. The old settings are in $BACKUP"
