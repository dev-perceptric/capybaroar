---
title: Metricool MCP: Setup, Features and Alternatives
desc: What Metricool's MCP can and can't do from Claude or ChatGPT, how to connect it, what the free plan covers, and which other schedulers offer the same thing.
keyword: metricool mcp
tags: mcp, metricool, ai
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude", "chatgpt"], "via": "metricool.com", "to": ["instagram", "linkedin", "tiktok"]}
heroAlt: Claude and ChatGPT connected through Metricool to Instagram, LinkedIn and TikTok
publish: 2027-01-22T14:11:00Z
---
With Metricool's MCP connected, you can ask Claude or ChatGPT "how did last month go?" and get an answer from your own numbers. Below you'll find what it does, how to set it up in a few minutes, and where it stops.

We make Capybaroar, which has an MCP of its own, so please weigh our opinions with that in mind. What we say about Metricool comes from its own help pages and pricing page, read in November and December 2026.

::answer
Metricool's MCP is an official connection between your Metricool account and AI apps such as Claude and ChatGPT. It can read your analytics, show scheduled posts, suggest times, and create or edit scheduled posts. It works on every Metricool plan, including Free.

- It can't answer comments or messages, manage ads or work with Autolists.
- Your normal plan limits still apply, so Free stays at 20 scheduled posts a month.
::end

## What is an MCP, in one minute?

MCP stands for Model Context Protocol. It's [an open standard](https://modelcontextprotocol.io/docs/getting-started/intro) that lets an AI app use other tools, and its makers compare it to a USB-C port: one plug that fits many devices. A company such as Metricool builds the plug once, and any AI app that supports the standard can use it.

For you, that means the assistant stops guessing. It can look at your real calendar and your real results before it answers. If you'd like the longer version, we wrote [a plain guide to MCP for social media teams](/blog/what-is-mcp-a-guide-for-social-media-teams).

## What can Metricool's MCP do?

Metricool publishes a clear list of what's in and what's out, which is kind of them. Here it is side by side, from [its help center](https://help.metricool.com/en/article/mcp-limits-and-plan-requirements-h72jg/):

| It can | It can't |
|---|---|
| Show how your brands are set up | Read or answer inbox messages |
| Read analytics, including connected ad accounts and SmartLinks | Read or answer comments |
| Show the posts you've scheduled | Handle Google Business Profile reviews |
| Check your best times to post | Create or change Autolists |
| Create and edit scheduled posts | Pull files from Canva or Google Drive |
| Create posts for review, or send them for review | Manage ad campaigns or SmartLinks |

The reading side is where it shines. Metricool puts a lot of care into analytics, and being able to ask about ad results and organic results in the same chat is a real strength.

## How to connect Metricool to Claude

Metricool is in Claude's directory of connectors, so you don't need a code or a key. These steps are right at the time of writing, and if a name has moved, search for "connectors" in Claude's settings.

1. In Claude, open the connectors page in your settings.
2. Look for Metricool in the directory and choose to connect it.
3. Sign in to Metricool and allow the access it asks for.
4. Start a new chat, click the **+** button, open **Connectors** and make sure Metricool is switched on.

If you work in Claude Code, which runs in a terminal, one line adds it. Then type `/mcp`, pick Metricool and sign in. [Metricool's help page](https://help.metricool.com/en/article/how-to-connect-metricools-mcp-with-claude-0l84v/) has the details.

::code Add Metricool to Claude Code
claude mcp add --transport http metricool https://ai.metricool.com/mcp
::end

## How to connect Metricool to ChatGPT

Metricool also has an official ChatGPT connector. ChatGPT has renamed this area a few times, from connectors to apps to plugins, so older guides may not match your screen. [OpenAI's current steps](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt-and-codex) look like this:

1. Open **Plugins** in the ChatGPT sidebar. Metricool's own guide still calls it **Apps**.
2. Search for Metricool and open it.
3. Install or connect it, then sign in with your Metricool account and grant access.
4. In a new chat, type **@** and pick Metricool, or use the **+** button.

Which plugins you can install depends on your ChatGPT plan, your workspace and your region. If you can't see Metricool there, a work account's admin may need to allow it first.

## Three prompts to try first

It's a good idea to begin with questions that only read data. That way you learn how the connection behaves before it touches your calendar.

::prompt Monthly recap
Use Metricool. For [brand], compare last month with the month before on Instagram and Facebook. Show reach, engagement and my five best posts in a table. Then tell me in three sentences what changed, and say which conclusions are guesses.
::end

::prompt Find the gaps in next week
Use Metricool. Show what's scheduled for [brand] next week by day and network. Then check my best times and tell me which good hours are still empty. Don't create anything yet.
::end

::prompt Create one post for review
Use Metricool. Write an Instagram caption for [brand] about [topic], under 600 characters, in a friendly tone. Show it to me first. After I say yes, create it for review on [day] at [time].
::end

On the Free plan, change the first prompt to "the last 30 days", since that's as far back as Free goes.

Always name the brand, the network and the day. When an account holds several brands, a vague request is the easiest way to end up with a post in the wrong place.

## What does it cost?

The MCP itself has no separate price. You pay for your Metricool plan, plus whatever your AI app costs.

::pricing metricool

Two details are worth knowing before you choose. The Free plan covers one brand and leaves out LinkedIn and X, and it keeps 30 days of metrics, so "compare this quarter with last" won't work there. And the MCP is different from the Metricool API, the version made for developers, which needs the Advanced or Custom plan. For most people the MCP is all they'll ever need.

If price is your main question, our page on [Metricool pricing](/blog/what-is-metricool-pricing) goes through the plans brand by brand.

## Alternatives to Metricool's MCP

Many schedulers now have something similar, and they differ mostly in what the assistant is allowed to touch.

| Tool | Who gets it | What stands out |
|---|---|---|
| [Buffer](https://buffer.com/mcp) | Every plan, Free included | Saves ideas and post templates as well as posts |
| [Hootsuite](https://www.hootsuite.com/integrations/mcp) | Accounts with the matching product | Separate servers for publishing, inbox and listening |
| [SocialPilot](https://www.socialpilot.co/product-update/mcp-server) | All four plans | Sees client groups, and failed posts too |
| [Postiz](https://docs.postiz.com/mcp/introduction) | Every plan | 22 tools, with an open source version |
| [Agorapulse](https://www.agorapulse.com/blog/agorapulse-news/agorapulse-mcp-announcement/) | All subscribers | Asks before it sends an inbox reply |
| [Capybaroar](/mcp) | Every plan | Posts, results and comment replies in one connection |

The one thing we'd point to in ours is the inbox. Capybaroar's MCP can list comments, suggest a reply and send it after you agree, on the networks our inbox covers. Metricool's can't do that yet, although Metricool does have an inbox inside its own app.

::facts metricool, capybaroar

::capy inbox | Answer comments from the same chat | Ask Claude or ChatGPT which comments are waiting, let it suggest replies, and send the ones you like. Your posts and results are in the same connection. | /mcp | See the Capybaroar MCP

## Which one should you pick?

Stay with Metricool if you already use it, if ads reporting matters to you, or if you want to try this for free with one brand. It's also the natural choice if you mostly want to talk to your analytics.

Buffer is a friendly place to begin when you have one to three channels. Capybaroar makes more sense if you want to plan, post and answer comments from the chat, or if you'd like flat plans that start at $15 a month for five channels. We don't have a free plan, but the 14-day trial needs no card.

::product arrowsterr | Once your assistant can read your social results, the next thing to ask is whether ChatGPT and Claude mention your brand when people ask for advice.

## Ask it one question tonight

Connect the account you already have and ask for last month's recap. You'll know within one answer whether talking to your numbers suits you, and your calendar will still be exactly as you left it.

## FAQ

### Is the Metricool MCP free?
Yes, it's included on every Metricool plan, and Free counts. The free plan's limits still apply, so you get up to 20 scheduled posts a month and 30 days of metrics.

### Can Claude publish a post right away through Metricool?
Metricool's list covers creating and editing scheduled posts, and creating posts for review. For anything urgent, it's safest to publish inside Metricool so you can see it go out.

### Does the Metricool MCP work with other AI apps?
Metricool gives a server address, `https://ai.metricool.com/mcp`, so an AI app that accepts remote MCP servers may be able to use it. Claude and ChatGPT are the two with official connectors.

### Can I use Metricool and Capybaroar in the same chat?
Yes, as long as both are connected. Name the tool in each request, for example "use Metricool for the numbers", so the assistant doesn't mix them up.
