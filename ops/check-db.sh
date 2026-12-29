#!/usr/bin/env bash
# Does the live database have the supabase/migrations changes this code comes with? Run before the app is built
# (build-images.yml), with the public key, the same as in every browser.
# - With ops/db-migrate.sh on the server, newest_migration() answers, and this waits (WAIT_MINUTES) until the newest
#   file is in.
# - Without it, schema_version() has to be at the newest file that sets it, run by hand.
set -euo pipefail
cd "$(dirname "$0")/.."
URL=${SUPABASE_URL:-https://db.capybaroar.com}
KEY=${SUPABASE_ANON_KEY:-$(sed -n 's/^ *NEXT_PUBLIC_SUPABASE_ANON_KEY=//p' .github/workflows/build-images.yml | head -1)}
number() { basename "$1" | grep -oE '^[0-9]+' | sed 's/^0*//'; }
ask() { curl -sS --retry 3 --max-time 20 -X POST -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' -d '{}' "$URL/rest/v1/rpc/$1" || true; }
newest=$(ls supabase/migrations/[0-9]*.sql | sort | tail -1)
file=$(grep -l "function public.schema_version()" supabase/migrations/*.sql | sort | tail -1)
want=$(number "$file")
end=$((SECONDS + ${WAIT_MINUTES:-0} * 60))
while :; do
  auto=$(ask newest_migration)
  if [[ "$auto" =~ ^[0-9]+$ ]]; then
    if [ "$auto" -ge "$(number "$newest")" ]; then echo "The database is at $auto."; exit; fi
    told="$(basename "$newest") didn't run on the server. See db-migrate.log there. The database is at $auto."
  else
    have=$(ask schema_version)
    if [[ "$have" =~ ^[0-9]+$ ]] && [ "$have" -ge "$want" ]; then
      echo "The database is at $have."
      [ "$(number "$newest")" -le "$have" ] || echo "::warning::$(basename "$newest") has to be run by hand: ops/db-migrate.sh isn't on the server yet (ops/README.md, Database changes)."
      exit
    fi
    told="The live database doesn't have $(basename "$file") yet. Run it in Studio, or set up ops/db-migrate.sh, then run this job again. It answered: ${have:0:200}"
  fi
  [ "$SECONDS" -lt "$end" ] || break
  sleep 10
done
echo "::error::$told"
exit 1
