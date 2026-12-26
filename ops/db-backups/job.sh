#!/bin/sh
# Runs inside the db-backups container (postgres:17-alpine), nightly at 03:00 UTC and once at start. For each app with
# an env file in /env: pg_dump, encrypt with age, upload to R2 as <app>/<app>-<time>.dump.age, then delete that app's
# backups past their days. The dump goes straight into age, so it is never on disk unencrypted.
#   AGE_RECIPIENT     the public half of the key; the private half is only in the password manager
#   KEEP_DAYS         30: how long an app's backups are kept
#   KEEP_DAYS_<app>   another number for one app. Its old backups go even on a night its new one fails, because
#                     that number is a promise in a privacy policy (Capybaroar: 4). Others wait for a good backup.
set -u
set -o pipefail
umask 077
export RCLONE_CONFIG_R2_TYPE=s3 RCLONE_CONFIG_R2_PROVIDER=Cloudflare RCLONE_CONFIG_R2_NO_CHECK_BUCKET=true
export RCLONE_CONFIG_R2_ENDPOINT="${R2_ENDPOINT:-https://$CF_ACCOUNT.r2.cloudflarestorage.com}"
export RCLONE_CONFIG_R2_ACCESS_KEY_ID="$R2_ACCESS_KEY_ID" RCLONE_CONFIG_R2_SECRET_ACCESS_KEY="$R2_SECRET_ACCESS_KEY"
why() { tail -1 /tmp/err | cut -c1-300; }

run() {
  stamp=$(date -u +%Y-%m-%d-%H%M); fail=""
  { command -v rclone && command -v age; } >/dev/null || apk add --no-cache rclone age >/dev/null 2>/tmp/err || echo "BACKUP tools-failed: $(why)"
  for env in /env/*.env; do
    app=$(basename "$env" .env); f=/tmp/$app.dump.age; to="r2:$BUCKET/$app"; ok=""
    pw=$(sed -n 's/^POSTGRES_PASSWORD=//p' "$env" | head -1 | tr -d "\"'")
    if ! PGPASSWORD="$pw" pg_dump -h "sb-$app-db-1" -U supabase_admin -d postgres -Fc 2>/tmp/err | age -r "$AGE_RECIPIENT" -o "$f" 2>>/tmp/err; then echo "BACKUP dump-failed $app: $(why)"
    elif ! rclone copyto "$f" "$to/$app-$stamp.dump.age" --retries 5 --low-level-retries 10 2>/tmp/err; then echo "BACKUP upload-failed $app: $(why)"
    else ok=1; echo "BACKUP ok $app $(du -h "$f" | cut -f1)"; fi
    rm -f "$f"
    [ -n "$ok" ] || fail="$fail $app"
    own=$(eval "echo \"\${KEEP_DAYS_$app:-}\""); days=${own:-${KEEP_DAYS:-30}}
    if [ -n "$own$ok" ]; then
      # 6 hours less, so a backup goes on its last night and not the one after.
      rclone delete "$to" --min-age "$((days * 24 - 6))h" 2>/tmp/err || { echo "BACKUP cleanup-failed $app: $(why)"; fail="$fail $app-cleanup"; }
    fi
  done
  [ -n "$fail" ] || date -u +%FT%TZ | rclone rcat "r2:$BUCKET/last-success.txt" 2>/dev/null
  echo "BACKUP run done $stamp failed:${fail:- none}"
}

[ "${1:-}" != once ] || { run; [ -z "$fail" ]; exit; }
run
while true; do
  now=$(date -u +%s); t=$(date -u -d "$(date -u +%Y-%m-%d) 03:00:00" +%s)
  [ "$t" -gt "$now" ] || t=$((t + 86400))
  sleep $((t - now)); run
done
