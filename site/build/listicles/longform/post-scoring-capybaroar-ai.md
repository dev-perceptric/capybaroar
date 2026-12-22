---
title: Social Media Post Scoring: How to Rate Your Posts with AI
desc: Social media post scoring helps you catch weak posts before they go out. Get a ten-point scorecard, an AI prompt to rate your drafts and a worked example.
keyword: social media post scoring
tags: capybaroar, post scoring, ai agent, content quality
kind: tutorial
product: arrowsterr
cover: {"type": "agent", "ai": "chatgpt", "networks": ["tiktok", "linkedin", "facebook"], "mix": true}
publish: 2027-04-04T06:37:00Z
---
Social media post scoring means giving a draft a score out of ten before you publish it, so you can catch a weak post while it's still easy to fix. It also makes feedback clearer, because "the first line got a zero" is much easier to act on than "I don't love it".

Capybaroar, our own scheduler, doesn't put a score on your posts by itself, and we'd like to be upfront about that. It does have an AI agent that can read your drafts and follow rules you give it, plus your real results to compare with later. Together they make scoring a habit that takes a few minutes a week.

::answer
To score a post, rate five things from 0 to 2: the first line, one clear idea, a real detail, the fit with the network and the next step. That gives you a score out of 10. Paste the same rules into the Capybaroar agent and it can score all your drafts for the week at once.

- 8 or more: schedule it.
- 5 to 7: fix the lowest row first.
- 4 or less: add facts, then write it again.
::end

## How to Score Social Media Posts Out of 10

To score a social media post out of 10, give it 0, 1 or 2 points on each of these five checks. They cover what a reader decides in the first moments. The points and the cutoffs are our suggestion, so feel free to change them once you know your audience better.

| Check | 0 points | 1 point | 2 points |
|---|---|---|---|
| First line | Could open any post | Says the topic | Makes you want the second line |
| One idea | Three topics at once | One topic, with a detour | One idea from start to end |
| Real detail | No name, number or example | One detail, a bit general | A detail only you could write |
| Network fit | Too long, or missing a picture it needs | Fits, but was clearly made for another network | Reads as if it was written for this one |
| Next step | None | "Check our website" | One small, clear thing to do |

If you score a teammate's draft, it helps to share the lowest row and one idea for fixing it. That keeps the talk about the post and makes the feedback easier to use.

## Social Media Post Scoring Example

In this example, a Facebook draft goes from 4 points to 9 after the owner adds a few real details. It helps to score a few by hand like this before you ask AI, so you know what a fair score looks like. Say you run a small gym, and this is the draft:

*We are excited to announce our new morning classes! Check out our website for more info.*

And here's the second version:

::copy The same Facebook post with real details | facebook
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

The missing point is for the picture, and a photo of the bikes at dawn would earn it.

## How to Score Your Posts with AI in Capybaroar

To score your posts with AI, give the Capybaroar agent the same five rules and ask it to rate every draft for the week. Open **Agents** in the sidebar, press **New chat** and paste this:

::prompt Score my drafts for the next 7 days
Look at my drafts for the next 7 days and score each one out of 10. Give 0, 1 or 2 points for each of these:
1. First line: would a stranger want to read the second line?
2. One idea: does it stay on a single topic?
3. Real detail: is there a name, number or example only we could write?
4. Network fit: right length and style, and a picture if the network needs one?
5. Next step: is there one small, clear thing to do?
Show a table with the scores, the lowest row for each post and one suggested fix. Be strict. Don't change any posts yet.
::end

The last line asks the agent not to change anything, so you have time to agree or disagree. When you've read the table, you can answer with something like "rewrite the first line of the Tuesday post, and leave the rest". Each message costs the credits it uses, usually about 8 to 32.

::note How much to trust an AI post score
An AI score is an opinion about the writing. It doesn't know your readers the way you do, and it may give the same post a 7 today and an 8 tomorrow. Use it to find the weakest row, and let your own sense of your readers make the final call.
::end

::capy agent | Ask the AI agent to review your drafts | The agent reads the drafts on your calendar, tells you what's weak, and changes only what you agree to. | /ai-social-media-agent | Meet the agent

## Automatic Post Checks In the Capybaroar Editor

The Capybaroar editor already checks length, required fields and words to avoid, so you can leave those off your scorecard:

- It counts characters for each network, and won't let you schedule a post that's too long.
- It tells you in amber when something required is missing, such as a YouTube title or a picture for Instagram.
- It warns you when your text has one of the **Words to avoid** in your brand kit.
- **Best time** chips suggest an hour, so timing doesn't need a row of its own.

For the rows you do score, the **Rewrite** menu has a matching fix. **Stronger first line** helps with a low first row, and **Fit to this network** helps with the fourth. Each costs 4 credits.

## How to Compare Post Scores with Your Analytics

After a month or so, compare your post scores with what readers did, so you learn which checks matter most for your audience.

1. Keep a small sheet with each post's score on the day you schedule it.
2. Wait until the posts are at least 7 days old, since results keep coming in after the first day.
3. Open **Analytics**, pick 30 or 90 days, and look at **Top posts**.
4. See whether your 9s ended up near the top, and whether a 5 surprised you.

It's best to be careful with conclusions from a handful of posts, because one share from the right person can lift anything. After 20 or 30, you'll usually start to see a pattern. If posts with a high "real detail" score keep winning, you might give that row 3 points. Our guide to [reading your analytics](/blog/how-to-read-your-capybaroar-analytics-dashboard) explains each number, and [why posts underperform](/blog/track-underperforming-posts) helps with the ones that fell flat.

::product arrowsterr | The same habit works for articles on your website, where the thing to check is whether Google and ChatGPT bring your page up at all.

## Conclusion

Post scoring gives you a quick way to find the weakest part of a draft and fix it before anyone sees it. To try it today, pick two posts you've already published and one that's waiting. Scoring old posts first is a relaxed way to learn, because nothing depends on them. By the third one you may notice yourself fixing the first line before you even get to the table, and that's a lovely sign the habit is working.

## FAQ

### Does Capybaroar have an automatic post score?
No, there's no built-in score today. You can ask the agent to score drafts with your own rules, as shown above.

### Does a high post score mean more reach?
Not always. The score tells you a post is clear and specific. Reach also depends on your followers, the timing and what else is in the feed that day.

### Should I delete social media posts with a low score?
Usually there's no need. A low score often means a fact is missing, so add one, rewrite the first line and score it again.

### Can I score posts with Claude or ChatGPT?
Yes. Paste the prompt along with your drafts. If you connect Claude to Capybaroar [through MCP](/mcp), it can read the drafts from your calendar itself.
