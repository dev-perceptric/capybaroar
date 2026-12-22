---
title: Hootsuite MCP: Setup, Features and Alternatives
desc: Hootsuite has four MCP servers for Claude, ChatGPT, Copilot and Gemini. See what each one does, which you need, how to connect it, and what else to consider.
keyword: hootsuite mcp
tags: hootsuite, mcp, claude, chatgpt
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude", "chatgpt"], "via": "hootsuite.com", "to": ["instagram", "linkedin", "tiktok"], "take": 5}
publish: 2027-03-18T20:18:00Z
---
Hootsuite has four separate MCP servers, and most people need only one or two of them. Once you know which is which, you can connect the right one to Claude or ChatGPT and skip the rest.

MCP (Model Context Protocol) is a standard that lets AI apps use other software when you ask in plain words. So you could type "what's scheduled for next week?" in Claude and get the answer from your Hootsuite calendar. The details here come from [Hootsuite's own MCP page](https://www.hootsuite.com/integrations/mcp), read in December 2026.

::answer
Hootsuite MCP is a set of four official servers, one for each Hootsuite product. Perch covers planning and publishing, Nest covers messages and comments, Lumen covers listening, and Parliament covers employee advocacy (staff sharing company posts).

- To connect one, paste its address into your AI app's connector settings and sign in with your Hootsuite account.
- You need an active Hootsuite account that includes the product behind the server.
- Hootsuite recommends that a person reviews what the AI drafts.
::end

## What Is the Hootsuite MCP Server?

The Hootsuite MCP is a set of four official servers, one for each Hootsuite product, and each has its own address. You connect only the ones you need.

| Server | What you'd use it for | Address |
|---|---|---|
| Perch | Drafting, scheduling, best times, results | `https://mcp.hootsuite.com/perch` |
| Nest | Sorting messages, replying, notes, tags | `https://mcp.hootsuite.com/nest` |
| Lumen | Mentions, sentiment, trends, competitors | `https://mcp.hootsuite.com/lumen` |
| Parliament | Posts for employees to share | `https://mcp.hootsuite.com/parliament` |

Splitting them up has a benefit that's easy to miss. A teammate who only answers customers can connect Nest and nothing else, so their AI app never gets near the publishing calendar.

## Which Hootsuite Server Should You Connect First?

Connect the Hootsuite server that covers the part of your week that feels heaviest, whether that's publishing, messages, listening or employee posts.

- **Your calendar is always half empty.** Connect Perch. It can brainstorm, look in your content library, check what did well and schedule posts.
- **Messages pile up.** Connect Nest. It can sort the inbox, assign conversations to teammates, use your saved replies and leave internal notes.
- **Your boss keeps asking what people think of you.** Connect Lumen for mentions, sentiment (whether people sound happy or cross) and short summaries of competitors.
- **You want staff to share company news.** Connect Parliament to create those posts and manage them.

It's tempting to add all four on day one. Try one for a week first, because an AI app with fewer actions to choose from tends to pick the right one more often, and you'll learn how it behaves.

## How to Connect Hootsuite MCP to Claude and ChatGPT

To connect Hootsuite MCP, find Hootsuite in your AI app's directory or paste the server's address into its connector settings, then sign in with your Hootsuite account. Hootsuite says Claude and ChatGPT have ready-made connectors, so it's worth looking in the directory before you paste anything.

### Connect Hootsuite MCP to Claude

1. Open the connectors page in your settings and search for Hootsuite.
2. If the one you want isn't there, click **Add**, then **Add custom connector**.
3. Paste the server's address from the table and click **Continue**.
4. Sign in with your Hootsuite account when Claude asks.
5. In a new chat, click **+**, choose **Connectors** and switch it on.

Claude's free plan [allows one custom connector](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp). If you want two or more Hootsuite servers as custom ones, you'll need a paid Claude plan.

### Connect Hootsuite MCP to ChatGPT

Open **Plugins** in the sidebar, find Hootsuite and select **Connect** if it asks. Adding a server by its address is a different route, and [OpenAI's help page](https://help.openai.com/en/articles/12584461) lists it for Business, Enterprise and Edu workspaces on the web. Older instructions may send you to **Settings**, then **Apps**. The names have changed over time, so look for Plugins if you don't see that.

### Connect Hootsuite MCP to Copilot or Gemini

Hootsuite says these need access from your IT admin. Send them the address for the one server you need, along with a line about what you'll use it for, and you'll save a round of questions.

## Hootsuite Prompts to Try in Claude or ChatGPT

A good first Hootsuite prompt asks the AI to read something and wait, so you can check the answer before it changes anything. Here's one each for Perch, Nest and Lumen.

::prompt Hootsuite Perch prompt to check next week's posts
Use Hootsuite Perch. Show me what's scheduled for the next seven days, and point out any day with no post. Then suggest three ideas based on what did well in the last month. Don't schedule anything until I choose.
::end

::prompt Hootsuite Nest prompt to sort today's messages
Use Hootsuite Nest. Go through the open messages from today. Group them into questions, complaints and thanks. For each complaint, suggest a calm reply and tell me who on the team should see it. Wait for my yes before you send or assign anything.
::end

::prompt Hootsuite Lumen prompt to sum up brand mentions
Use Hootsuite Lumen. Summarize what people said about [brand] in the last week in five sentences. Quote two real mentions, one kind and one critical. Tell me if there were too few mentions to draw a conclusion.
::end

Try to keep the last sentence of the Lumen prompt. When there's little to go on, an AI will often fill the space with confident wording, and asking directly is a good way to stop it.

## How Much Does Hootsuite MCP Cost?

To use Hootsuite MCP you need a Hootsuite account, which is priced per user and starts at $99 a month on the yearly rate:

::pricing hootsuite

The pricing page mentions MCP connectors, and the MCP page says you need access to the product behind each server. What we couldn't find is a clear list of which plan opens which server, so ask before you buy:

::checklist Questions for Hootsuite's sales or support team
- Which of the four MCP servers does our plan include?
- Is there a limit on how many requests we can make?
- Do our approval steps still apply to posts made from an AI app?
- Can an admin see or switch off a teammate's connection?
::end

## Hootsuite MCP Alternatives

Agorapulse, SocialPilot, Buffer and Capybaroar also have official MCP servers, and one of them may suit you if the price or the four-part setup feels like too much for your team.

| Tool | A better match when | Starting price |
|---|---|---|
| Agorapulse | The inbox is your main job and you want replies confirmed first | $79 per user a month |
| SocialPilot | You're an agency with many accounts and a modest budget | $25.50 a month billed yearly |
| Buffer | You have a few channels and want to start free | Free, then $5 a month per channel billed yearly |
| Capybaroar | You want posts, comments and results from one connection | $15 a month |

Sprout Social has an official server too. At the time of writing, its help pages describe the connection for ChatGPT only, so check first if you use Claude. We go through it in [Sprout Social MCP](/blog/sprout-social-mcp-features-setup-and-alternatives).

Capybaroar is our own tool. One address covers planning, comments and analytics, and every plan includes it. What we don't have is social listening, employee advocacy or direct messages from most networks, so a large brand team will find much more in Hootsuite. For a small team that mostly posts and answers comments, one connection at a [flat price](/pricing) may be all you need.

::capy agent | Connect Claude to your posts, comments and results | Connect Capybaroar to Claude once, then plan a week, check your numbers and answer comments in the same chat. | /mcp | See the MCP server

::product arrowsterr | Lumen listens to social media, and there's a newer place where people hear about brands: the answers that ChatGPT, Gemini and Google's AI give them.

## Conclusion

Hootsuite MCP lets Claude, ChatGPT and other AI apps work with your Hootsuite account, and it's easiest to learn one server at a time. To roll it out to a team, pick one person and one server for the first week. Ask them to note which requests went well and which needed fixing, then share those notes with the next person who joins. By the second week you'll have a short list of requests that work for your brand, and that's far more useful than a long training document.

If you'd like to understand the technology first, [what MCP means for social media teams](/blog/what-is-mcp-a-guide-for-social-media-teams) is a friendly place to begin.

## FAQ

### Is Hootsuite MCP the same as Hootsuite Wisdom?
No. Wisdom is the AI assistant inside Hootsuite. The MCP servers let an outside app, such as Claude or ChatGPT, work with your Hootsuite account.

### Can Claude publish through Hootsuite?
Yes, publishing and scheduling are part of the Perch server. Tell it whether you want a draft or a scheduled post, and read the text before you agree.

### Do I need a developer to connect Hootsuite MCP?
Usually not. For Claude and ChatGPT it comes down to finding the connector or pasting an address, then signing in. Copilot and Gemini may need your IT team.

### Does Hootsuite have a free plan?
No, but it does offer a 14-day free trial.
