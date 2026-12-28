#!/usr/bin/env bash
# Does the live database have the newest supabase/migrations change this code needs? Run before anything is built
# (build-images.yml). Asks schema_version(), which each new file sets to its own number. The key is the public one, the
# same as in every browser.
set -euo pipefail
cd "$(dirname "$0")/.."
URL=${SUPABASE_URL:-https://db.capybaroar.com}
KEY=${SUPABASE_ANON_KEY:-$(sed -n 's/^ *NEXT_PUBLIC_SUPABASE_ANON_KEY=//p' .github/workflows/build-images.yml | head -1)}
file=$(grep -l "function public.schema_version()" supabase/migrations/*.sql | sort | tail -1)
want=$(basename "$file" | grep -oE '^[0-9]+' | sed 's/^0*//')
have=$(curl -sS --retry 3 --max-time 20 -X POST -H "apikey: $KEY" -H "Authorization: Bearer $KEY" -H 'Content-Type: application/json' -d '{}' "$URL/rest/v1/rpc/schema_version" || true)
if [[ "$have" =~ ^[0-9]+$ ]] && [ "$have" -ge "$want" ]; then echo "The database is at $have."; exit; fi
echo "::error::The live database doesn't have $(basename "$file") yet. Run it in Studio, then run this job again. It answered: ${have:0:200}"
exit 1
