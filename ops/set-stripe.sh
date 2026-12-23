#!/usr/bin/env bash
# Turns on Stripe billing for the live app. Run it on the server as root: sudo bash set-stripe.sh
#
# It asks for the two secrets (typed here, never shown, never sent anywhere but Stripe), checks the key opens the
# Capybaroar Stripe account, saves both with the plan prices in the app's env file (after a backup next to it), restarts
# only the app and checks that it got them. If the app didn't, it puts the old file back.
set -euo pipefail

IMAGE=ghcr.io/dev-perceptric/capybaroar-web
APP_URL=${APP_URL:-https://app.capybaroar.com}

# The live prices, the same amounts as src/lib/plans.ts. Not secret.
PRICES="STRIPE_PRICE_SOLO=price_1UphH0GXMROHdmaX6AkfH42m
STRIPE_PRICE_SOLO_YEARLY=price_1UphJBGXMROHdmaXq4V7eY62
STRIPE_PRICE_CREATOR=price_1UbdZTGXMROHdmaX8AnESwsK
STRIPE_PRICE_CREATOR_YEARLY=price_1UphQQGXMROHdmaXaQMSF5Sc
STRIPE_PRICE_PRO=price_1UbdbKGXMROHdmaX8dORoyls
STRIPE_PRICE_PRO_YEARLY=price_1UphQaGXMROHdmaXJr6VcQD8
STRIPE_PRICE_AGENCY=price_1UphSYGXMROHdmaXzA7nQ8fb
STRIPE_PRICE_AGENCY_YEARLY=price_1UphScGXMROHdmaXz4LaohPz"

say() { echo "stripe: $*"; }
die() { echo "stripe: $*" >&2; exit 1; }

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
KEY=$(ask "Secret key of the Capybaroar Stripe account (sk_live_ or rk_live_)")
[[ "$KEY" =~ ^(sk|rk)_live_[A-Za-z0-9_]+$ ]] || die "that isn't a live secret key. Nothing was changed."
HOOK=$(ask "Signing secret of the webhook (whsec_)")
[[ "$HOOK" =~ ^whsec_[A-Za-z0-9+/=_-]+$ ]] || die "that isn't a webhook signing secret. Nothing was changed."

# The key must open the account that holds our prices. It goes to curl on stdin, so it never shows in the process list.
CODE=$(printf 'user = "%s:"\n' "$KEY" | curl -s -o /dev/null -w '%{http_code}' -K - https://api.stripe.com/v1/prices/price_1UphH0GXMROHdmaX6AkfH42m || true)
case "$CODE" in
  200) say "the key opens the Capybaroar account" ;;
  403) say "this restricted key can't read prices, so its account wasn't checked" ;;
  401) die "Stripe doesn't accept that key. Nothing was changed." ;;
  404) die "that key is for another Stripe account. Nothing was changed." ;;
  *) die "couldn't reach Stripe (answer $CODE). Nothing was changed." ;;
esac

umask 077
BACKUP="$ENV_FILE.before-stripe-$(date +%Y%m%d%H%M%S)"
cp -p "$ENV_FILE" "$BACKUP"
NEW=$(mktemp)
trap 'rm -f "$NEW"' EXIT
NAMES="STRIPE_SECRET_KEY|STRIPE_WEBHOOK_SECRET|$(cut -d= -f1 <<< "$PRICES" | paste -sd'|')"
{
  # Everything already there except the lines this sets. The awk also ends the file with a newline.
  grep -vE "^(export )?($NAMES)=" "$ENV_FILE" | awk 1 || true
  printf 'STRIPE_SECRET_KEY=%s\nSTRIPE_WEBHOOK_SECRET=%s\n%s\n' "$KEY" "$HOOK" "$PRICES"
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
[ "$SEEN" = 10 ] || undo "the app only got $SEEN of the 10 settings, so its compose file doesn't pass this env file on."

# With billing on, the webhook turns away an unsigned call with 400. Off, it answers 503.
for _ in $(seq 1 30); do
  CODE=$(curl -s -m 10 -o /dev/null -w '%{http_code}' -X POST -d '{}' "$APP_URL/api/stripe/webhook" || true)
  if [ "$CODE" = 400 ]; then
    say "done, billing is on. The old settings are in $BACKUP"
    exit 0
  fi
  sleep 2
done
die "the settings are in, but $APP_URL answers $CODE and not 400. The old settings are in $BACKUP"
