#!/usr/bin/env bash
# Moves Capybaroar's database (or its stored files) onto an encrypted disk: LUKS2, AES-256-XTS, a file on the server
# that is mounted over the Docker volume. Run once, as root, at a quiet hour: Capybaroar is down while files copy
# (about a minute per 5 GB). The server runs other products too, so this only touches containers of the sb-capybaroar
# project, and pauses `autodeploy` so nothing starts the database halfway.
#
#   sudo bash encrypt-data.sh check       what it would do; changes nothing
#   sudo bash encrypt-data.sh run         does it
#   sudo bash encrypt-data.sh status      whether it is on the encrypted disk
#   sudo bash encrypt-data.sh undo        back to the old folder (only before `finish`; loses what came in since)
#   sudo bash encrypt-data.sh finish      deletes the old, unencrypted copy, once the app has worked for a day
#
# The database is the default. WHAT=files does the same for Supabase Storage's volume (`sudo WHAT=files bash ...`),
# needed only while files are on this server and not on R2.
#
# Take a backup first, and copy the key it names into your password manager: without the key the data is lost.
#
# After a restart the disk opens before Docker starts. If it ever doesn't open, Docker and every other product still
# start; only this container stays down, because the empty folder underneath can't be written to (chattr +i), so
# Postgres can never begin a new, empty database there. Open it by hand: systemctl start "systemd-cryptsetup@*" ;
# mount -a ; docker restart sb-capybaroar-db-1
set -euo pipefail
umask 077

WHAT="${WHAT:-db}"
PROJECT="${PROJECT:-sb-capybaroar}"
case "$WHAT" in
db) CONTAINER="${CONTAINER:-$PROJECT-db-1}"; INSIDE=/var/lib/postgresql/data ;;
files) CONTAINER="${CONTAINER:-$PROJECT-storage-1}"; INSIDE=/var/lib/storage ;;
*) echo "WHAT is db or files" >&2; exit 1 ;;
esac
NAME="${NAME:-capybaroar-$WHAT}"
IMAGE="${IMAGE:-/var/lib/capybaroar/$WHAT.luks}"
KEY="${KEY:-/etc/capybaroar/$WHAT-disk.key}"
FSTAB="${FSTAB:-/etc/fstab}"
CRYPTTAB="${CRYPTTAB:-/etc/crypttab}"
DEPLOYER="${DEPLOYER:-autodeploy}"

say() { echo "encrypt-data: $*"; }
die() { say "STOPPED: $*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die "run it as root"
for c in docker cryptsetup rsync mountpoint findmnt chattr; do command -v "$c" >/dev/null || die "$c is not installed (apt-get install -y cryptsetup rsync)"; done

# The folder on this server behind the container's data, whatever it is called.
DATA="$(docker inspect -f "{{range .Mounts}}{{if eq .Destination \"$INSIDE\"}}{{.Source}}{{end}}{{end}}" "$CONTAINER" 2>/dev/null)" || die "there is no container named $CONTAINER"
[ -n "$DATA" ] || die "$CONTAINER has nothing mounted at $INSIDE"
OLD="$DATA.unencrypted"
encrypted() { mountpoint -q "$DATA" && [ "$(findmnt -no SOURCE "$DATA" | tail -1)" = "/dev/mapper/$NAME" ]; }
looks_right() { [ "$WHAT" = files ] || [ -s "$1/PG_VERSION" ]; }
running() { docker ps -q --filter "label=com.docker.compose.project=$PROJECT"; }
pause_deploys() { PAUSED=""; if [ -n "$(docker ps -q --filter "name=^$DEPLOYER\$")" ]; then docker stop "$DEPLOYER" >/dev/null; PAUSED=1; fi; }
resume_deploys() { [ -z "${PAUSED:-}" ] || docker start "$DEPLOYER" >/dev/null; PAUSED=""; }
# 2 minutes for Postgres to finish what it is doing and close properly.
stop_all() { WERE="$(running)"; [ -z "$WERE" ] || docker stop -t 120 $WERE >/dev/null; [ -z "$(running)" ] || die "containers of $PROJECT came back while stopping"; }
up() {
  local i s
  for i in $(seq 1 "${WAIT:-90}"); do
    s="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$1")"
    case "$s" in healthy | running) return 0 ;; esac
    sleep 2
  done
  say "$1 is $s" >&2; return 1
}
# The database first: the others, Storage included, can't start without it. All are started even when one is slow.
start_all() {
  local ok=0
  docker start "$PROJECT-db-1" >/dev/null || ok=1
  up "$PROJECT-db-1" || ok=1
  [ -z "${WERE:-}" ] || docker start $WERE >/dev/null || ok=1
  up "$CONTAINER" || ok=1
  return $ok
}
forget() { sed -i "\\#^/dev/mapper/$NAME #d" "$FSTAB"; [ ! -e "$CRYPTTAB" ] || sed -i "/^$NAME /d" "$CRYPTTAB"; systemctl daemon-reload || true; }

case "${1:-check}" in
status)
  if encrypted; then say "$WHAT: on the encrypted disk"; cryptsetup status "$NAME"; else say "$WHAT: NOT encrypted at rest ($DATA)"; exit 1; fi
  [ ! -d "$OLD" ] || say "the old unencrypted copy is still at $OLD (finish deletes it)"
  exit 0 ;;
finish)
  encrypted || die "it isn't on the encrypted disk"
  [ -d "$OLD" ] || die "there is no old copy at $OLD"
  looks_right "$DATA" || die "$DATA doesn't look like a database"
  # Overwritten first; on an SSD some blocks can still stay behind until the disk reuses them.
  find "$OLD" -type f -exec shred -n 1 -u {} +
  rm -rf "$OLD"
  say "the old copy is gone"; exit 0 ;;
undo)
  encrypted || die "it isn't on the encrypted disk"
  [ -d "$OLD" ] && looks_right "$OLD" || die "the old copy is gone"
  pause_deploys; stop_all
  umount "$DATA"; cryptsetup close "$NAME"; forget
  chattr -i "$DATA"; rmdir "$DATA"; mv "$OLD" "$DATA"
  start_all; resume_deploys
  say "back on the old folder; $IMAGE is still there"; exit 0 ;;
check | run) ;;
*) die "use check, run, status, undo or finish" ;;
esac

encrypted && die "it is already on the encrypted disk"
looks_right "$DATA" || die "$DATA doesn't look like a database"
[ ! -e "$OLD" ] || die "$OLD already exists: look at it first"
[ ! -e "$IMAGE" ] || die "$IMAGE already exists: look at it first"
others="$(docker ps --filter "volume=$DATA" --format '{{.Names}} {{.Label "com.docker.compose.project"}}' | awk -v p="$PROJECT" '$2!=p{print $1}')"
[ -z "$others" ] || die "other containers use this folder too: $others"
USED_KB="$(du -sk "$DATA" | cut -f1)"
MIN_GB="${MIN_GB:-20}"
SIZE_GB="${SIZE_GB:-$((USED_KB * 4 / 1048576))}"
[ "$SIZE_GB" -ge "$MIN_GB" ] || SIZE_GB="$MIN_GB"
where="$IMAGE"; while [ ! -e "$where" ]; do where="$(dirname "$where")"; done
FREE_GB="$(($(df -Pk "$where" | awk 'NR==2{print $4}') / 1048576))"
say "$WHAT: $DATA ($((USED_KB / 1024)) MB), used by $CONTAINER"
say "encrypted disk: $IMAGE, $SIZE_GB GB. Free on the server: $FREE_GB GB"
say "stops for a few minutes: $(docker ps --filter "label=com.docker.compose.project=$PROJECT" --format '{{.Names}}' | tr '\n' ' ')and pauses $DEPLOYER"
if [ "$WHAT" = db ]; then
  b="$(docker inspect -f '{{range .Config.Env}}{{println .}}{{end}}' "$PROJECT-storage-1" 2>/dev/null | sed -n 's/^STORAGE_BACKEND=//p')"
  say "stored files are on: ${b:-unknown} (s3 is R2; file is this server, so run it for files too)"
fi
[ "$FREE_GB" -gt $((SIZE_GB + 10)) ] || die "not enough free space (set SIZE_GB lower or free some)"
[ "${1:-check}" = run ] || { say "nothing changed. Run it with: run"; exit 0; }

STEP=start
MNT="$(mktemp -d)"
back() {
  local code=$?
  [ "$code" = 0 ] && return
  set +e
  say "FAILED at: $STEP. Putting things back." >&2
  mountpoint -q "$DATA" && umount "$DATA"
  if [ -d "$OLD" ]; then chattr -i "$DATA" 2>/dev/null; rmdir "$DATA" 2>/dev/null; [ -e "$DATA" ] || mv "$OLD" "$DATA"; fi
  mountpoint -q "$MNT" && umount "$MNT"
  cryptsetup close "$NAME" 2>/dev/null
  forget
  start_all && say "it runs from the old folder again. Delete $IMAGE before the next try." >&2
  resume_deploys
}
trap back EXIT

STEP="making the encrypted disk"
mkdir -p "$(dirname "$IMAGE")" "$(dirname "$KEY")"
[ -s "$KEY" ] || head -c 64 /dev/urandom > "$KEY"
chmod 400 "$KEY"
fallocate -l "${SIZE_GB}G" "$IMAGE"
cryptsetup luksFormat --batch-mode --type luks2 --cipher aes-xts-plain64 --key-size 512 "$IMAGE" "$KEY"
cryptsetup open --key-file "$KEY" "$IMAGE" "$NAME"
mkfs.ext4 -q "/dev/mapper/$NAME"
mount "/dev/mapper/$NAME" "$MNT"

STEP="stopping $PROJECT and copying"
# A first copy while it still runs, so the second one, with everything stopped, is short.
rsync -aHAXS --numeric-ids "$DATA/" "$MNT/" 2>/dev/null || true
pause_deploys; stop_all
rsync -aHAXS --numeric-ids --delete --exclude=/lost+found "$DATA/" "$MNT/"
# Every file, by its contents.
DIFF="$(rsync -aHAXSnc --numeric-ids --delete --exclude=/lost+found --itemize-changes "$DATA/" "$MNT/")"
[ -z "$DIFF" ] || die "the copy differs from the original"
[ -z "$(running)" ] || die "a container of $PROJECT started during the copy"
rmdir "$MNT/lost+found"
umount "$MNT"

STEP="switching to the encrypted disk"
mv "$DATA" "$OLD"
mkdir "$DATA"; chattr +i "$DATA"
mount "/dev/mapper/$NAME" "$DATA"

STEP="opening it at every start, before Docker"
grep -q "^$NAME " "$CRYPTTAB" 2>/dev/null || echo "$NAME $IMAGE $KEY luks,nofail" >> "$CRYPTTAB"
grep -q "^/dev/mapper/$NAME " "$FSTAB" || echo "/dev/mapper/$NAME $DATA ext4 defaults,nofail,x-systemd.before=docker.service,x-systemd.device-timeout=60 0 2" >> "$FSTAB"
systemctl daemon-reload

STEP="starting $PROJECT"
start_all
trap - EXIT
resume_deploys
rmdir "$MNT"
say "done: $WHAT is on an encrypted disk (AES-256-XTS), and $PROJECT runs again."
say "NOW copy the key into your password manager:  sudo base64 -w0 $KEY"
say "After a day of the app working: finish (deletes the old copy)"
