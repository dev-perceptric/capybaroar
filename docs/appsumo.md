# AppSumo lifetime plans

People buy once on AppSumo and keep the plan for life. The tiers are `LIFETIME` in `src/lib/plans.ts`.

| | Tier 1 | Tier 2 | Tier 3 | Tier 4 |
|---|---|---|---|---|
| Price, once | $59 | $149 | $299 | $599 |
| Social accounts | 15 | 40 | 100 | 200 |
| Brands | 3 | 10 | 30 | Unlimited |
| People | 1 | 5 | 15 | Unlimited |
| X accounts | None | 1 | 2 | 5 |
| X posts a month | None | 30 | 50 | 100 |
| Storage | 5 GB | 15 GB | 50 GB | 100 GB |
| Client approvals and reports | No | Yes | Yes | Yes |
| Own logo on reports | No | No | Yes | Yes |
| Credit limit for each brand | No | No | No | Yes |

Every tier has unlimited posts on the other networks and the AI agent. AI pictures and videos, and links in X posts, use
credits people buy.

## How it works

- AppSumo tells `/api/appsumo/webhook` about each license: bought, activated, upgraded, downgraded, refunded. It's saved in
  `appsumo_licenses` (`065_appsumo.sql`). Late and repeated messages change nothing.
- After Activate, AppSumo sends the buyer to `/appsumo`. They sign up or sign in, and add the license to a workspace.
- The tier is in `workspaces.appsumo_tier`, beside the Stripe plan. Someone with both gets the better of the two. Ask
  `planOf` or `limitsOf` for what a workspace may do.
- A refund clears the tier. Posts, channels and files stay, as when a trial ends.
- An upgrade or a downgrade brings a new key, which takes the old one's workspace by itself.
- Storage is checked on uploads, files from links, files we make and video trims. Capy's pictures and videos are checked
  before they start, so one that was paid for is always saved.

## Set it up

1. Set the listing's webhook address to `https://app.capybaroar.com/api/appsumo/webhook` and its redirect address to
   `https://app.capybaroar.com/appsumo`.
2. Put the private key on the server with `ops/set-appsumo.sh`, then run AppSumo's test.
3. AppSumo then shows a client id and secret. Run the script again with all three.

## Look up a license

In the database, by its key or by workspace. Refunded and replaced licenses are kept.

```sql
select license_key, tier, status, reason, replaced_by, workspace_id, last_event, updated_at
from appsumo_licenses where license_key = '...';
```

## Running cost

The most one customer can cost in a month, using all their X posts without links ($0.025 each with two result reads, see
`docs/x-limits.md`) and all their storage (R2 at $0.015 a GB, check):

| | Tier 1 | Tier 2 | Tier 3 | Tier 4 |
|---|---|---|---|---|
| X | $0 | $0.75 | $1.25 | $2.50 |
| X followers, read daily | $0 | $0.30 | $0.60 | $1.50 |
| Storage | $0.08 | $0.23 | $0.75 | $1.50 |
| Together | $0.08 | $1.28 | $2.60 | $5.50 |

| If everyone used it all | Beta (50 teams) | Growth (500 teams) |
|---|---|---|
| All on Tier 1 | $4 | $40 |
| All on Tier 2 | $64 | $640 |
| All on Tier 4 | $275 | $2,750 |

YouTube uploads (about 1 cent each through Post for Me, check) and the server come on top. These costs go on every month
for a price paid once.
