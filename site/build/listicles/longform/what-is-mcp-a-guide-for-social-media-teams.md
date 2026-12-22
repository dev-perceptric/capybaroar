---
title: What Is MCP? A Guide for Social Media Teams
desc: MCP lets Claude, ChatGPT and other AI assistants use your social media tools. Learn what it is, what your team can do with it, and how to connect one safely.
keyword: what is mcp
tags: mcp, ai, claude
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"], "bg": "yolk"}
heroAlt: Claude connected through Capybaroar to Instagram, LinkedIn and TikTok
publish: 2027-01-10T14:55:00Z
---
If you've ever copied captions out of a chat with Claude or ChatGPT and pasted them one by one into your scheduler, MCP is about to save you some time. It lets the assistant put those posts on your calendar itself.

The name sounds more technical than the thing. This guide explains it in plain words, shows what a social media team can do with it on a normal week, and walks you through connecting your first tool with drafts only, so nothing can go out by accident.

::answer
MCP (Model Context Protocol) is an open standard that lets AI assistants such as Claude and ChatGPT connect to other tools. For a social media team, that means you can ask in a chat for things like "plan next week and save it as drafts", and the assistant does it in your scheduler.

- You connect a tool once, usually by pasting a link or signing in.
- The assistant can only do what that tool allows and what your own login allows.
- Drafts are a safe place to begin.
::end

## MCP in plain words

An assistant on its own only knows what you type. It can write a lovely caption, but it can't see which channels you have, what went out on Monday or when your next free slot is.

MCP gives it a standard way to look things up and take action. [The project's own docs](https://modelcontextprotocol.io/docs/getting-started/intro) compare it to a USB-C port: one kind of plug, and many devices that fit. Before that, every pairing of an assistant and a tool needed its own connection. Now a scheduler can offer one MCP server, and Claude, ChatGPT, Cursor and others can all use it.

You'll meet a few words along the way:

| Word | What it means | In your week |
|---|---|---|
| Host or client | The AI app you chat in | Claude or ChatGPT |
| Server | The connection your tool offers | Your scheduler's MCP link |
| Tool | One action the assistant can use | "List my channels", "save a draft" |
| Connector or plugin | What Claude and ChatGPT call a connected service | The entry you switch on in settings |

If you'd like to know more about the app side, we wrote a separate page on [what an MCP client is](/blog/mcp-client).

## What a social media team can do with it

Here's a Monday morning for someone who runs social for a small garden center. Each line is something they type into a chat, and what the assistant does with it.

- "What's on our calendar this week?" It reads the scheduled posts and lists them.
- "Thursday is empty. Write something about planting bulbs late, for Instagram and Facebook." It checks the character limits, writes two versions and saves both as drafts.
- "Which posts did best last month?" It reads your results and points to the ones people saved.
- "Any comments I should answer?" If your tool's MCP server covers its inbox, it lists them and suggests replies.

You could do each of these by clicking around. The gain is that it's all one conversation, and the assistant already has the background when you ask the next thing.

It has limits, too. It won't know that your owner hates the word "vibrant" unless you tell it, and it can be confidently wrong about a price. So the reading-over part stays with you.

## Which social media tools have an MCP server?

More of them each month, it seems. These are official ones that we could confirm in December 2026:

| Tool | What it covers | Good to know |
|---|---|---|
| [Buffer](https://buffer.com/mcp) | Posts, ideas, channels, results | On every plan, including the free one |
| [Hootsuite](https://www.hootsuite.com/integrations/mcp) | Publishing, inbox, listening and employee sharing, each with its own server | You need access to the product behind each server |
| [Metricool](https://help.metricool.com/en/article/mcp-limits-and-plan-requirements-h72jg/) | Results and scheduled posts | Works on the free plan. It doesn't cover inbox messages |
| [SocialPilot](https://www.socialpilot.co/product-update/mcp-server) | Scheduling, drafts and delivery status | Listed on all four plans |
| [Notion](https://developers.notion.com/guides/mcp/get-started-with-mcp) | Pages and databases, such as a content calendar | Handy for planning, and it doesn't post to networks |
| [Capybaroar](/mcp) | Posts, queue, media, results and inbox | Our own tool. On every plan |

People often ask about the networks themselves. Meta has [official MCP servers](https://developers.facebook.com/documentation/mcp) for ads, for developer tools and for WhatsApp, but none of them publishes ordinary Instagram or Facebook posts. We didn't find an official LinkedIn server for posting either. In practice you connect your scheduler, and the scheduler talks to the networks.

## Connect your first tool

We'll use Claude and Capybaroar as the example. The same idea works with other tools. Button names were right at the time of writing, so if one has moved, look for anything called connectors in the settings.

1. In Claude, open **Settings**, then **Connectors**. Click **+ Add**, then **Add custom connector**.
2. Paste `https://app.capybaroar.com/api/mcp`, click **Continue**, and name it Capybaroar.
3. Click **Add**, then connect. Sign in to Capybaroar when it asks, pick your workspace and press **Allow**. There's no key to copy.
4. Start a new chat, click **+**, choose **Connectors** and switch Capybaroar on. It's easy to miss this one, because the connector looks ready before you've turned it on for the chat.
5. Ask something that only reads, such as "Use Capybaroar. List my channels." When you see your own channel names, you know it works.

Claude's [free plan includes one custom connector](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp), so you can try this without paying Anthropic. On ChatGPT, [OpenAI's help page](https://help.openai.com/en/articles/12584461) currently describes adding your own MCP server for Business and Enterprise or Edu plans on the web, while ready-made plugins are open to more people. Our [ChatGPT page](/chatgpt) has the setup for that side.

::prompt A gentle first request
Use Capybaroar. Look at my channels and the last 10 posts I published.

Then write three posts for next week about [your topic]. Match the way I usually write, keep each one inside its network's limit, and don't use any fact I haven't given you.

Here's what you can use: [prices, dates, names].

Save them as drafts at my next free queue times. Don't schedule or publish anything. When you're done, list the drafts and tell me anything you weren't sure about.
::end

::capy agent | Rather stay in one app? | Capybaroar has its own agent built in, so you can ask for a week of posts without connecting anything first. | /ai-social-media-agent | Meet the agent

## Is it safe to give an assistant access?

It's a fair worry, and the answer depends on what you connect and how. A few habits cover most of it.

**Know whose access you're sharing.** The assistant works through your login, so it can usually do whatever you can. In Capybaroar it goes through the same checks as you do, including your role, your brands and approvals. If a brand needs approval and an editor connects the assistant, its posts wait for a yes like any other.

**Treat a link with a key in it like a password.** Some tools let you paste a link that already holds your key. It's convenient, and anyone who gets hold of that link can act as you. If one ends up in a screenshot, delete the key and make a new one.

**Ask before the big steps.** ChatGPT [asks you to confirm](https://developers.openai.com/api/docs/guides/developer-mode) actions that change something by default. Leave that on. It's one extra click, and it'll save you the day it misreads "draft these".

It's also wise to connect only tools from companies you trust. Unofficial servers for Instagram and LinkedIn exist, and they don't come from the networks.

::product arrowsterr | Connecting your tools is one side of AI in marketing. The other is whether assistants mention your brand when someone asks them what to buy.

## Try it with one empty day

Find a day next week with nothing planned, connect your scheduler, and ask for one draft. Read it, change what sounds off, and notice how much of it you kept. If the answer is "most of it", hand over a second day. There's no rush, and the calendar will still be yours either way.

## FAQ

### Is MCP free?
The standard itself is open source and free to use. You may still need a paid plan for the assistant or for the tool you connect, so check both.

### Do I need to be technical to use it?
For most tools, no. If you can sign in to a website and paste a link, you can connect one. Building your own server does take some code.

### Is MCP the same as an API?
They're related. An API is what a developer writes code against, and MCP is a standard way for AI apps to find and use a tool's actions. We compare them in [API vs MCP for social media](/blog/api-vs-mcp-for-social-media-what-is-the-difference).

### Can I disconnect it later?
Yes. Remove the connector in your assistant's settings. In Capybaroar you can also cut it off from the other side, under **Connected apps**.

### Does using MCP cost Capybaroar credits?
Planning and writing in Claude or ChatGPT uses your plan there. Capybaroar credits are only used for its own AI, such as making a picture or suggesting a reply.
