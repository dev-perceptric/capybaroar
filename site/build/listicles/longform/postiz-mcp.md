---
title: Postiz MCP: How It Works and Best Alternatives
desc: Postiz has an official MCP server with 22 tools. See which of its three addresses to use, how to set it up, what it can't do, and when another tool fits better.
keyword: postiz mcp
tags: postiz, mcp, claude, open source
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude", "chatgpt"], "via": "postiz.com", "to": ["instagram", "linkedin", "tiktok"], "bg": "yolk"}
heroAlt: Claude and ChatGPT connected through Postiz to Instagram, LinkedIn and TikTok
publish: 2027-02-26T06:57:00Z
---
Before you connect Postiz to your AI app, it helps to know which of its three addresses to paste, because the docs list them side by side and they look nearly the same. We'll sort that out first, then go through what its 22 tools can do and which jobs you'll still do by hand.

Postiz is a scheduler with a hosted version and an open-source one, so you can also run it on your own server. We make Capybaroar, which does a similar job, and we'll say clearly where Postiz is the better pick.

::answer
Postiz MCP is the official server that lets Claude, ChatGPT, Cursor and other AI apps use your Postiz account. It can list your channels, schedule posts, make images and videos, and read your results.

- The simplest way in is `https://mcp.postiz.com/mcp-oauth-dynamic`, where you sign in and there's no key to look after.
- It's included in every Postiz plan, which start at $29 a month after a 7-day trial.
- It can't read or answer comments.
::end

## Pick the right address

MCP (Model Context Protocol) is the standard AI apps use to talk to other software, and each server has a web address. [Postiz's documentation](https://docs.postiz.com/mcp/introduction) gives you three, and they differ only in how you prove it's you.

| Address | How you sign in | Best for |
|---|---|---|
| `https://mcp.postiz.com/mcp-oauth-dynamic` | Sign in with Postiz in your browser | Most people, and Claude on the web |
| `https://mcp.postiz.com/mcp` | An API key sent in a header | Claude Code, scripts and other tools with a place for a key |
| `https://mcp.postiz.com/mcp/your-api-key` | The key is part of the link | Apps that accept only a link |

If you use the third one, treat the whole link like a password. Anyone who gets a copy can use your account.

You'll find your key in Postiz under **Settings**, then **Developers**, then **Public API**. Making a new key breaks every app that uses the old one. That's helpful if a key leaks, and annoying if you do it by accident on a Friday.

## Connect it to Claude

1. Open the connectors page in Claude's settings and click **Add**, then **Add custom connector**.
2. Paste `https://mcp.postiz.com/mcp-oauth-dynamic` and click **Continue**.
3. Sign in to Postiz and approve the access.
4. In a new chat, click **+**, choose **Connectors** and switch Postiz on.
5. Ask "Which channels do I have in Postiz?" to see that it works.

Postiz also has a ready-made connector in Claude's directory. According to Postiz, that version covers posting, scheduling and results, and leaves out image, video and clipping tools. So start with the directory if you only need to schedule, and use the address above if you want media too.

For Claude Code, the version with a key looks like this:

::code Add Postiz to Claude Code
claude mcp add --transport http postiz https://mcp.postiz.com/mcp --header "Authorization: Bearer your-api-key"
::end

If you host Postiz yourself, use your own server's address in place of theirs. Your proxy (the program that passes web traffic to Postiz) has to let the MCP paths through and allow streaming. That's the first place to look when a self-hosted connection hangs.

## What the 22 tools let you do

The names look technical in the docs. Grouped by job, they're easier to take in.

| Job | What it covers |
|---|---|
| Channels | List your channels and groups, connect a new one, read each network's rules |
| Posts | Schedule, list and delete posts, change settings and attachments |
| Results | Numbers for a channel or for one post |
| Files | See your library and add a file from a link |
| Images and video | Make images, make videos, cut a long video into clips |

The last row is what sets it apart from most schedulers' servers. You can write the post, ask for a picture and place it on a date without leaving the chat.

::prompt A first week in Postiz
Use Postiz. List my channels and read the rules for each one. Then draft [number] posts for next week about [topic], each written for its own network. Show me the full text and the times first. Schedule them only after I say yes.
::end

::prompt Clips from a long video
Use Postiz. Here's a link to my video: [link]. Suggest three moments that would work as short clips and tell me why each one stands on its own. Make only the clips I choose, then draft a caption for each.
::end

## What it can't do

A few of these surprise people, so it's nice to know them early.

- **Comments stay outside.** The server can't read or answer them, so you'll still open each network for that.
- **Deleting has limits.** If a post is already live, deleting it in Postiz doesn't remove it from the network.
- **Changes have to come first.** You can only edit a post's settings and pictures before it's published.
- **Sign-ins don't run out.** Access stays open until you remove it under **Settings**, **Apps**, **Approved Apps**, so it's a good idea to look through that list now and then.

## What Postiz costs

::pricing postiz

The MCP server comes with all of them. Standard doesn't include team support, so two people sharing one calendar would look at Team.

## Best Postiz MCP alternatives

| If you want | Look at | Starting price |
|---|---|---|
| A free plan to practice on | Buffer or Metricool | Free |
| Client groups and approval drafts | SocialPilot | $25.50 a month, billed yearly |
| A big team inbox as well | Agorapulse | $79 per user a month |
| Comment replies and planning in one chat | Capybaroar | $15 a month |

Prices are from each company's site in November 2026. For a closer look at two of these, see [Buffer MCP](/blog/buffer-mcp-how-it-works-and-best-alternatives) and [SocialPilot MCP](/blog/socialpilot-mcp).

Here's how we'd compare Postiz with our own tool. At the higher tiers, Postiz Pro and Capybaroar Pro both cost $49 a month for 30 channels, so the choice comes down to what you need. Postiz posts to more networks and lets you host it yourself, and both can make pictures and video. Capybaroar's server adds comments: it lists new ones, suggests an answer and sends it when you agree. It also saves drafts unless you ask it to schedule, and it can remove a live post on the networks that allow it.

::capy inbox | The comments your AI app couldn't see before | Read new comments in one list, or ask Claude to go through them with you and suggest the answers. | /social-media-inbox | See the inbox

## Who Postiz suits best

Choose Postiz if you like open source, if you want your data on your own server, or if you plan to make a lot of images and clips from a chat. Developers will feel at home, since the API and a command-line tool come with every plan too.

You may be happier elsewhere if you'd rather not think about keys and headers at all, or if most of your social media time goes into conversations.

::product arrowsterr | The same assistant that writes your posts can also learn from what people ask Google and ChatGPT about your field, which gives it better topics to begin with.

## Use the seven days well

The Postiz trial lasts a week, so plan it before you press start. On day one, connect two channels and ask for a list. In the middle of the week, schedule three posts and make one image. On the last day, ask for your results and see how much of the work you'd gladly hand over again. If you're still comparing by then, [our MCP page](/mcp) shows the other approach, and its trial gives you 14 days without a card.

## FAQ

### Is Postiz MCP free?
It's included in every Postiz plan, and Postiz has a 7-day trial. There's no free plan for the hosted version, though the open-source version can be run on your own server.

### Does Postiz MCP work with ChatGPT?
Postiz says any AI app that supports MCP can use it, ChatGPT included. OpenAI's help page lists custom MCP servers for Business, Enterprise and Edu workspaces, so check what your ChatGPT plan allows.

### How do I disconnect it?
Remove the connector in your AI app, then take away its access in Postiz under **Settings**, **Apps**, **Approved Apps**. If you used a key, make a new one, and the old link stops working.

### Can it post without my approval?
It can schedule and publish, so your request sets the rules. Asking to see the text and times first is the easiest safeguard.
