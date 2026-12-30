# Money: the modules and the test plan

Everything that takes, holds, gives back or counts money, and the test that covers each edge case. When you change one
of these files, find its rows here first.

- `npm test` runs the rules, with a stand-in database and Stripe.
- `npm run test:db` runs the app's own code on a real Postgres with every migration. It needs PostgreSQL 16.

Codes like T2 are tests in `tests/db/money.test.ts`. Nothing here calls the real Stripe.

## Modules

| Part | Files | What it does |
|---|---|---|
| Plans and prices | `src/lib/plans.ts`, `src/lib/perks.ts`, `src/lib/planPick.ts` | What each plan costs and includes, for new and old customers |
| Subscriptions | `src/lib/billing.ts` | Trials, limits, Stripe customers, which subscription counts, writing the plan |
| Checkout | `src/app/api/stripe/checkout`, `credits`, `portal` | Starting a plan, buying a pack, Stripe's billing page |
| Webhook | `src/app/api/stripe/webhook` | What Stripe tells us: paid, renewed, canceled |
| Hourly check | `src/lib/reconcile.ts` | Puts right what the webhook missed |
| Credit rules | `src/lib/creditRules.ts`, `src/lib/packWorth.ts` | Markup, packs, refill months, alerts, the usage list |
| Credit ledger | `src/lib/credits.ts`, migrations 025 and 063 | Holds, charges, grants, automatic top-ups, brand limits |
| X limits | `src/lib/xLimits.ts`, `src/lib/xRules.ts`, migration 064, `docs/x-limits.md` | X accounts, X posts a month, credits for links |
| What spends credits | `src/lib/generations.ts`, `generator.ts`, `genRules.ts`, `agent.ts`, `composer.ts`, `inbox.ts`, `bioBuild.ts`, `src/lib/capy/infoModels.ts` | AI files, the agent, rewrites, captions, replies, link pages |
| Loops | `src/lib/runner.ts` | Top-ups every 30 seconds; forgotten holds and the hourly check |
| Deleting | `src/lib/workspaceDelete.ts` | Cancels plans and closes checkouts |
| Screens and files | `src/components/BillingSection.tsx`, `TopUp.tsx`, `TeamSettings.tsx`, `src/app/api/credits/usage`, `src/app/api/v1/credits` | Billing, brand limits, the usage CSV, the API's balance |
| Setup | `ops/set-stripe.sh` | Live keys and price ids |

## Test plan

### Plans and trials

| Case | Test |
|---|---|
| A plan picked mid-trial is first charged when the trial ends, and at least 49 hours out | `trialCheckout.test.ts` |
| After the trial, or after a canceled plan, the charge is right away | `trialCheckout.test.ts` |
| A second plan can't be started next to a live one | `trialCheckout.test.ts` |
| Old customers keep their old plan; a new subscription moves them | `plans.test.ts` |
| Several subscriptions: a live one wins, and an old one ending changes nothing | W2 |
| Canceling ends the plan, and bought credits wait for the next one | W3 |

### Paying for credits

| Case | Test |
|---|---|
| Only the packs we sell, at our price, to the workspace's own Stripe customer | `buy-credits.test.ts` |
| Credits bought with a plan arrive even when reading the plan fails | `planCredits.test.ts` |
| A bank payment adds nothing until the money comes | W1 |
| The same event sent again adds nothing | W1, T5 |
| Bad pack sizes and unpaid sessions add nothing | `planCredits.test.ts` |

### Holding and charging

| Case | Test |
|---|---|
| A failed action gives everything back | C3, `credits.db.test.ts` |
| Many actions at once never spend more than there is | C4, `credits.db.test.ts` |
| A hold, charge or settle sent again counts once | C3, `credits.db.test.ts` |
| An agent that holds several times is charged what it used | C3 |
| An action that outlives the trial is paid by the trial | C1 |
| An action that runs over a refill is paid from the month it started in | C2 |
| An agent that held in two months is paid from both | C2b |
| Plan credits go first, then the pack that ends soonest | `credits.db.test.ts` |
| Every model is priced at twice its cost or more | `credits.test.ts` |
| Holds left by a stopped server are found | `credits.db.test.ts` |

### Brand limits

| Case | Test |
|---|---|
| The limit holds on Agency, stops on other plans, and is back when Agency is | B1 |
| It counts by month | `credits.db.test.ts` |

### Automatic top-ups

| Case | Test |
|---|---|
| Buys when low, and at most the number picked a month | T1 |
| Charged, but the credits couldn't be saved: no "payment failed" email, and they arrive without a second charge | T2 |
| Stripe can't be reached: it waits and tries again | T3 |
| A declined card: one email, no more tries by itself, and a new card or pack works the same day | T4 |
| The card changes between a lost charge and the retry: still one charge | T4b |
| Charged, and every other way failed: the hourly check adds it | T5 |

### When events go missing

| Case | Test |
|---|---|
| One payment that can't be added doesn't hold up the others | R1 |
| A missed renewal, or a move between monthly and yearly, is put right | R2 |
| A workspace that's right is left alone | R3 |
| A live subscription for a deleted workspace is reported | W4 |

### Deleting and history

| Case | Test |
|---|---|
| Deleting a workspace cancels its plans and closes its open checkouts | D1 |
| The usage CSV goes past 1,000 entries | U1 |
| A release without its hold isn't shown as credits added | `credits.test.ts` |
| The CSV can't run as a spreadsheet formula | `credits.test.ts` |

## Check by hand in Stripe's test mode

These depend on Stripe itself, so do them before a big release:

1. Subscribe with `4242 4242 4242 4242`, monthly and yearly, with and without a pack.
2. Pay with `4000 0025 0000 3155` (asks for 3D Secure), then let an automatic top-up run. Expect one email.
3. Change to `4000 0000 0000 0341` (attaches, then declines) and let a top-up run. Expect one email and no credits.
4. Change the plan and cancel it on the billing page. Check the Billing tab after each.

## Running cost

The fixes add about $0 a month at 50 teams and at 500: one more Stripe list call for each automatic top-up and each
hourly check, which Stripe doesn't charge for.
