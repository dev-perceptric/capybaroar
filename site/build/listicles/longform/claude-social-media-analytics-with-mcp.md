---
title: Claude Social Media Analytics: Connect Your Metrics With MCP
desc: Connect Claude to your social media metrics and ask what worked. See which tools share numbers, how to set it up, and prompts that keep the answers honest.
keyword: claude social media analytics
tags: claude, mcp, analytics
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"], "bg": "yolk"}
publish: 2027-03-26T19:30:00Z
---
Claude can help with your social media analytics once it has a direct line to your numbers. It'll tell you, in plain language, what changed last month and what it would try next. You won't have to export a file or copy figures into a chat, and you can ask follow-up questions for as long as you like.

The connection is the easy part. Getting answers you can trust takes a slightly different way of asking, so we'll spend most of our time there.

::answer
To use Claude for social media analytics, connect it to a tool that already collects your metrics, such as Capybaroar, Metricool or Buffer, through MCP. In Claude, open the connectors page in your settings, add the tool, sign in, and switch it on in a new chat. Then ask about a fixed period, for example the last 30 days.

- MCP (Model Context Protocol) is the standard that lets Claude read data from other software.
- Claude sees only what the connected tool has collected.
- Ask for the figures first and the explanation second, so you can check one against the other.
::end

## Tools That Connect Claude to Social Media Analytics

Capybaroar, Metricool, Buffer, Hootsuite, Agorapulse and Postiz can all share social media results with Claude. Your Instagram or LinkedIn results usually reach Claude through a tool you've already linked those accounts to, such as a scheduler. Each tool shares something a little different, so it's good to know what you'll get.

| Tool | What Claude can read | Good to know |
|---|---|---|
| Capybaroar | Reach, engagement, best times, results by format, top posts | On every plan. Periods of 7, 30 or 90 days |
| Metricool | Analytics, including connected ad accounts | Works on Free, with 30 days of metrics |
| Buffer | Post results added together | On Free, dates start within the last 31 days |
| Hootsuite | Analytics and best times, through its Perch server | Needs a Hootsuite plan with that product |
| Agorapulse | Results you can turn into reports | Needs Claude Pro or above |
| Postiz | Results by channel and by post | On every plan |

If you already pay for one of these, start with it, because your history is there. If you run ads on Facebook or Instagram, [Meta has an official server for ad accounts](https://developers.facebook.com/documentation/mcp) as well. It covers paid ads only, so your normal posts still need one of the tools above.

## How to Connect Claude to Your Social Media Metrics

To connect Claude to your metrics, add the tool that collects them as a connector in Claude's settings, then sign in. Capybaroar is our own tool, so we'll use it as the example. For the others, look in Claude's directory first, or use the address from their help page.

1. Open the connectors page in Claude's settings, click **Add**, then **Add custom connector**.
2. Paste `https://app.capybaroar.com/api/mcp` and click **Continue**.
3. Check the name, keep the sign-in option Claude suggests, and click **Add**.
4. Sign in to Capybaroar, choose your workspace and press **Allow**.
5. In a new chat, click **+**, choose **Connectors** and switch it on.

[Claude's help page](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) keeps these steps up to date, and our [Claude page](/claude) has the Capybaroar side. Custom connectors work on every Claude plan, and free users can add one.

::capy analytics | Check Claude's answers against your analytics | Capybaroar collects reach, engagement and top posts from ten kinds of channel, so you can check anything Claude tells you on one screen. | /social-media-analytics | See the analytics

## How to Use Claude for Social Media Analysis

Claude's analysis is easier to trust when you ask for the figures first and the explanation second. If you open with "why did last month go badly?", Claude may look for reasons it went badly, even if it didn't. So it helps to split the work in two.

First, ask for the plain facts:

::prompt Step 1: Claude prompt to get the figures
Use Capybaroar. Show my results for the last 30 days next to the period before. Give me a table with posts, reach, engagements and engagement rate. Add a second table with my top five posts, their channel, date and engagements. No comments or advice yet.
::end

Compare two or three of those figures with your analytics screen. When they match, ask for the meaning:

::prompt Step 2: Claude prompt to explain the figures
Based only on those tables, what are the two most useful things I should know? For each one, say how many posts it rests on and what else could explain it. Then suggest one small test for next month.
::end

The part about "what else could explain it" is there for a reason. Reach can drop because you posted less, because it was a holiday week, or because one lucky post made the month before look unusually good.

## Claude Prompts for Social Media Analytics

These three prompts help you compare post formats, carry a good topic to another channel and write a summary for your manager.

::prompt Claude prompt to compare post formats
Use Capybaroar. For the last 90 days, compare my video, picture and text posts by average engagements, and show how many posts are in each group. If a group has fewer than five posts, tell me it's too early to say.
::end

::prompt Claude prompt to reuse top topics on other channels
Use Capybaroar. Look at my top posts from the last 90 days. Is there a topic that did well on one channel that I haven't posted on another? Suggest two, and explain how you'd change each one for the new channel.
::end

::prompt Claude prompt for a short summary for your manager
Turn what we found into five sentences for my manager. Start with the most important change. Use round numbers, explain any social media term, and end with what we'll do next month.
::end

## Common Mistakes With Claude and Social Media Metrics

Claude can misread social media metrics when networks count things differently or when some of your data is missing. It reads quickly and writes confidently, and that mix can hide small mistakes. These are the ones to look for.

**Different networks count differently.** A "view" on YouTube and an "impression" on LinkedIn aren't the same thing. Compare a channel with its own past, and be careful with claims that one channel "beats" another.

**A rate can look better than it is.** Say your Instagram posts reached 4,000 people and got 200 engagements, which is 5%. Your LinkedIn posts reached 600 and got 48, which is 8%. LinkedIn has the higher rate, yet Instagram still reached far more people. Which one matters depends on what you want this month.

**Some channels are missing.** In Capybaroar, TikTok, Discord, Telegram and WordPress don't send post results, so Claude won't know about them. It helps to say so in your request, otherwise "all my channels" means something different to each of you.

**It doesn't know your week.** Tell it about sales, holidays and that post a big account shared. One sentence of background can change the whole reading.

## How to Analyze Social Media Data in Claude Without MCP

You can analyze social media data in Claude without a connection by attaching a file. Export your results from the network or your scheduler, add the file to a chat, and use the same two steps. LinkedIn lets you download post results, and we show where in [how to export LinkedIn post analytics](/blog/how-to-export-linkedin-post-analytics). Take out names and email addresses first if the file has any, since Claude doesn't need them to find a pattern.

The catch is that a file is a snapshot. You'll have to export again next month, which is fine for a yearly review and tiring as a weekly habit.

::product arrowsterr | Your social numbers show who found your posts, and a similar check for Google and AI answers shows who is finding your website.

## Conclusion

Claude makes social media analytics easier to read, as long as you ask for the figures first and check a few of them yourself. A good next step is to save your two prompts somewhere handy and run them on the same day each month. Because the questions stay the same, the answers become easy to compare, and by the third month you'll start to see your own patterns.

When you're ready to act on them, Claude can plan the next posts in the same chat, and our guide to [scheduling from Claude](/blog/how-to-schedule-posts-from-claude-with-the-capybaroar-mcp) picks up from there.

## FAQ

### Can Claude see my Instagram insights directly?
No. It needs a tool in between that has permission to read them. Some networks also require a business or creator account before they share results.

### Is it safe to let Claude read my social media analytics?
Reading can't change your posts, so it's a low-risk place to start. Use the tool's official connector, sign in on its own page, and remove the connector if you stop using it.

### Can Claude make charts from my social media results?
Yes, it can usually draw a simple one from a table. For something clients see every month, a [report from your scheduler](/client-reports) is often neater, because it looks the same each time.

### Do I need a paid Claude plan for social media analytics?
It depends on the tool. Custom connectors also work on Claude's free plan, while Agorapulse, for example, asks for Claude Pro or above.
