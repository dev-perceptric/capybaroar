---
title: How to Send Post Events to Slack with Capybaroar Webhooks
desc: Get a Slack message when a post goes live, fails or needs approval. Two ways to link Capybaroar webhooks to Slack, with message wording and a script to copy.
keyword: capybaroar webhooks slack
tags: webhooks, slack, automation, capybaroar
kind: tutorial
product: arrowsterr
cover: {"type": "flow", "from": ["linkedin"], "to": ["slack.com", "n8n.io"]}
publish: 2027-01-08T08:25:00Z
---
With Capybaroar webhooks, your team can hear about a failed post in Slack, even when nobody has Capybaroar open. The same setup can tell a manager that a post is waiting for approval, or share the link when a launch post goes live.

One thing to know before you begin: there's no Slack button in Capybaroar today, and pasting a Slack address straight into our webhook settings won't work. The two services write their messages in different formats, so you'll put a small translator between them. You can build one in an automation tool without code, or run the short script further down.

::answer
A webhook is a message one app sends to a web address when something happens. In Capybaroar, open **Settings**, **API and MCP**, press **Add webhook** and give it the address of your translator. The translator turns each event into a sentence and posts it to a Slack channel.

- Webhooks come with every plan, and owners and admins can add up to 10.
- You get one event for each channel, so a post to four networks makes four messages.
- Comments and results don't send events, only posts and channel sign-ins do.
::end

## Which Capybaroar Webhook Events to Send to Slack

The best webhook events to send to Slack are the ones where somebody has to act, such as a failed post or a channel that needs reconnecting. A Slack channel that never stops pinging gets muted, and then the one message that mattered is missed.

| Event | When it's sent | Worth a Slack message? |
|---|---|---|
| A post failed | A post didn't go out on a channel, after its retries | Yes, always |
| A channel needs reconnecting | A network signed the account out | Yes, always |
| A post waits for approval | An editor sent a post for review | Yes, if approvers live in Slack |
| A post was sent back | Someone asked for changes and left a note | Handy for writers |
| A post was approved | It's now scheduled | Usually not needed |
| A post went out | It's live, with its link | Good for launches, busy for daily posting |

Say you post five times a week to four channels. "A post went out" alone would bring 20 messages a week, while the first two events might bring none at all. **A post went out** and **A post failed** are ticked when you open the form, so untick the first one if you'd like a calm channel.

## How to Create an Incoming Webhook in Slack

You create an incoming webhook in Slack by making a small app for your workspace and choosing the channel it should post to. "Incoming webhook" is Slack's name for a private address that posts into one channel. Some workspaces ask an admin to approve the app, so check early if you're not one.

It helps to use a channel made for this, such as #social-posts, so the messages don't interrupt other conversations. Keep the address private too. Anyone who has it can post in that channel.

## How to Connect Capybaroar to Slack with Zapier, Make or n8n

An automation tool is the easier way to connect Capybaroar to Slack if you don't write code. Zapier, Make and n8n can all catch a webhook and post to Slack, and our [comparison of Zapier, Make and n8n](/blog/zapier-vs-make-vs-n8n-for-social-media-automation) can help you pick.

1. In the tool, start a new workflow with a webhook trigger. It gives you a web address, so copy it.
2. In Capybaroar, open **Settings**, then **API and MCP**, and press **Add webhook**. Paste the address and tick your events.
3. Copy the signing secret somewhere safe, because it's shown only once.
4. Press **Send a test** on the webhook. Your tool should catch a message that says "A test from Capybaroar".
5. Add a filter or router, so each event type goes down its own path.
6. End each path with a step that posts to Slack, using the wording in the next section.

At the time of writing, Make has [a free plan](https://www.make.com/en/pricing) with 1,000 credits a month, and most steps use one. On Zapier, catching webhooks takes a paid plan, from [$19.99 a month](https://zapier.com/pricing) billed yearly. n8n's cloud plan starts at [€20 a month](https://n8n.io/pricing/), also billed yearly. A small setup with only the two warning events should fit well inside any of these.

## Slack Message Examples for Each Webhook Event

A good Slack alert says what happened, where, and what to do now. These examples use the fields that Capybaroar sends, and you can swap the words in brackets for the matching field in your tool.

::copy Slack messages for Capybaroar webhook events
A post failed
A post for [channel_name] didn't go out. Reason: [error]. Whoever sees this first, please leave a reaction so we know you're on it.

A channel needs reconnecting
[channel_name] on [network] is signed out. Open Channels in Capybaroar and press Reconnect.

A post waits for approval
A post is ready for a yes: "[text]"
Planned for [publish_at] (UTC). You'll find it on the calendar in violet.

A post was sent back
[rejected_by] asked for a change: "[comment]"

A post went out
Live on [channel_name]: [url]
::end

Approval events carry the brand's id and leave out its name. If you look after several brands, make a small list in your tool that turns each id into a name. You can get the ids by asking Claude to list your brands through [our MCP server](/mcp), or from the API.

::capy approvals | See what's waiting for a yes | Your Slack message says a post is ready, and the calendar shows it in violet with Approve and Reject on it. | /post-approval | See approvals

## How to Send Webhooks to Slack with a Node.js Script

If someone on your team is comfortable running a Node.js app, the short script below can send Capybaroar webhooks to Slack without an automation tool. It checks that each message really came from Capybaroar, writes the sentence and passes it on. We've only run it against a stand-in for Slack, so do send yourself a test before you rely on it.

::code Node.js script that sends webhooks to Slack (relay.mjs)
import { createServer } from "node:http";
import { createHmac, timingSafeEqual } from "node:crypto";

const { CAPY_SECRET, SLACK_URL, PORT = 3000 } = process.env;
const done = new Set(); // events already sent, so a retry never posts twice

// Slack gives &, < and > a special meaning, so they're swapped out first.
const t = (s) => String(s ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const lines = {
  "post.published": (d) => `Live on ${t(d.channel_name)}: ${d.url}`,
  "post.failed": (d) => `Didn't go out on ${t(d.channel_name)}. ${t(d.error)}`,
  "post.in_review": (d) => `Waiting for a yes: ${t(d.text).slice(0, 200)}`,
  "channel.reconnect": (d) => `${t(d.channel_name)} is signed out. Open Channels and press Reconnect.`,
  "ping": (d) => t(d.message),
};

function signed(header = "", raw) {
  const h = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const want = createHmac("sha256", CAPY_SECRET).update(`${h.t}.${raw}`).digest("hex");
  return Math.abs(Date.now() / 1000 - h.t) < 300 && want.length === h.v1?.length
    && timingSafeEqual(Buffer.from(want), Buffer.from(h.v1));
}

createServer(async (req, res) => {
  const answer = (code) => res.writeHead(code).end();
  let raw = "";
  for await (const part of req.setEncoding("utf8")) raw += part;
  if (!signed(req.headers["capybaroar-signature"], raw)) return answer(401);

  const event = JSON.parse(raw);
  const line = lines[event.type];
  if (!line || done.has(event.id)) return answer(200);

  const slack = await fetch(SLACK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text: line(event.data) }),
    signal: AbortSignal.timeout(8000),
  }).catch(() => null);

  if (!slack?.ok) return answer(502); // Capybaroar tries again later
  done.add(event.id);
  answer(200);
}).listen(PORT);
::end

Put it on any host with a public https address, and set two values there: `CAPY_SECRET` is the signing secret from Capybaroar, and `SLACK_URL` is the address from Slack. Then add your host's address as the webhook in Capybaroar and press **Send a test**.

You can change any sentence, or remove a line to ignore that event. [How webhooks work](/blog/social-media-webhooks-how-they-work-use-cases-and-setup) explains signatures in more depth, if that part is new to you.

## Why Aren't Capybaroar Webhooks Showing Up in Slack?

When nothing shows up in Slack, either the event never reached your tool, or your tool didn't pass it on. Look at **Last delivery** beside the webhook first. It tells you whether Capybaroar reached your address, so you know which half to look at.

- **It shows an error.** Your tool or script didn't answer in time or said no. Check that the workflow is switched on and the address is complete.
- **It went through, but Slack is empty.** The trouble is in the second half. Look at the filter, then at the Slack step.
- **The webhook is off.** That happens after five events in a row have failed every try. Fix the address, then switch it back on.

Missed messages aren't always lost. Capybaroar tries each one up to 8 times over about a day, so a short outage usually sorts itself out.

::product arrowsterr | Slack will tell you that a post went live, and this one tells you whether AI answers and Google mention your brand after all that posting.

## Conclusion

Capybaroar webhooks can tell your team in Slack when a post fails, goes live or needs approval, as long as a small translator sits in between. To begin, set up the one event you'd least like to miss, which for most teams is **A post failed**. Let it run for two weeks, then ask the channel what else they'd like to hear about. A quiet channel that people trust is a lovely thing to have.

## FAQ

### Can Capybaroar webhooks send new comments to Slack?
No, webhooks don't cover the Inbox. We have a separate guide to [sending new comments to Slack](/blog/send-new-comments-to-slack) with other tools.

### Do Capybaroar webhooks work with Microsoft Teams or Discord?
The Capybaroar half is identical. You'd change the last step so it posts to Teams or Discord in the format they expect.

### Can people approve a post from inside Slack?
No, the message can only tell them it's ready. They approve in Capybaroar, or from the brand's review link if you share it with them.

### How quickly do webhook messages arrive in Slack?
Capybaroar sends the event soon after it happens, and most of the wait depends on your automation tool. A failed post is reported once its retries are over, unless the network turned it down right away.
