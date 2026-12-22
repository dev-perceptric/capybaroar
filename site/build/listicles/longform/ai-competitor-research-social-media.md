---
title: AI Competitor Research on Social Media: A Practical Guide
desc: Study your competitors' social posts with AI in one afternoon. What to collect, four prompts to copy, two simple formulas, and when a paid tool is worth it.
keyword: ai competitor research social media
tags: ai, competitor research, analytics
kind: guide
product: arrowsterr
cover: {"type": "search", "network": "tiktok", "bg": "yolk"}
heroAlt: A search on TikTok with the best match picked
publish: 2027-02-04T08:49:00Z
---
You can learn a lot about what your customers want by reading what your competitors post, and AI makes that reading go much faster. Below is a way to do it with public posts, a spreadsheet and any chat assistant, so you'll finish with ideas you can use this month.

One thing to know first: an assistant can't see a competitor's private numbers, and it may guess if you let it. So the plan is simple to describe. You collect the facts, AI sorts them, and you check the answer.

::answer
Pick three to five competitors and copy their last 20 to 30 public posts into a sheet with the date, topic, format, likes and comments. Ask AI to group them, compare each post with that account's own average, and pull out questions people ask in the comments. Then use the gaps you find to plan your own posts.

- Compare rates, because a big account always wins on raw likes.
- The comments usually teach you more than the posts do.
::end

## What you can see, and what stays private

It helps to set expectations before you begin, because this is where a lot of competitor reports go wrong.

You can see an account's public posts, how often it posts, its formats, its public likes and comments, its follower count and how it replies to people. You can't see its reach, its clicks, its sales or how much it paid to promote a post. A post with huge numbers may have had an ad budget behind it, and nothing on the page will tell you how large.

If an AI answer includes a competitor's reach or revenue, ask where that number came from. In most cases it's an estimate written like a fact.

## Choose who to study

Three to five accounts is plenty. More than that and you'll spend your afternoon copying posts.

- **Two direct competitors**, the ones customers mention when they compare you.
- **One that's a step ahead**, so you can see what growing looks like.
- **One from a neighboring field** with the same audience. A yoga studio might study a running shop.

That last one is worth keeping even though it feels off topic. Ideas from outside your field look fresh when you bring them in, while ideas from inside it often look borrowed.

## Collect the posts by hand

This part is a bit slow, and we'd be fibbing if we said otherwise. Budget about 20 minutes for each account. Automated scrapers exist, but unofficial ones don't come from the networks, and doing it by hand has a benefit: you'll notice things while you scroll that a file won't show you.

Make a sheet with these columns. You can paste this line into a new file to get going.

::code Columns for your sheet
account,followers,date,network,format,first line,topic,likes,comments,shares,notable comment
::end

For the last column, copy one comment that made you stop. A question, a complaint or a "where can I buy this?" is ideal. Leave out people's names, since you won't need them.

If LinkedIn is where you compete, a Page admin has a shortcut. The [Page analytics area](https://www.linkedin.com/help/linkedin/answer/a551206) has a Competitors tab, and we explain it in [competitor insights on LinkedIn](/blog/competitor-insights-linkedin-company-pages).

## Make the numbers fair

An account with 90,000 followers will beat one with 3,000 on likes every time. To compare them, turn the likes and comments into a rate. This is the [engagement rate by followers](https://blog.hootsuite.com/calculate-engagement-rate/):

engagements on the post ÷ followers × 100

Say the small account gets 90 likes and comments on a post. That's 90 ÷ 3,000 × 100, or 3%. If the big one gets 450, that's 0.5%. The small account has the stronger post, and that's the one to study. Our free [engagement rate calculator](/tools/engagement-rate-calculator) does the sum for you.

Here's what's typical for brands, so you can tell a good post from an ordinary one. TikTok's figure also counts shares and saves, which is part of why it's higher:

::bars Average engagement rate by followers, 2025 | % | Socialinsider, 2026 | https://www.socialinsider.io/social-media-benchmarks
TikTok | 3.70
Instagram | 0.48
Facebook | 0.15
X | 0.12
::end

There's a second number that shows who owns the conversation. [Share of voice](https://sproutsocial.com/insights/share-of-voice/) is your mentions divided by everyone's mentions, yours included. If people mentioned you 30 times this month and your competitors 120 times in total, your share is 30 ÷ 150, or 20%.

## Four prompts for the analysis

Attach or paste your sheet, then go one prompt at a time. Asking for the evidence each time keeps the assistant honest, because it has to point at rows you can check.

::prompt 1. Sort and compare
This sheet has public social posts from [number] accounts. Use only what's in the sheet.

Group the posts by topic and by format. For each account, find its average engagement rate, then list the posts that did at least twice as well as that account's own average. Show the row for each one.

If a number is missing, say so. Don't estimate reach, clicks or sales.
::end

::prompt 2. Read the comments
Look at the "notable comment" column. Group the comments into questions, complaints, praise and buying signals. For each group, quote two comments word for word. Then list the questions that the account never answered.
::end

::prompt 3. Find the gaps
We are [business]. We sell [offer] to [audience], and we're different because [reason].

Based on the sheet, which topics does everyone cover? Which customer questions does nobody answer well? Where could we say something true that these accounts can't? Give me five gaps and the evidence for each.
::end

::prompt 4. Turn gaps into posts
Take gaps [numbers]. For each, suggest two posts we could make with our own photos, stories or numbers. Don't reuse their wording, their jokes or their picture ideas. Tell me what I'd need to prepare.
::end

::note Check three rows before you trust the rest
Pick three claims from the first answer and find the rows yourself. If all three are right, carry on. If one is wrong, ask the assistant to redo the count and show its working, because long sheets are where mistakes creep in.
::end

## Turn what you found into next month's posts

Research tends to die in a document, so give it a small job. Choose two gaps, plan four posts, and put them on the calendar before you close the sheet.

Say you run a plant shop, and you notice that three competitors post lovely photos while people keep asking "will this survive a dark apartment?" That one question could become a short video, a Pin and a pinned comment, and you'd be the shop that answered it.

::capy analytics | See whether your answer worked | Plan the posts that fill the gap, then watch reach, engagement and your top posts by format. Your own numbers tell you which ideas to repeat. | /social-media-analytics | See analytics

Capybaroar is our own tool, and it shows your results, so it won't track a competitor for you. What it does well is the next step. The [Capybaroar agent](/ai-social-media-agent) can turn your list of gaps into drafts, and after a few weeks your results show which ones landed.

## When a paid tool earns its price

Doing this by hand once a quarter works fine for most small teams. If you need it every week, or for many clients, a tool that tracks other accounts will save you real time.

| Tool | Good for | Starting price |
|---|---|---|
| [Socialinsider](https://www.socialinsider.io/pricing) | Comparing accounts across networks, on every plan | $83 a month, billed yearly |
| [Metricool](https://metricool.com/pricing/) | Competitor analysis next to your own scheduling | $20 a month, billed yearly |
| [Hootsuite](https://www.hootsuite.com/plans) | Competitor tracking inside a large team suite | $99 per user a month, billed yearly |
| [Awario](https://awario.com/pricing/) | Mentions of any brand across the web | $29 a month, billed yearly |

Check which plan includes the competitor feature before you pay, since limits differ. Our guide to [measuring how fast a competitor grows](/blog/competitor-follower-growth) covers one free number you can track without any of them.

::product arrowsterr | Your competitors also turn up in ChatGPT and Google answers, and it's helpful to know which questions bring up their name instead of yours.

## Begin with one competitor and 20 posts

Choose the account your customers mention most and copy its last 20 posts. Run the first two prompts and see what surprises you. That's usually enough to give you a good idea or two, and it makes the full version feel much smaller. Happy reading.

## FAQ

### Can ChatGPT or Claude look at a competitor's profile for me?
Sometimes they can find public pages through web search, but they often miss recent posts or can't open a network at all. A sheet you filled in yourself gives you answers you can check.

### Is it okay to study competitors' posts?
Reading public posts and learning from them is normal. Copying their text, pictures or ideas closely isn't, and it also tends to do badly, because their audience has seen it already.

### How often should I repeat this?
Once a quarter suits most small teams. Between rounds, a quick look at each account once a month will tell you if something big has changed. It pairs nicely with a look at your own month in Capybaroar, so you see both sides at once.

### How many posts do I need for a fair picture?
Twenty to thirty posts per account is a sensible start. With fewer, one lucky post can make an ordinary topic look like a winner.
