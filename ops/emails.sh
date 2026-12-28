#!/usr/bin/env bash
# Sends Capybaroar's emails through Claritia, our own email service, sign-in codes included. Claritia runs on this server
# too, so this makes everything there: a workspace of its own, the sender, the sending domain, the key and the webhook.
# It lists the DNS records to add, waits until they're found and sends one email to try. Then it saves the key, restarts
# the app, has sign-in (sb-capybaroar's auth) ask the app to send its emails, and sends one real sign-in code. Safe to
# stop and run again: it goes on where it was. On the server:
#   docker run --rm --entrypoint cat ghcr.io/dev-perceptric/capybaroar-web:latest emails.sh > capybaroar-emails.sh && sudo bash capybaroar-emails.sh
#   sudo bash capybaroar-emails.sh new-keys     replaces the key and the secrets
set -euo pipefail

main() {
  umask 077
  exec 7< "${EMAILS_ANSWERS:-/dev/tty}"
  site=${SITE:-https://app.capybaroar.com}
  api=${CLARITIA_URL:-https://app.tryclaritia.com}
  claritia=$(containers claritia-intel | head -n 1)
  [ -n "$claritia" ] || stop "Claritia isn't running on this server (no claritia-intel container)."
  docker exec "$claritia" test -f worker-intel/product.ts || stop "Claritia here is too old for this. Update it, then run this again."
  webs=$(containers capybaroar-web)
  web=$(head -n 1 <<< "$webs")
  auth=$(service sb-capybaroar auth)
  [ -n "$web" ] && [ -n "$auth" ] || stop "Capybaroar isn't all running here (its app and sb-capybaroar's auth)."
  stack=$(files "$auth")
  for app in $webs; do
    file=$(folder "$app")/.env
    [ -f "$file" ] && [ -w "$file" ] || stop "this user can't write $file. Run this with sudo."
  done
  [ -f "$stack" ] && [ -w "$(dirname "$stack")" ] || stop "this user can't write next to $stack. Run this with sudo."
  webenv=$(folder "$web")/.env
  # An app from before this has no address for sign-in to call. It answers a call with no signature with 401.
  [ "$(status "$site/api/email/signin")" = 401 ] || stop "the app at $site is too old for this, or isn't up. Deploy it, then run this again."
  docker exec "$auth" wget -q -O /dev/null "$site/login" || stop "sign-in can't reach $site from its container."

  account=$(ask "Email you sign in to Claritia with")
  from=$(ask "Address the emails come from" hello@capybaroar.com)

  say "Setting up Claritia"
  shown=
  started=$SECONDS
  while :; do
    # A moment without an answer is no reason to stop waiting, but the first answer has to come.
    if ! told=$(docker exec "$claritia" node worker-intel/product.ts connect Capybaroar "$account" "$from" 2>&1 7<&-); then
      [ -n "$shown" ] || stop "$(tail -n 1 <<< "$told")"
      told=
    fi
    [ "$(one ready)" != yes ] || break
    now=$(grep -P '^(record|error)\t' <<< "$told" || true)
    if [ -n "$now" ] && [ "$now" != "$shown" ]; then
      shown=$now
      records
    fi
    [ $((SECONDS - started)) -lt "${LIMIT:-7200}" ] || stop "the records weren't found within two hours. New ones can take a day. Run this again later: it goes on from here."
    sleep "${EVERY:-20}"
  done
  echo "Verified: $(one domain)"

  key=$(setting "$webenv" CLARITIA_API_KEY)
  secret=$(setting "$webenv" CLARITIA_WEBHOOK_SECRET)
  hook=$(setting "$webenv" SEND_EMAIL_HOOK_SECRET)
  if [ -z "$key" ] || [ -z "$secret" ] || [ -z "$hook" ] || [ "${1:-}" = new-keys ]; then
    say "Making the key"
    told=$(docker exec "$claritia" node worker-intel/product.ts keys Capybaroar "$account" "$site/api/email/events" 2>&1 7<&-) || stop "$(tail -n 1 <<< "$told")"
    key=$(one key)
    secret=$(one secret)
    hook="v1,whsec_$(openssl rand -base64 32)"
    [ -n "$key" ] && [ -n "$secret" ] || stop "Claritia gave no key. Run this again with new-keys."
  fi

  say "Sending an email to $account"
  answer=$(printf 'Authorization: Bearer %s\n' "$key" | curl -sS -m 30 -H @- -H 'Content-Type: application/json' -w '\n%{http_code}' \
    -d "{\"email\":\"product\",\"from_name\":\"Capybaroar\",\"to\":\"$account\",\"subject\":\"Capybaroar emails are on\",\"html\":\"<p>This is a test. Capybaroar can send through Claritia.</p>\",\"text\":\"This is a test. Capybaroar can send through Claritia.\"}" \
    "$api/api/v1/emails/send") || stop "Claritia at $api didn't answer. Run this again."
  case "$(tail -n 1 <<< "$answer")" in 2*) ;; *) stop "the test didn't go: $(head -n 1 <<< "$answer" | cut -c1-300) Run this again with new-keys." ;; esac
  ! grep -q '"status":"suppressed"' <<< "$answer" || stop "Claritia has $account on its blocked list, so nothing was sent."

  # Only a key that works is saved.
  say "Turning emails on"
  for app in $webs; do
    file=$(folder "$app")/.env
    save "$file" CLARITIA_WEBHOOK_SECRET "$secret"
    save "$file" SEND_EMAIL_HOOK_SECRET "$hook"
    save "$file" CLARITIA_API_KEY "$key"
  done
  for app in $webs; do up "$app"; done
  for _ in $(seq 40); do
    [ "$(status "$site/api/email/signin")" != 401 ] || break
    sleep "${EVERY:-3}"
  done
  [ "$(status "$site/api/email/signin")" = 401 ] || stop "the app didn't come back after its restart. Read: docker logs --tail 50 \$(docker ps -aqf name=capybaroar)"
  # The restart made a new container. One that doesn't read .env would leave sign-in with nobody to send its emails.
  web=$(containers capybaroar-web | head -n 1)
  [ "$(docker exec "$web" printenv SEND_EMAIL_HOOK_SECRET || true)" = "$hook" ] || stop "the app doesn't read $webenv, so nothing was switched. Its compose file needs 'env_file: .env'."

  override="${stack%.*}.override.${stack##*.}"
  hooked "$override" "$site/api/email/signin" "$hook"
  up "$auth" "$override"

  url=$(docker exec "$web" printenv NEXT_PUBLIC_SUPABASE_URL || true)
  url=${url:-https://db.capybaroar.com}; url=${url%/}
  public=$(docker exec "$web" printenv NEXT_PUBLIC_SUPABASE_ANON_KEY || setting "$(dirname "$stack")/.env" ANON_KEY)
  say "Asking for a sign-in code for $account"
  for _ in $(seq 20); do
    [ "$(curl -s -m 10 -o /dev/null -w '%{http_code}' -H "apikey: $public" "$url/auth/v1/health" || true)" != 200 ] || break
    sleep "${EVERY:-3}"
  done
  # Never makes an account: only an address that has one gets a code.
  answer=$(curl -sS -m 30 -H "apikey: $public" -H 'Content-Type: application/json' -w '\n%{http_code}' -d "{\"email\":\"$account\",\"create_user\":false}" "$url/auth/v1/otp") || stop "the sign-in service didn't answer. Run this again."
  case "$(tail -n 1 <<< "$answer")" in
    2*) echo "Sent. It should be in your inbox within a minute. If it isn't, look in spam." ;;
    *)
      if grep -qE 'otp_disabled|not allowed for otp|user_not_found' <<< "$answer"; then
        echo "$account has no Capybaroar account, so no code was sent. Try signing in at $site with one that does."
      elif grep -qi captcha <<< "$answer"; then
        echo "The bot check is on, so this script can't ask for one. Try it yourself: $site/login, then the sign-in link."
      else
        stop "emails are on, but the sign-in code didn't go: $(head -n 1 <<< "$answer" | cut -c1-300)"
      fi
      ;;
  esac
  say "Emails are on."
}

# Adds the three settings to the auth service in the stack's override file, which has other settings of ours
# (ops/vps/docker-compose.override.yml). Keeps a copy, and puts it back when docker compose can't read the result.
hooked() {
  local file=$1 copy="" dir
  dir=$(dirname "$file")
  if [ -f "$file" ]; then
    copy="$file.before-claritia"
    [ -f "$copy" ] || cp -p "$file" "$copy"
    cp -p "$file" "$file.last"
  else
    printf 'services:\n' > "$file"
    chown --reference="$stack" "$file"
  fi
  URI=$2 SECRET=$3 python3 - "$file" <<'PY' || { undo "$file"; stop "couldn't change $file, so it's as it was."; }
import os, re, sys
path = sys.argv[1]
lines = [l for l in open(path).read().split("\n") if "GOTRUE_HOOK_SEND_EMAIL_" not in l]
new = [("ENABLED", "true"), ("URI", os.environ["URI"]), ("SECRETS", os.environ["SECRET"])]
def find(pattern, start, end):
    return next((i for i in range(start, end) if re.match(pattern, lines[i])), None)
services = find(r"services:\s*(#.*)?$", 0, len(lines))
if services is None: sys.exit("no services in it")
auth = find(r"  auth:\s*(#.*)?$", services, len(lines))
if auth is None:
    lines[services + 1:services + 1] = ["  auth:"]
    auth = services + 1
end = find(r" {0,2}[^\s#]", auth + 1, len(lines)) or len(lines)
env = find(r"    environment:\s*(#.*)?$", auth + 1, end)
if env is None:
    lines[auth + 1:auth + 1] = ["    environment:"]
    env = auth + 1
is_list = any(re.match(r"\s+- ", l) for l in lines[env + 1:env + 2])
lines[env + 1:env + 1] = [f'      - "GOTRUE_HOOK_SEND_EMAIL_{k}={v}"' if is_list else f'      GOTRUE_HOOK_SEND_EMAIL_{k}: "{v}"' for k, v in new]
open(path, "w").write("\n".join(lines))
PY
  (cd "$dir" && docker compose -p sb-capybaroar -f "$stack" -f "$file" config 2>/dev/null 7<&-) | grep -q "GOTRUE_HOOK_SEND_EMAIL_URI: $2" ||
    { undo "$file"; stop "docker compose couldn't read the changed $file, so it's as it was. Sign-in still sends its own emails."; }
  rm -f "$file.last"
}
undo() { if [ -f "$1.last" ]; then mv "$1.last" "$1"; else rm -f "$1"; fi; }

# The records as a registrar asks for them, with how each one is doing.
records() {
  problem=$(one error)
  [ -z "$problem" ] || say "Claritia says: $problem"
  grep -q '^record' <<< "$now" || return 0
  servers=$(one nameservers)
  say "Add these DNS records for $(one zone)${servers:+ (its DNS is run by $servers)}. Keep the ones that are there already:"
  while IFS=$'\x1f' read -r _ state type name value priority seen; do
    case "$state" in verified) state=found ;; wrong) state="wrong, now: $seen" ;; *) state="not found yet" ;; esac
    printf '\n  %-9s %s\n  %-9s %s\n' Type "$type" Name "$name"
    [ -z "$priority" ] || printf '  %-9s %s\n' Priority "$priority"
    printf '  %-9s %s\n  %-9s %s\n' Value "$value" Status "$state"
  done < <(grep '^record' <<< "$now" | tr '\t' '\037')
  printf '\nLooking for them every %s seconds. Leave this open, or press Ctrl+C and run this again later.\n' "${EVERY:-20}"
}

# The running containers of an image.
containers() {
  docker ps -q | xargs -r docker inspect -f '{{.Id}} {{.Config.Image}}' | awk -v image="$1" '$2 ~ "(^|/)" image "([:@]|$)" { print $1 }'
}
service() { docker ps -q --filter "label=com.docker.compose.project=$1" --filter "label=com.docker.compose.service=$2" | head -n 1; }
label() { docker inspect -f "{{index .Config.Labels \"com.docker.compose.$2\"}}" "$1"; }
folder() { label "$1" project.working_dir; }
# The first compose file a container was started from.
files() { label "$1" project.config_files | cut -d, -f1; }
# Starts one container's service again with its settings as they are now, and nothing else in its project.
up() {
  local dir project service list args=()
  dir=$(folder "$1"); project=$(label "$1" project); service=$(label "$1" service)
  IFS=, read -r -a list <<< "$(label "$1" project.config_files)"
  for file in "${list[@]}"; do [ "$file" = "${2:-}" ] || args+=(-f "$file"); done
  [ -z "${2:-}" ] || args+=(-f "$2")
  (cd "$dir" && docker compose -p "$project" "${args[@]}" up -d --no-deps "$service" 7<&-) || stop "$service in $dir didn't restart. The lines above say why."
}
status() { curl -s -m 10 -o /dev/null -w '%{http_code}' -X POST -d '{}' "$1" || true; }
setting() { sed -n "s/^$2=//p" "$1" | tail -n 1 | sed "s/^[\"']\(.*\)[\"']\$/\1/"; }
# Written over the same file, so its owner and permissions stay.
save() {
  local rest
  rest=$(grep -v "^$2=" "$1" || true)
  printf '%s\n%s=%s\n' "$rest" "$2" "$3" > "$1"
}
one() { sed -n "s/^$1\t//p" <<< "$told" | head -n 1; }
ask() {
  while :; do
    printf '%s%s: ' "$1" "${2:+ [$2]}" >&2
    read -r answer <&7 || stop "an answer is needed."
    answer=$(tr -d '[:space:]' <<< "${answer:-${2:-}}")
    # No quotes or backslashes: the address also goes in the test email.
    [[ "$answer" =~ ^[^@\'\"\\]+@[^@\'\"\\]+[.][^@\'\"\\]+$ ]] && { echo "$answer"; return; }
    echo "That isn't an email address." >&2
  done
}
say() { printf '\n%s\n' "$*"; }
stop() { printf '\nStopped: %s\n' "$*" >&2; exit 1; }
main "$@"
