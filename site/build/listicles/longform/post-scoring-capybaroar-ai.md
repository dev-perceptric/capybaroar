---
title: How to Score Posts With Capybaroar AI Before You Publish
desc: Use a ten-point scorecard and one AI prompt to rate your drafts before they go out, then compare the scores with real results in Capybaroar.
keyword: post scoring
tags: capybaroar, post scoring, ai agent, content quality
kind: tutorial
product: arrowsterr
cover: {"type": "agent", "ai": "chatgpt", "networks": ["tiktok", "linkedin", "facebook"], "mix": true}
heroAlt: A chat with ChatGPT filling a calendar with posts
publish: 2027-04-04T06:37:00Z
---
Giving a draft a score out of ten helps you catch a weak post while it's still easy to fix. It also takes the guesswork out of feedback, because "the first line got a zero" is much easier to act on than "I don't love it".

Capybaroar doesn't put a score on your posts by itself, and we'd like to be upfront about that. What it does have is an AI agent that can read your drafts and follow rules you give it, plus your real results to compare with later. Put those together and you have a scoring habit that takes a few minutes a week.

::answer
To score a post, rate five things from 0 to 2: the first line, one clear idea, a real detail, the fit with the network and the next step. That gives you a score out of 10. Paste the same rules into the Capybaroar agent and it can score all your drafts for the week at once.

- 8 or more: schedule it.
- 5 to 7: fix the lowest row first.
- 4 or less: add facts, then write it again.
::end

## The ten-point scorecard

These five checks cover what a reader decides in the first moments. The points and the cutoffs are our suggestion, so change them once you know your audience better.

| Check | 0 points | 1 point | 2 points |
|---|---|---|---|
| First line | Could open any post | Says the topic | Makes you want the second line |
| One idea | Three topics at once | One topic, with a detour | One idea from start to end |
| Real detail | No name, number or example | One detail, a bit general | A detail only you could write |
| Network fit | Too long, or missing a picture it needs | Fits, but was clearly made for another network | Reads as if it was written for this one |
| Next step | None | "Check our website" | One small, clear thing to do |

It's kinder, and more useful, to score the post and leave the person out of it. If you score a teammate's draft, share the lowest row and one idea for fixing it.

## A draft scored by hand

Try a few by hand before you ask AI, so you know what a fair score looks like. Say you run a small gym, and this is the draft for Facebook:

*We are excited to announce our new morning classes! Check out our website for more info.*

And here's a second version, after the owner added a few real details:

::copy The same news, second version | facebook
6:15 a.m. Twelve bikes. Coffee at 7.

That's our new Tuesday and Thursday ride, made for people who have to be at work by 8. The first one is on April 13, and beginners get the front row so Maya can help with the setup.

Comment "bike" and we'll save you one.
::end

| Check | First draft | Second version |
|---|---|---|
| First line | 0 | 2 |
| One idea | 2 | 2 |
| Real detail | 0 | 2 |
| Network fit | 1 | 1 |
| Next step | 1 | 2 |
| **Total** | **4** | **9** |

The missing point is for the picture. A photo of the bikes at dawn would earn it.

## Let the agent score your drafts

Once the rules feel right, the agent can do the first pass on everything you've planned. Open **Agents** in the sidebar, press **New chat** and paste this:

::prompt Score my drafts for next week
Look at my drafts for the next 7 days and score each one out of 10. Give 0, 1 or 2 points for each of these:
1. First line: would a stranger want to read the second line?
2. One idea: does it stay on a single topic?
3. Real detail: is there a name, number or example only we could write?
4. Network fit: right length and style, and a picture if the network needs one?
5. Next step: is there one small, clear thing to do?
Show a table with the scores, the lowest row for each post and one suggested fix. Be strict. Don't change any posts yet.
::end

The last line matters, because it gives you time to agree or disagree. When you've read the table, you can answer with something like "rewrite the first line of the Tuesday post, and leave the rest". Each message costs the credits it uses, usually about 8 to 32.

::note How much to trust the number
An AI score is an opinion about the writing. It doesn't know your readers the way you do, and it may give the same post a 7 today and an 8 tomorrow. Use it to find the weakest row, and let your own sense of your readers make the final call.
::end

::capy agent | Ask for a second opinion on your week | The agent reads the drafts on your calendar, tells you what's weak, and changes only what you agree to. | /ai-social-media-agent | Meet the agent

## Checks Capybaroar already does for you

You can leave some things off your scorecard, because the post editor looks after them:

- It counts characters for each network, and won't let you schedule a post that's too long.
- It tells you in amber when something required is missing, such as a YouTube title or a picture for Instagram.
- It warns you when your text has one of the **Words to avoid** in your brand kit.
- **Best time** chips suggest an hour, so timing doesn't need a row of its own.

For the rows you do score, the **Rewrite** menu has a matching fix. **Stronger first line** helps with a low first row, and **Fit to this network** helps with the fourth. Each costs 4 credits.

## See whether your scores were right

This is the part that makes scoring worth doing. After a month or so, check your scores against what readers did.

1. Keep a small sheet with each post's score on the day you schedule it.
2. Wait until the posts are at least 7 days old, since results keep coming in after the first day.
3. Open **Analytics**, pick 30 or 90 days, and look at **Top posts**.
4. Compare. Did your 9s end up near the top? Did a 5 surprise you?

Go easy on conclusions from a handful of posts, because one share from the right person can lift anything. After 20 or 30, you'll usually start to see a pattern. If posts with a high "real detail" score keep winning, you might give that row 3 points. Our guide to [reading your analytics](/blog/how-to-read-your-capybaroar-analytics-dashboard) explains each number, and [why posts underperform](/blog/track-underperforming-posts) helps with the ones that fell flat.

::product arrowsterr | The same habit works for articles on your website, where the thing to check is whether Google and ChatGPT bring your page up at all.

## Score three posts today

Pick two you've already published and one that's waiting. Scoring old posts first is a relaxed way to learn, because nothing is riding on them. By the third one you'll notice yourself fixing the first line before you even get to the table, and that's when the scorecard has done its job.

## FAQ

### Does Capybaroar have an automatic post score?
No, there's no built-in score today. You can ask the agent to score drafts with your own rules, as shown above.

### Is a high score a promise of more reach?
No. The score tells you a post is clear and specific. Reach also depends on your followers, the timing and what else is in the feed that day.

### Should I delete posts with a low score?
Usually there's no need. A low score often means a fact is missing, so add one, rewrite the first line and score it again.

### Can I use this scorecard with Claude or ChatGPT?
Yes. Paste the prompt along with your drafts. If you connect Claude to Capybaroar [through MCP](/mcp), it can read the drafts from your calendar itself.
