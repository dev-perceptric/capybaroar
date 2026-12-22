---
title: Agorapulse MCP: Setup, Features and Alternatives
desc: Agorapulse now connects to Claude, ChatGPT and Copilot Studio. See what you can ask it, what was missing at launch, how to set it up, and what else to try.
keyword: agorapulse mcp
tags: agorapulse, mcp, claude, chatgpt
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude", "chatgpt"], "via": "agorapulse.com", "to": ["instagram", "linkedin", "tiktok"], "bg": "yolk"}
heroAlt: Claude and ChatGPT connected through Agorapulse to Instagram, LinkedIn and TikTok
publish: 2027-04-02T13:17:00Z
---
If your team already works in Agorapulse, you can now ask Claude or ChatGPT which posts did well, or which comments still need an answer, and get a reply based on your own account. Here we look at what the connection does, what it left out at launch, and who will get the most from it.

It's based on [Agorapulse's announcement from October 29, 2026](https://www.agorapulse.com/blog/agorapulse-news/agorapulse-mcp-announcement/) and the company's website. We make Capybaroar, a tool that competes with Agorapulse in some areas, so weigh our opinion with that in mind.

::answer
Agorapulse MCP is an official connector that lets Claude, ChatGPT and Microsoft Copilot Studio work with your Agorapulse account. It's included for all Agorapulse subscribers, and you also need a paid AI plan (Claude Pro, ChatGPT Go, or above).

- It's strongest at results and at inbox replies, which it sends only after you confirm.
- At launch it couldn't schedule, edit or delete posts. Agorapulse said those were coming soon, so check the current list before you rely on it.
::end

## What you can ask it to do

MCP, short for Model Context Protocol, is a standard that lets AI apps use other software. Here it means your AI app can look things up in Agorapulse and act on a few of them.

- **Explain your results.** Agorapulse's own example is "Show me my top 5 posts this month by engagement, then explain why they worked."
- **Prepare a client report.** You can ask for one in a chat and shape the wording there.
- **Help with replies.** The AI can draft an answer to a message or comment, and it goes out once you've said yes.
- **Hear what people say about you.** The website mentions asking about your brand on Reddit and in the news.
- **Draft posts.** Drafts go into Agorapulse for someone to review.

Say you look after a small hotel group. On Monday morning you could ask, "Which messages from the weekend sound unhappy, and what would you say to each?" You'd get a short list with suggested answers, and you'd decide what to send.

## What was missing at launch

The first version was careful about publishing. There was no "publish now", and you couldn't schedule a post, change one or delete one from the AI app. Agorapulse wrote that these would follow "in the coming days". We haven't been able to confirm from its public pages which of them have arrived, so ask support or look at the connector's list of actions once you've added it.

If planning a month of posts from a chat is your main reason for wanting this, that check comes first.

## How to set it up

There's no code and no key to copy. Agorapulse is listed in both Claude's and ChatGPT's directories.

1. In Claude, open the connectors page in your settings, search for Agorapulse and connect it. In ChatGPT, open **Plugins** in the sidebar, pick Agorapulse and select **Connect** if it asks.
2. Sign in with your own Agorapulse login and approve the access.
3. Start a new chat and switch the connector on for it.
4. Ask something that only reads, such as "Which profiles can you see?", to make sure you're in the right workspace.

On a company account for Claude or ChatGPT, an admin may have to allow the connector first. If the button is missing or says **Request**, that's the likely reason. For Copilot Studio, your IT team will usually do the setup.

## How it keeps you in control

This is the part we like most. Social inboxes are public, and a wrong reply is hard to take back, so the limits here are sensible ones.

- Each person signs in with their own login and sees only what that login allows.
- The AI has to ask you before it sends a reply.
- If a profile has an approval workflow, a manager still approves the reply.
- Agorapulse says the connector stores none of your data.

You should still read every suggested answer in full. An AI can sound warm and get your opening hours wrong in the same sentence.

::prompt A Monday inbox check
Use Agorapulse. List the comments and messages from the last three days that still need an answer. Put the ones that sound upset or ask about an order first. Suggest a short, friendly reply for each. Don't send anything until I've approved it one by one.
::end

::prompt A results summary for a client
Use Agorapulse. Compare this month with last month for [profile]. Give me the three best posts, one thing that dropped, and a possible reason for each. Mark anything you're guessing. Write it for a client who doesn't know social media terms.
::end

## What it costs in total

The connector has no price of its own, but you'll need two subscriptions side by side. Agorapulse starts at $79 a month for each user, and its page doesn't make clear whether that figure is for monthly or yearly billing. On top comes the AI plan. Because everyone signs in as themselves, three people who want to use the connector need three Agorapulse seats, so think about who would really use it. We did the sums for more team sizes in [Agorapulse pricing](/blog/what-is-agorapulse-pricing).

## Good points and weak points

**What works well**

- It covers comments and messages, which several other MCP servers leave out.
- Setup is a sign-in, so nobody has to handle a secret key.
- Replies need a person's yes, and your approval rules still count.

**What may hold you back**

- You need a paid AI plan, while some rivals also work with free ones.
- Post scheduling from the AI app wasn't there at launch.
- The price per user adds up if everyone wants to try it.

## Agorapulse MCP alternatives

Each of these has an official MCP server too.

| Tool | Consider it if | Starting price |
|---|---|---|
| Hootsuite | You want separate connections for planning, inbox and listening | $99 per user a month, billed yearly |
| Metricool | Results matter most and you'd like a free plan | Free, then from $20 a month billed yearly |
| Buffer | You want to draft and schedule from a chat for very little | Free, then $5 a month per channel billed yearly |
| Capybaroar | You want planning and comment replies from a chat at a flat price | $15 a month |

Two of these have their own guides: [Hootsuite MCP](/blog/hootsuite-mcp-setup-features-and-alternatives) and [Buffer MCP](/blog/buffer-mcp-how-it-works-and-best-alternatives).

Here's how Agorapulse and Capybaroar compare on the basics:

::facts agorapulse, capybaroar

Capybaroar's [MCP server](/mcp) can plan, schedule and move posts, read your analytics and answer comments. Its inbox is lighter, though. Direct messages work on Mastodon only for now, and there's no way to assign a conversation to a teammate. If messages are the heart of your work, Agorapulse is the stronger choice of the two.

::capy inbox | Comments in one list, answers from your AI app | See comments and mentions from Instagram, Facebook, LinkedIn Pages and more, and ask Claude to suggest the replies. | /social-media-inbox | See the inbox

::product arrowsterr | Agorapulse can tell you what people say on social media, and it's just as useful to know what ChatGPT and Google's AI answers say about you.

## Should you turn it on?

If you're an Agorapulse customer with a paid Claude or ChatGPT plan, yes. It's included, and one good Monday inbox check will show you whether it earns a place in your week. If you're choosing a tool from scratch, start from the work itself: busy inboxes point to Agorapulse, and a busy posting calendar points to something simpler. You can use its 30-day trial to find out, with no card needed.

## FAQ

### Does Agorapulse MCP work with a free Claude or ChatGPT account?
Agorapulse says you need a paid AI plan: Claude Pro or above, ChatGPT Go or above, or Microsoft Copilot Studio.

### Can it reply to comments without asking me?
No. Agorapulse says the AI needs your confirmation before a reply is sent, and a manager's approval if your workflow requires it.

### When did Agorapulse launch its MCP connector?
On October 29, 2026.

### Do my teammates share one connection?
No, each person signs in with their own account. That way everyone keeps the permissions they already have.
