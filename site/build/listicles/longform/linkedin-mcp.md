---
title: LinkedIn MCP: A Complete Guide to Setup and Safe Options
desc: What a LinkedIn MCP server is, whether LinkedIn has one, which tools connect it to Claude or ChatGPT, how to set it up, and how to stay within the rules.
keyword: linkedin mcp
tags: linkedin, mcp, claude, chatgpt
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude", "chatgpt"], "to": ["linkedin"], "bg": "yolk"}
heroAlt: Claude and ChatGPT connected through Capybaroar to LinkedIn
publish: 2027-02-20T11:45:00Z
---
You can let Claude or ChatGPT plan, write and schedule your LinkedIn posts, and you can do it in a way that fits LinkedIn's rules. The piece that joins them is called an MCP server, and the main decision you'll make is whose server to use.

That choice matters, because LinkedIn is strict about unofficial tools, and losing access to your account hurts when your whole professional network is in it. So we'll cover what's allowed before we get to the setup, which only takes a few minutes.

::answer
A LinkedIn MCP server is a connection that lets an AI app such as Claude or ChatGPT work with your LinkedIn account. We didn't find an official one from LinkedIn as of December 2026, so the usual route is a scheduler that uses LinkedIn's approved API and has its own MCP server, such as Buffer, Hootsuite, SocialPilot or Capybaroar.

- These tools can write, schedule and publish posts to profiles and Pages.
- Be careful with servers that read or click around the LinkedIn website for you, because LinkedIn's rules don't allow that.
::end

## What MCP means here

MCP stands for Model Context Protocol. It's [an open standard for connecting AI apps to other systems](https://modelcontextprotocol.io/docs/getting-started/intro), and its makers compare it to a USB-C port: one shape of plug that fits many devices.

Three things are involved when you use it with LinkedIn:

- **The AI app**, such as Claude, where you type.
- **The MCP server**, which offers a list of actions, for example "create a post" or "get my results".
- **LinkedIn**, which receives the post through its API. An API is the official door that software uses to talk to a service.

When you write "schedule this for Tuesday", the AI picks an action from the server's list, and the server passes it on. There's a slower explanation in [What is MCP?](/blog/what-is-mcp-a-guide-for-social-media-teams) if you'd like one.

## What LinkedIn allows

LinkedIn's help pages are clear about this. It doesn't allow [unauthorized software or browser extensions that scrape, change or automate its site](https://www.linkedin.com/help/linkedin/answer/a1340567), and using one can lead to limits on your account. The same page says official APIs and "authorized agentic tools" are fine when they follow LinkedIn's terms.

In practice, that splits LinkedIn MCP servers into two groups:

| | Built on LinkedIn's official API | Unofficial |
|---|---|---|
| How it signs in | You approve it on LinkedIn's own page | It may ask for your password or browser session |
| What it's for | Posting, scheduling, your own results | Often reading other people's profiles, jobs or messages |
| Risk to your account | Low, when the tool follows the terms | LinkedIn can limit or restrict you |

You'll find plenty of the second kind on GitHub, and they're often made by kind, clever people for their own projects. They still put your account at risk, so we'd leave them alone for anything you depend on. LinkedIn's [User Agreement](https://www.linkedin.com/legal/user-agreement) also rules out automated ways to add contacts or send messages, whichever tool offers them.

## What a tool can post for you

LinkedIn publishes [a list of what its Posts API supports](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api), and every honest tool works within it.

| You'd like to... | Possible through the API? |
|---|---|
| Post text, a picture, several pictures or a video | Yes |
| Post a PDF that people swipe through | Yes, as a document post |
| Run a poll | Yes, if your tool offers it |
| Post as a company Page | Yes, if you're an admin of the Page |
| Read all your old personal posts | Restricted by LinkedIn |
| Read results | Yes for Pages. Personal profiles give less |

LinkedIn's API publishes a post right away and has no "later" setting that we could find in its documentation. When you schedule through a tool, the tool holds your post and sends it at the time you chose.

## Tools with an MCP server for LinkedIn

All of these have an official server run by the company itself. Capybaroar is ours.

| Tool | What to know |
|---|---|
| [Buffer](https://buffer.com/mcp) | On every plan, including the free one with 3 channels. Good for one person with a profile and a Page |
| [Hootsuite](https://www.hootsuite.com/integrations/mcp) | Separate servers for publishing, inbox, listening and employee posts. Suits bigger teams already on Hootsuite |
| [SocialPilot](https://www.socialpilot.co/product-update/mcp-server) | On all four plans, and drafts can go to approval |
| [Zapier](https://zapier.com/apps/linkedin/integrations) | Can create a post on your profile or company Page, and connects to a lot of other apps |
| Capybaroar | On every plan, from $15 a month, with an AI agent in the app as well |

If you only want to post to one LinkedIn profile now and then, Buffer's free plan is a very good place to begin. Ours makes more sense when LinkedIn is one of several channels and you'd like flat pricing.

## Set up a LinkedIn MCP server in Claude

We'll use Capybaroar for the example. The steps in Claude come from [its help page](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) at the time of writing.

1. In Capybaroar, open **Channels**, click **Add channel** and connect your LinkedIn profile, your Page or both. They count as two channels.
2. In Claude, open the settings and go to **Connectors**.
3. Click **+ Add**, then **Add custom connector**, and paste `https://app.capybaroar.com/api/mcp`.
4. Sign in to Capybaroar, pick your workspace and click **Allow**.
5. In a new chat, click **+**, choose **Connectors** and switch it on.

If you use Claude Code, which runs in a terminal, one line does it:

::code Add it to Claude Code
claude mcp add --transport http capybaroar https://app.capybaroar.com/api/mcp
::end

ChatGPT works in a similar way, though which plans can add a custom server has been changing. [OpenAI's help article](https://help.openai.com/en/articles/12584461) names Business, Enterprise and Edu workspaces at the time of writing. Our [ChatGPT page](/chatgpt) has the current steps for Capybaroar.

::capy agent | Your LinkedIn posts, planned from a chat | Ask Claude for next week's posts and find them on your Capybaroar calendar as drafts, for your profile and your Page. | /mcp | See how MCP works

## Three things to ask first

Begin with something that only reads. That way you can see the connection works before anything gets written.

::prompt Look around
Use Capybaroar. Which LinkedIn channels can you see, and is each one a profile or a Page?
Show me the last 5 posts you can find for each. Don't create anything.
::end

::prompt Same news, profile and Page
Use Capybaroar. Here's our news: [what happened, with facts and dates].
Write one post for my LinkedIn profile, as me, about what this was like from the inside. Write another for our company Page, about what it means for customers.
Keep both under 1,300 characters and give them different first lines. Save them as drafts two days apart, on weekday afternoons.
::end

::prompt How is the Page doing?
Use Capybaroar to get the last 30 days of results for our LinkedIn Page and compare them with the 30 days before.
Tell me which post got the most clicks and which got the most comments, and whether they have anything in common.
If there are too few posts to be sure, say so.
::end

Results are one place where profiles and Pages differ. Through Capybaroar, a Page shows impressions, reach, clicks and shares, and a personal profile shows likes and comments. Comments in our inbox work for Pages only, so you'd answer the ones on your own profile in LinkedIn.

If writing is what you want Claude's help with most, we've put together [12 Claude prompts for LinkedIn posts](/blog/claude-prompts-linkedin-posts).

## How to choose a server you can trust

::checklist Before you connect a LinkedIn MCP server
- The company behind it is named, and it runs the server itself
- You approve access on LinkedIn's own sign-in page
- It saves drafts, or asks before it publishes
- It doesn't promise automatic connection requests, messages or profile scraping
- You can remove its access in one place
- It keeps your team's approval rules, if you have them
::end

If a server fails the fourth line, that's reason enough to walk away, however handy it looks.

::product arrowsterr | Once Claude and ChatGPT are helping you write for LinkedIn, you may be curious what those same assistants say when a buyer asks about your company.

## Try it with two drafts

Connect one LinkedIn channel, run the "look around" prompt, and then ask for two drafts for next week. Read them slowly, change what doesn't sound like you, and schedule them yourself this first time. When that feels comfortable, you can let the AI place them for you. It's your name on the posts, so take all the time you like.

## FAQ

### Is there an official LinkedIn MCP server?
We didn't find one as of December 2026. LinkedIn has official APIs, and companies build MCP servers on top of those.

### Can an MCP server send LinkedIn messages or connection requests for me?
LinkedIn's rules don't allow automated ways to do either, so it's best to do those by hand. An AI can help you write the note, and you press send.

### Can I build my own LinkedIn MCP server?
Yes, if you're comfortable with code. You'd need a LinkedIn developer app with permission to post, and we go through the building part in [creating an MCP server for social posting](/blog/how-to-create-an-mcp-server-for-social-posting-step-by-step-guide).

### Will posts sent through MCP get less reach?
LinkedIn's help says it may limit posts that show signs of [inauthentic activity or automation tools](https://www.linkedin.com/help/linkedin/answer/a528176), and names official APIs as permitted. Using an approved tool and writing posts people want to answer is the sensible way to stay clear of that.
