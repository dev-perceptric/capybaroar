#!/usr/bin/env bash
# Moves the database's folder onto an encrypted disk (LUKS2, AES-256-XTS), so everything the app stores from Google and
# the other networks is encrypted at rest, tokens aside (those are sealed by the app as well). Run once, as root, on the
# server that runs Supabase, at a quiet hour: the app is down while the files copy (about a minute per 5 GB).
#
#   sudo bash ops/encrypt-data.sh check       what it would do; changes nothing
#   sudo bash ops/encrypt-data.sh run         does it
#   sudo bash ops/encrypt-data.sh status      whether the database is on the encrypted disk
#   sudo bash ops/encrypt-data.sh undo        back to the old folder (only before `finish`; loses what came in since)
#   sudo bash ops/encrypt-data.sh finish      deletes the old, unencrypted copy, once the app has worked for a day
#
# Take a backup first and copy the key it prints the path of into your password manager: without the key the data is lost.
#
# Settings (environment): SUPABASE_DIR (/docker/sb-capybaroar), DATA (its volumes/db/data), IMAGE
# (/var/lib/capybaroar/db.luks), KEY (/etc/capybaroar/db-disk.key), SIZE_GB (the data's size times 4, 20 at least).
set -euo pipefail
umask 077

SUPABASE_DIR="${SUPABASE_DIR:-/docker/sb-capybaroar}"
DATA="${DATA:-$SUPABASE_DIR/volumes/db/data}"
IMAGE="${IMAGE:-/var/lib/capybaroar/db.luks}"
KEY="${KEY:-/etc/capybaroar/db-disk.key}"
NAME="${NAME:-capybaroar-db}"
OLD="${DATA}.unencrypted"
FSTAB="${FSTAB:-/etc/fstab}"
CRYPTTAB="${CRYPTTAB:-/etc/crypttab}"
DROPIN="${DROPIN:-/etc/systemd/system/docker.service.d/capybaroar-db.conf}"

say() { echo "encrypt-data: $*"; }
die() { say "STOPPED: $*" >&2; exit 1; }
compose() { (cd "$SUPABASE_DIR" && docker compose "$@"); }
encrypted() { mountpoint -q "$DATA" && [ "$(findmnt -no SOURCE "$DATA")" = "/dev/mapper/$NAME" ]; }

[ "$(id -u)" = 0 ] || die "run it as root"
for c in docker cryptsetup rsync mountpoint findmnt; do command -v "$c" >/dev/null || die "$c is not installed (apt-get install -y cryptsetup rsync)"; done

case "${1:-check}" in
status)
  if encrypted; then say "the database is on the encrypted disk"; cryptsetup status "$NAME"; else say "the database is NOT encrypted at rest"; exit 1; fi
  [ ! -d "$OLD" ] || say "the old unencrypted copy is still at $OLD (finish deletes it)"
  exit 0 ;;
finish)
  encrypted || die "the database isn't on the encrypted disk"
  [ -d "$OLD" ] || die "there is no old copy at $OLD"
  [ -s "$DATA/PG_VERSION" ] || die "$DATA doesn't look like a database"
  # Overwritten first; on an SSD some blocks can still stay behind until the disk reuses them.
  find "$OLD" -type f -exec shred -n 1 -u {} +
  rm -rf "$OLD"
  fstrim -a 2>/dev/null || true
  say "the old copy is gone"; exit 0 ;;
undo)
  encrypted || die "the database isn't on the encrypted disk"
  [ -s "$OLD/PG_VERSION" ] || die "the old copy is gone"
  compose down
  umount "$DATA"; cryptsetup close "$NAME"
  sed -i "\\#/dev/mapper/$NAME #d" "$FSTAB"; sed -i "/^$NAME /d" "$CRYPTTAB"; rm -f "$DROPIN"; systemctl daemon-reload
  rmdir "$DATA"; mv "$OLD" "$DATA"
  compose up -d
  say "back on the old folder; $IMAGE is still there"; exit 0 ;;
check | run) ;;
*) die "use check, run, status, undo or finish" ;;
esac

encrypted && die "the database is already on the encrypted disk"
[ -s "$DATA/PG_VERSION" ] || die "$DATA doesn't look like a database (set DATA)"
[ ! -e "$OLD" ] || die "$OLD already exists: look at it first"
[ ! -e "$IMAGE" ] || die "$IMAGE already exists: look at it first"
USED_KB="$(du -sk "$DATA" | cut -f1)"
SIZE_GB="${SIZE_GB:-$((USED_KB * 4 / 1048576))}"
[ "$SIZE_GB" -ge 20 ] || SIZE_GB="${MIN_GB:-20}"
mkdir -p "$(dirname "$IMAGE")" "$(dirname "$KEY")"
FREE_GB="$(($(df -Pk "$(dirname "$IMAGE")" | awk 'NR==2{print $4}') / 1048576))"
say "data: $DATA ($((USED_KB / 1024)) MB). Encrypted disk: $IMAGE, $SIZE_GB GB. Free: $FREE_GB GB"
[ "$FREE_GB" -gt "$SIZE_GB" ] || die "not enough free space (set SIZE_GB lower or free some)"
[ "${1:-check}" = run ] || { say "nothing changed. Run it with: run"; exit 0; }

STEP=start
back() {
  local code=$?
  [ "$code" = 0 ] && return
  say "FAILED at: $STEP. Putting things back." >&2
  mountpoint -q "$DATA" && umount "$DATA"
  [ -d "$OLD" ] && { rmdir "$DATA" 2>/dev/null || true; mv "$OLD" "$DATA"; }
  mountpoint -q "$MNT" 2>/dev/null && umount "$MNT"
  cryptsetup close "$NAME" 2>/dev/null || true
  sed -i "\\#/dev/mapper/$NAME #d" "$FSTAB"; sed -i "/^$NAME /d" "$CRYPTTAB"; rm -f "$DROPIN"
  systemctl daemon-reload || true
  compose up -d || true
  say "the database runs from the old folder again. Delete $IMAGE before the next try." >&2
}
MNT="$(mktemp -d)"
trap back EXIT

STEP="making the encrypted disk"
[ -s "$KEY" ] || head -c 64 /dev/urandom > "$KEY"
chmod 400 "$KEY"
fallocate -l "${SIZE_GB}G" "$IMAGE"
cryptsetup luksFormat --batch-mode --type luks2 --cipher aes-xts-plain64 --key-size 512 "$IMAGE" "$KEY"
cryptsetup open --key-file "$KEY" "$IMAGE" "$NAME"
mkfs.ext4 -q "/dev/mapper/$NAME"
mount "/dev/mapper/$NAME" "$MNT"

STEP="stopping Supabase and copying the database"
compose down
rsync -aHAXS --numeric-ids "$DATA/" "$MNT/"
# Every file, by its contents.
DIFF="$(rsync -aHAXSnc --delete --exclude=/lost+found --itemize-changes "$DATA/" "$MNT/")"
[ -z "$DIFF" ] || die "the copy differs from the original"
rmdir "$MNT/lost+found"
umount "$MNT"

STEP="switching to the encrypted disk"
MODE="$(stat -c %a "$DATA")"; OWNER="$(stat -c %u:%g "$DATA")"
mv "$DATA" "$OLD"
mkdir "$DATA"
mount "/dev/mapper/$NAME" "$DATA"
chown "$OWNER" "$DATA"; chmod "$MODE" "$DATA"

STEP="opening it at every start, before Docker"
grep -q "^$NAME " "$CRYPTTAB" 2>/dev/null || echo "$NAME $IMAGE $KEY luks" >> "$CRYPTTAB"
grep -q "^/dev/mapper/$NAME " "$FSTAB" || echo "/dev/mapper/$NAME $DATA ext4 defaults,nofail 0 2" >> "$FSTAB"
mkdir -p "$(dirname "$DROPIN")"
# Docker waits for the disk, so Postgres never starts on an empty folder.
printf '[Unit]\nRequiresMountsFor=%s\n' "$DATA" > "$DROPIN"
systemctl daemon-reload

STEP="starting Supabase"
compose up -d --wait
trap - EXIT
rmdir "$MNT"
say "done: the database is on an encrypted disk (AES-256-XTS)."
say "NOW copy the key into your password manager:  sudo base64 -w0 $KEY"
say "Restart the server once and check the app comes back. After a day: sudo bash $0 finish"
