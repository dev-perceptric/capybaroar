# X limits

X charges us for every post, so it's the one network with a monthly limit.

| Plan | X accounts | X posts a month |
|---|---|---|
| Creator | 1 | 100 |
| Pro, and the trial | 3 | 300 |
| Agency | 10 | 1,000 |

- Each post in a thread counts as one. Months are calendar months in UTC.
- A post with a link, or with a quoted post (it goes out as a link), takes 20 credits when it goes out. They come back if it fails.
- Scheduling checks there's room for the post and its links. Sending checks again, one at a time in the database (`x_take`,
  `064_x_posts.sql`). Deleting a post doesn't give its place back, because X was already paid.
- X results are read twice, after 1 day and 7 days. Other networks are read four times.

The numbers are in `src/lib/plans.ts` and `src/lib/xRules.ts`, and the checks in `src/lib/xLimits.ts`.

## Our own workspace

The workspace with our X account in it has `x_unmetered` on (`068_x_unmetered.sql`). It has no monthly number of X posts
and its links take no credits, because we pay X for them directly. Its posts are still counted in `x_posts`, so we can see what they
cost. It's off for everyone else, and nothing in the app can turn it on.

What it adds to the bill is the same at Beta and Growth, because it's one workspace: at 10 posts a day with 5 links, about
$32 a month (150 links at $0.20, 150 plain posts at $0.015), plus up to $3 for reading results.

## Running cost

X's prices, read 2026-12-30 at docs.x.com/x-api/getting-started/pricing (check the developer console for what we pay): a post
$0.015, a post with a link $0.20, reading a post $0.005, reading a profile $0.01. Followers are read once a day for each
account (check that X bills it as a profile read). A post with its two reads is $0.025.

The most one team can cost in a month, without links: Creator $2.80, Pro $8.40, Agency $28.

| If every team used all of its X posts | Beta (50 teams) | Growth (500 teams) |
|---|---|---|
| All on Creator | $140 | $1,400 |
| All on Pro | $420 | $4,200 |
| All on Agency | $1,400 | $14,000 |

Links pay for themselves at the usual price of a credit (1 cent). In the 20,000 pack a credit is 0.8 cents, so each link
costs us about 4 cents more than it brings in. The trial's 50 free credits cover 2 links.

The Inbox on X (`X_INBOX=1`) is billed by X too and isn't in these numbers.
