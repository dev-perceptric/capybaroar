---
title: Analyze Your Social Media Performance With AI in Capybaroar
desc: Ask Capybaroar's AI agent what worked, what didn't and what to post next. See the steps, prompts to copy, and how to check that its answers hold up.
keyword: analyze social media performance with ai
tags: analytics, ai agents, capybaroar
kind: tutorial
product: claritia
cover: {"type": "analytics", "networks": ["linkedin", "instagram", "youtube", "threads"], "mix": true}
heroAlt: A results chart for LinkedIn, Instagram, YouTube and Threads
publish: 2027-04-09T09:10:00Z
---
Type "how did we do this month?" into Capybaroar's agent and it answers from your own posts, in plain sentences you could read out in a meeting. You don't need to know which chart to open, and you can keep asking until the answer makes sense.

This walkthrough takes you from your first question to a week of drafts based on what you learned. It also shows you how to spot an answer that sounds sure but rests on too few posts, because that happens to everyone at some point.

::answer
In Capybaroar, open **Agents**, start a **New chat**, and ask about the last 7, 30 or 90 days. The agent reads your reach, engagement, best times, formats and top posts, compares them with the period before, and explains what it sees.

- It works on every plan and uses AI credits.
- Suggestions are most useful once about 10 of your posts have results.
- TikTok, Discord, Telegram and WordPress don't send post numbers yet, so the agent can't judge those.
::end

## Check that there's enough to analyze

AI can only explain the numbers it's given, so start with a quick look at what you have. Capybaroar collects each post's results 1 hour, 1 day, 7 days and 30 days after it goes out. A post from this morning will look weak next to one from last week, and that's only because it's younger.

What comes back also differs by network:

| Channel | What Capybaroar can read |
|---|---|
| Instagram | Reach, views, likes, comments, shares, saves |
| Facebook Pages | Reach, views, reactions, comments, shares, clicks |
| LinkedIn Pages | Impressions, reach, likes, comments, shares, clicks |
| LinkedIn profiles | Likes and comments only |
| YouTube | Views, likes, comments |
| Threads | Views, likes, replies, shares |
| Pinterest | Impressions, saves, clicks, video views |

X, Bluesky and Mastodon send numbers too. So if you ask why your LinkedIn profile has no reach, the honest answer is that Capybaroar doesn't get that figure for profiles.

## Ask your first question

1. Open **Agents** in the sidebar and start a **New chat**.
2. Name the period, because the agent works with 7, 30 or 90 days. Thirty is a comfortable start for most small accounts.
3. Ask one thing at a time. "What did best in the last 30 days, and what do those posts have in common?" gets a clearer answer than five questions in one message.
4. Follow up with "which posts are you basing that on?" so you can go and look at them yourself.
5. Keep the **Analytics** screen open in another tab, set to the same period, and compare the main figures.

A message usually costs 8 to 32 credits, depending on how much work it takes. The trial comes with 200, so you can have a proper look around before you pick a plan.

::capy analytics | Your numbers and your questions in one place | See reach, engagement and your top posts for every channel that shares them, then ask the agent what they mean. | /social-media-analytics | See Capybaroar analytics

## Five prompts for five kinds of question

Copy one, fill in the brackets, and send it as it is. Each one asks the agent to show its evidence, which makes a wrong turn much easier to catch.

::prompt A monthly recap
Look at my results for the last 30 days and compare them with the 30 days before. Tell me in five short sentences what changed. Name the three best posts and say what they have in common. If a change rests on fewer than five posts, say so.
::end

::prompt What to make more of
Using the last 90 days, compare my formats (video, picture, text) by average engagements. Tell me how many posts each average comes from. Then suggest one format to post more often and one to try again before I give up on it.
::end

::prompt One channel that worries me
Look only at my [channel name] results for the last 30 days. Compare them with the period before. List the possible reasons for the change, and mark each one as "the numbers show this" or "this is a guess".
::end

::prompt An update for my boss
Write a short update about our social media for the last 30 days, for someone who doesn't use these apps. Explain any term you use. Include one thing that went well, one that didn't, and what we'll do about it. Use only numbers from my analytics.
::end

::prompt From results to next week
Based on my top posts and best times from the last 90 days, plan [number] posts for next week about [topic]. Say which past post inspired each one. Save them as drafts and don't schedule anything.
::end

## Watch out for averages from two posts

This is the slip that catches most people. Say you run a flower shop and the agent tells you video is your best format. You ask how many posts that's based on and get this (the figures are made up for the example):

| Format | Posts | Average engagements |
|---|---|---|
| Video | 2 | 95 |
| Picture | 14 | 40 |
| Text | 6 | 18 |

Video looks more than twice as good. But one of those two videos was your Mother's Day bouquet, which would probably have done well as a photo too. The picture average comes from 14 posts, so it's the one you can lean on today. A sensible next step is to make four or five more videos on ordinary days, then ask again.

Context is the other blind spot. The agent doesn't know that you were closed for a week, that a local paper wrote about you, or that a post went out with the wrong link. Tell it, and the explanation usually gets better right away.

## Add what's missing from other places

For TikTok, open the numbers in the TikTok app and work out the engagement rate there. It takes a minute, and views are the fairest base for short videos.

::tool engagement-rate-calculator | Free engagement rate calculator | Turns likes, comments and shares into a rate you can compare between posts

If you'd like to do all of this from Claude, you can connect it to Capybaroar and ask the same questions there. We explain how in [Claude social media analytics](/blog/claude-social-media-analytics-with-mcp). Writing in Claude doesn't use your Capybaroar credits.

And when someone else needs to see the results every month, a [client report](/client-reports) is the better tool. It comes with the Pro and Agency plans, and it can go out by email on its own.

::product claritia | When your best posts send people to your website, a simple email list helps you stay in touch with them after they've scrolled on.

## Make it a Friday habit

Pick a quiet moment at the end of the week and send the first prompt with "7 days" in place of 30. Write down one thing to repeat and one to change, then ask for drafts. After a month you'll have four of those notes, and together they'll tell you more about your audience than any single chart. If a term on the screen puzzles you along the way, [how to read your analytics dashboard](/blog/how-to-read-your-capybaroar-analytics-dashboard) goes through them one by one.

## FAQ

### Which plan do I need to use AI on my analytics?
Any of them. Analytics and the agent come with every Capybaroar plan, from Solo at $15 a month. The plans differ in how many AI credits you get each month.

### Can the agent look at my competitors?
No. It reads the channels you've connected, and Capybaroar doesn't track other companies' accounts.

### Can I choose my own dates?
Not at the moment. Analytics covers the last 7, 30 or 90 days, so for one campaign it helps to ask soon after it ends and name the posts you mean.

### Will the agent change or delete my posts while it's looking?
It asks before it deletes anything or posts right away, and new posts are saved as drafts unless you ask it to schedule them.
