---
title: Buffer MCP: How It Works and Best Alternatives
desc: Buffer MCP lets Claude or ChatGPT draft, queue and schedule your posts, even on the free plan. See the server URL, setup, limits and four alternatives.
keyword: buffer mcp
tags: buffer, mcp, claude, chatgpt
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude", "chatgpt"], "via": "buffer.com", "to": ["instagram", "linkedin", "tiktok"]}
publish: 2027-01-29T19:18:00Z
---
Buffer MCP lets you plan your posts from Claude, ChatGPT or another AI app, and it comes with every Buffer plan, the free one included. If you've been curious about running your calendar from a chat, that makes it one of the cheapest ways to find out whether you like it.

Below you'll find what the connection can do, how to set it up, and how to word a request so nothing goes out before you're ready. We make Capybaroar, which has an MCP server too, so please keep that in mind when you reach the alternatives.

::answer
Buffer MCP is Buffer's official connection for AI apps. You add `https://mcp.buffer.com/mcp` to Claude, ChatGPT or a similar app, sign in to Buffer, and then ask in plain words for drafts, scheduled posts or a look at your results.

- It's part of every Buffer plan, including Free.
- It can publish straight away if you ask it to, so say "save as a draft" when that's what you want.
- Its list of actions doesn't include replying to comments.
::end

## What Can You Do with Buffer MCP?

With Buffer MCP, you can ask an AI app to write and schedule posts, fix them, save ideas and check your results. MCP stands for Model Context Protocol, a shared standard that lets AI apps use other software. Each thing the app can do is called a tool. [Buffer's developer page](https://developers.buffer.com/guides/integrations/mcp) lists quite a few, and they come down to these jobs:

| Job | What you could ask |
|---|---|
| Look around | "Which channels do I have, and what's queued this week?" |
| Write and place posts | "Draft a LinkedIn post about our new hours and put it on Thursday" |
| Fix a post | "Shorten Tuesday's caption" |
| Save an idea | "Keep this thought as an idea for later" |
| Check results | "How did last month's posts do overall?" |
| Reuse a layout | "Save this as a template" |
| Add pictures | "Use this file for Friday's post" |

There's also a ready-made prompt for reviewing your week, called `review_weekly_posts`. Comments are the one everyday job we don't see on the list, so you'd still answer those in Buffer itself.

## How to Connect Buffer to Claude or ChatGPT with MCP

You can connect Buffer MCP from Buffer itself or from your AI app, and both ways end with you signing in to Buffer and approving the access. You don't need an API key for most apps.

**Start from Buffer.** At the time of writing, you open **Apps & Integrations**, then **Integrations**, and pick your AI app.

**Start from your AI app.** Look for Buffer in the app's own directory, because that's usually the fewest clicks.

1. In Claude, open the connectors page in your settings and search for Buffer. If you can't find it, click **Add**, then **Add custom connector**, and paste `https://mcp.buffer.com/mcp`.
2. In ChatGPT, open **Plugins** in the sidebar, choose Buffer, and select **Connect** if it asks.
3. Sign in to Buffer and approve the access.
4. Start a new chat and ask "Which Buffer channels can you see?" to check that it worked.

In Claude Code you can add the same address with one line:

::code Add Buffer to Claude Code
claude mcp add --transport http buffer https://mcp.buffer.com/mcp
::end

::note If you connected before December 9, 2026
Buffer asks people who connected earlier to disconnect and connect again, so the app gets permission to upload files.
::end

## Buffer MCP Prompts for Drafts and Queued Posts

A good Buffer MCP prompt says whether you want a draft, a queued post, a scheduled post or one that's published right away. Buffer suggests this too, because "post this about our sale" could fairly mean any of the four. A deleted post can't be brought back either, so it's safer to do your deleting in Buffer.

These two requests leave little room for a mix-up:

::prompt Write a week of drafts in Buffer
Use Buffer. Look at my channels and my posts from the last two weeks, then write [number] posts for next week about [topic]. Save every one as a draft. Don't schedule or publish anything. When you're done, list each draft with its channel and first line.
::end

::prompt Fill empty days in your Buffer queue
Use Buffer. Show me which days next week have no post on [channel]. Suggest one idea for each empty day and wait for me to choose. Add only the ones I pick to my queue.
::end

## Limits of Buffer's MCP Server

Buffer MCP has a few limits: it sees your whole account, your plan's own limits still apply, and there's a cap on requests.

**It sees your whole account.** If you look after several businesses in Buffer, the connection covers all of them, because access can't be limited to one organization. Naming the channel in each request helps a lot.

**The free plan's own limits still apply.** Free covers 3 channels with up to 10 scheduled posts on each. When you ask about results on Free, the dates have to start within the last 31 days.

**There's a cap on requests.** Buffer counts them over 15 minutes, a day and 30 days, and the amounts depend on your plan. If your AI app says it was told to slow down, waiting a little usually sorts it out.

## Best Buffer MCP Alternatives

Metricool, SocialPilot, Postiz and Capybaroar are four alternatives to Buffer MCP, and all of them have an official MCP server. Prices are from each company's site, read in November 2026.

| Tool | MCP comes with | What's different | Starting price |
|---|---|---|---|
| Metricool | Every plan, including Free | Deeper results, including connected ad accounts | Free, then from $20 a month billed yearly |
| SocialPilot | All four paid plans | Client groups and drafts that wait for approval | $25.50 a month billed yearly |
| Postiz | Every plan | Makes images and video, and can run on your own server | $29 a month |
| Capybaroar | Every plan | Reads and answers comments, and saves drafts by default | $29 a month |

**[Metricool](/blog/metricool-mcp-setup-features-and-alternatives)** is the closest match if you want to stay on a free plan. It allows 20 scheduled posts a month there and doesn't include LinkedIn or X on Free.

**[SocialPilot](/blog/socialpilot-mcp)** suits agencies, since it was built around client accounts.

**[Postiz](/blog/postiz-mcp)** is a good home for technical people who like open source.

**Capybaroar** is ours. We'd suggest it if you want your AI app to help with comments too, or if a few people work on the posts together, because [the price is flat](/pricing): $29 a month covers 15 channels and 5 people. There's no free plan after the 14-day trial, and if you only need to schedule posts to a few channels, Buffer costs less.

::capy inbox | Let your AI app help with comments too | Capybaroar's MCP server can list new comments, suggest an answer and send it once you've said yes. | /mcp | See what it can do

## Is Buffer MCP Worth It?

Buffer MCP is worth turning on if Buffer already holds your calendar. It costs nothing extra, it works with a long list of apps, and your posts stay where your team expects them. It's also the natural pick if you have three channels or fewer.

A move starts to make sense when you add channels often, since Buffer charges for each one, or when most of your day goes into replies. Our [Buffer review](/blog/buffer-review-features-pricing-pros-and-cons) weighs the whole product if you're on the fence.

::product arrowsterr | Once posting takes less of your week, you could put an hour of it into articles that people find through Google and AI search.

## Conclusion

Buffer MCP is a low-cost way to plan your posts from a chat, as long as you ask for drafts and read them before they go out.

To try it, choose a calm half hour, connect Buffer to the AI app you like, and ask for three drafts for next week. Edit them in Buffer as you normally would and notice how much you changed. If it was mostly small touches, you have a new planning habit. If it was nearly everything, add two of your best old posts to the request and try once more, because examples teach it your voice faster than any description.

## FAQ

### Is Buffer MCP free?
Yes, it's included on every Buffer plan. Your AI app may have its own costs, and the free Buffer plan still limits how many posts you can schedule.

### What is the Buffer MCP server URL?
It's `https://mcp.buffer.com/mcp`. You add it to your AI app as a custom connector and then sign in to Buffer.

### Which AI apps work with Buffer MCP?
Buffer's page names ChatGPT, Claude, Claude Code, Codex, Cursor, Grok, Perplexity, Manus, Notion and Raycast, among others.

### Can Claude read my Buffer comments?
We don't see a comment tool in Buffer's list as of December 2026. Buffer does have its own inbox for comments on all plans.

### What happens if I disconnect Buffer MCP?
Your posts live in Buffer, so removing the AI app takes away its access and leaves your calendar alone.
