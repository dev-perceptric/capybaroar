#!/usr/bin/env bash
# Turns on encrypted, uploaded backups in the server's db-backups project. Run as root in a terminal:
#   sudo bash setup.sh          asks for the R2 keys, makes the encryption key, starts it, checks every backup opens
#   sudo bash setup.sh verify   downloads the newest backup of each app and checks it opens (asks for the key)
#   sudo bash setup.sh undo     back to how it was
# It adds job.sh and docker-compose.override.yml next to the project's own docker-compose.yml, which stays as it is,
# and fills in the project's .env. It never touches the databases.
set -euo pipefail
umask 077
DIR="${DIR:-/docker/db-backups}"
JOB_URL="${JOB_URL:?set JOB_URL to the address of job.sh}"
say() { echo "backups: $*"; }
die() { say "STOPPED: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die "run it with sudo"
[ -f "$DIR/docker-compose.yml" ] || die "$DIR/docker-compose.yml isn't there"
cd "$DIR"
dc() { docker compose "$@"; }
get() { sed -n "s/^$1=//p" .env | tail -1 | tr -d "\"'"; }
put() { { grep -v "^$1=" .env || true; printf '%s=%s\n' "$1" "$2"; } > .env.new; chmod 600 .env.new; mv .env.new .env; }
ask() { local v=""; read -rsp "$1: " v; echo >&2; v="$(printf %s "$v" | tr -d '[:space:]')"; [ -n "$v" ] || die "nothing was entered"; printf %s "$v"; }

verify() {
  # The key goes in through a pipe and lives in the container's memory only.
  printf '%s\n' "$1" | dc exec -T backup sh -c '
    set -u; umask 077; read -r key; bad=0; mkdir -p /dev/shm; printf "%s\n" "$key" > /dev/shm/k; trap "rm -f /dev/shm/k /tmp/v /tmp/v.age" EXIT
    export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_CONFIG_R2_ENDPOINT="${R2_ENDPOINT:-https://$CF_ACCOUNT.r2.cloudflarestorage.com}" RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
    for e in /env/*.env; do
      app=$(basename "$e" .env); rm -f /tmp/v /tmp/v.age
      last=$(rclone lsf -q "r2:$BUCKET/$app" --include "*.dump.age" | sort | tail -1)
      if [ -n "$last" ] && rclone copyto -q "r2:$BUCKET/$app/$last" /tmp/v.age && age -d -i /dev/shm/k -o /tmp/v /tmp/v.age && n=$(pg_restore -l /tmp/v | grep -c "TABLE DATA") && [ "$n" -gt 0 ]; then
        echo "  $app: opens, $n tables ($last)"
      else echo "  $app: DOES NOT OPEN"; bad=1; fi
    done; exit $bad'
}

case "${1:-setup}" in
verify) verify "$(ask "The backup key (AGE-SECRET-KEY-...)")" && say "every backup opens" || die "a backup doesn't open"; exit 0 ;;
undo)
  [ -f docker-compose.override.yml ] || die "there is nothing to undo"
  grep -q "db-backups/setup.sh" docker-compose.override.yml || die "docker-compose.override.yml isn't from this script"
  rm docker-compose.override.yml; dc up -d; say "back to how it was. Backups are not encrypted now."; exit 0 ;;
setup) ;;
*) die "use verify, undo or nothing" ;;
esac

[ ! -f docker-compose.override.yml ] || grep -q "db-backups/setup.sh" docker-compose.override.yml || die "there is another docker-compose.override.yml: look at it first"
[ -n "$(get CF_ACCOUNT)" ] && [ -n "$(get BUCKET)" ] || die "CF_ACCOUNT or BUCKET is missing in $DIR/.env"
say "Cloudflare account $(get CF_ACCOUNT), bucket $(get BUCKET)"
curl -fsSL "$JOB_URL" -o job.sh.new && sh -n job.sh.new || die "couldn't download job.sh"
chmod 644 job.sh.new; mv job.sh.new job.sh
cp -p .env ".env.bak-$(date +%s)"

if [ -z "$(get R2_ACCESS_KEY_ID)" ] || [ -z "$(get R2_SECRET_ACCESS_KEY)" ]; then
  say "Paste the two values from Cloudflare. Nothing shows while you paste."
  a="$(ask "Access Key ID")"; s="$(ask "Secret Access Key")"
  put R2_ACCESS_KEY_ID "$a"; put R2_SECRET_ACCESS_KEY "$s"
fi

if [ -z "$(get AGE_RECIPIENT)" ]; then
  say "making the encryption key"
  pair="$(docker run --rm ${RUN_ARGS:-} --entrypoint sh postgres:17-alpine -c 'command -v age-keygen >/dev/null || apk add --no-cache age >/dev/null; age-keygen 2>/dev/null')" || die "couldn't make the key. Nothing was turned on"
  key="$(printf '%s\n' "$pair" | grep '^AGE-SECRET-KEY-' || true)"; pub="$(printf '%s\n' "$pair" | sed -n 's/^# public key: //p')"
  [ -n "$key" ] && [ -n "$pub" ] || die "couldn't make the key"
  printf '\n  Save this in your password manager as "Database backup key". It is the only way to open a backup,\n  and it is not kept on this server:\n\n  %s\n\n' "$key"
  [ "$(ask "Now paste it back from your password manager")" = "$key" ] || die "that isn't the same key. Nothing was turned on; run this again for a new one"
  put AGE_RECIPIENT "$pub"
else
  key="$(ask "The backup key from your password manager")"
fi

cat > docker-compose.override.yml <<'Y'
# Written by db-backups/setup.sh. Delete this file and run `docker compose up -d` to go back.
services:
  backup:
    entrypoint: ["sh", "/job.sh"]
    environment:
      AGE_RECIPIENT: ${AGE_RECIPIENT}
      KEEP_DAYS: "30"
      KEEP_DAYS_capybaroar: "4"
    volumes:
      - ./job.sh:/job.sh:ro
Y
chmod 644 docker-compose.override.yml
say "starting; the first backup takes a minute or two"
since="$(date -u +%FT%TZ)"
dc up -d --force-recreate >/dev/null 2>&1 || die "docker compose couldn't start it: run 'docker compose up -d' in $DIR to see why"
for i in $(seq 1 "${WAIT:-150}"); do
  log="$(dc logs --no-log-prefix --since "$since" backup 2>/dev/null | grep '^BACKUP' || true)"
  case "$log" in *"run done"*) break ;; esac
  sleep 2
done
printf '%s\n' "$log"
case "$log" in *"failed: none"*) ;; *) die "a backup failed (see above). The databases are fine; wrong R2 keys are the usual cause. To enter them again: sudo sed -i '/^R2_/d' $DIR/.env, then run this again" ;; esac
say "downloading each one and opening it"
verify "$key" || die "a backup doesn't open"
say "done: every backup is encrypted, uploaded and opens. Capybaroar's are kept 4 days, the others 30."
