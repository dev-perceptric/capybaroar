---
title: Social Media Webhooks: How They Work, Use Cases and Setup
desc: Get told the moment a post goes out, fails or needs approval. How social media webhooks work, what to use them for, and how to set one up and keep it safe.
keyword: social media webhooks
tags: webhooks, automation, api
kind: guide
product: magpiereply
cover: {"type": "flow", "from": ["instagram"], "to": ["slack.com", "zapier.com", "n8n.io"]}
publish: 2027-03-23T20:56:00Z
---
Picture hearing about a failed post while there's still time to fix it, long before a customer asks what happened. That's the kind of thing a social media webhook does for you, and you can set one up in an afternoon even if you don't write much code.

Below you'll find how social media webhooks work, which ones are worth having, and a setup you can follow step by step. There's also a short part on safety, because a webhook address is open to the internet and needs a little care.

::answer
A social media webhook is a message that one service sends to a web address you choose when something happens, such as a post going live or failing. You don't have to keep checking, because the news comes to you.

- You need three things: a tool that sends webhooks, a web address that can receive them, and something useful to do with each message.
- Always check the signature on the message, so you know it's real.
- Automation tools such as Zapier, Make or n8n can be the address, so you don't need your own server.
::end

## How Do Social Media Webhooks Work?

A social media webhook works by sending an ordinary web request to your address when something happens, such as a post going live. The contents of the message are called the payload, and it's usually a small piece of JSON, which is a simple text format made of names and values.

Here's what Capybaroar (that's our own scheduler) sends when a post goes out on LinkedIn:

::code Webhook payload example (post.published)
{
  "id": "evt_8f3a1c9b2d4e6f7a8b9c0d1e",
  "type": "post.published",
  "created_at": "2027-03-19T14:00:03.120Z",
  "workspace_id": "your-workspace-id",
  "data": {
    "post_id": "your-post-id",
    "brand_id": "your-brand-id",
    "channel_id": "your-channel-id",
    "channel_name": "Fernway Bakery",
    "network": "linkedin-page",
    "url": "https://www.linkedin.com/feed/update/..."
  }
}
::end

The two parts you'll use most are `type`, which says what happened, and `data`, which has the details. A post that goes to three channels sends three of these, one for each, because it can succeed on one network and fail on another.

## Types of Social Media Webhooks

There are two types of social media webhooks: the ones a network sends, and the ones your scheduling tool sends. It helps to know which you need, since the setup is quite different.

**Webhooks from a network.** Meta, for example, can [send your app a notification](https://developers.facebook.com/docs/graph-api/webhooks/getting-started) when something changes on Facebook or Instagram. You'll need a developer app and the right permissions, so this route suits teams with a developer.

**Webhooks from your scheduling tool.** These tell you about your own work: a post went out, a post failed, a client approved something. You switch them on in the settings, and that's usually enough for a marketing team.

If you'd like messages about new comments, look at the first type, or at a tool that offers comment events. [Zernio](https://zernio.com) lists webhooks for post status, messages and comments, for instance. Capybaroar's webhooks cover posts, approvals and channel sign-ins, and comments live in its [Inbox](/social-media-inbox).

## Social Media Webhook Use Cases

A social media webhook is useful for telling the right person when a post goes out, fails or needs approval. You don't need all six of these, so you could begin with the one that would have saved you trouble last month.

| When this happens | You could |
|---|---|
| A post goes out | Send the link to the team chat, so people can like it and share it early |
| A post fails | Message the person on duty, with the reason |
| A post is waiting for approval | Remind the approver where they already read messages |
| A post is approved | Tick off the task on your project board |
| A post is sent back | Add the client's comment to the writer's to-do list |
| A channel is signed out | Tell whoever owns that login, before the next post is due |

If you start with only one, we'd choose the failed post. The others save you time, but this one saves a launch day. In Capybaroar the message comes once its own retries have run out, or at once when the problem is a lost sign-in or a post the network refused, so when you hear from it, a person is needed.

::capy calendar | See what went out and what didn't | Every post shows its state on the calendar, and webhooks carry the same news to the tools your team already keeps open. | /social-media-automation | See automation in Capybaroar

## How to Set Up a Social Media Webhook

To set up a social media webhook, you paste a web address that can receive messages into your scheduling tool and tick the events you want. These steps are for Capybaroar, where webhooks are on every plan. Other tools ask for the same things under slightly different names.

1. Get a web address that can receive messages. In an automation tool, start a new workflow with its webhook trigger, and copy the address it gives you.
2. In Capybaroar, open **Settings**, then **API and MCP**, and press **Add webhook**. You need to be an owner or admin.
3. Paste the address. It has to start with `https://` and be reachable from the public internet, so an address on your own laptop won't work.
4. Tick the events you want. "A post went out" and "A post failed" are ticked for you.
5. Copy the signing secret and keep it somewhere safe. It's shown once, and you'll need it to check that messages are real.
6. Press **Send a test**. A small `ping` message should show up in your workflow.
7. Add the next step in your workflow, such as "send a chat message with the link from `data`".

One thing trips people up with Slack. Capybaroar sends its own message format, so pasting a Slack address straight into the webhook box won't give you a nice message. Put an automation tool in the middle to turn the event into a sentence, and it works well. We go through that in [sending post events to Slack](/blog/how-to-send-post-events-to-slack-with-capybaroar-webhooks).

On cost, webhooks are included in every Capybaroar plan. On Zapier they [start on the Professional plan](https://zapier.com/pricing), so check that before you build there.

## How to Verify a Webhook Signature

You verify a webhook signature by doing the same math as the sender and comparing the two results. This matters because anyone who learns your address could send you a fake "post failed" message. To prevent that, the sender mixes each message with a secret that only the two of you know and sends the result along in a header, which is a small label on the request.

Here's how the check looks in Node.js for a Capybaroar webhook:

::code Verify a webhook signature in Node.js
import { createHmac, timingSafeEqual } from "node:crypto";

export function verify(secret, header, rawBody) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=")));
  const want = createHmac("sha256", secret)
    .update(`${parts.t}.${rawBody}`)
    .digest("hex");
  const fresh = Math.abs(Date.now() / 1000 - Number(parts.t)) < 300;
  return fresh && want.length === parts.v1?.length
    && timingSafeEqual(Buffer.from(want), Buffer.from(parts.v1));
}
::end

Check the raw message exactly as it arrived, before your code turns it into anything else. Even one changed space gives a different result, and that's a common reason for a signature that never matches. [GitHub's guide](https://docs.github.com/en/webhooks/using-webhooks/validating-webhook-deliveries) also explains why you should compare the two values with a function like `timingSafeEqual` and avoid `==`.

If you're using an automation tool with no code, keep the address private and limit what the workflow is able to do. A workflow that only posts a chat message can't cause much harm.

## What Happens When a Webhook Fails?

When a webhook can't be delivered, the sender usually tries again for a while. That's why a message can arrive late or more than once. Capybaroar and Meta handle it like this:

| | Capybaroar | Meta |
|---|---|---|
| What counts as delivered | Any 2xx answer within 10 seconds | A 200 answer |
| How long it keeps trying | 8 tries over about a day | [36 hours](https://developers.facebook.com/docs/graph-api/webhooks/getting-started), less and less often |

::checklist Checklist for a reliable webhook
- It answers right away and does the slow work afterwards
- It remembers the id of each event, so a repeat is ignored
- It doesn't mind if two events arrive in the wrong order
- Someone looks at the delivery history when things go silent
- The secret is stored outside your code
::end

After 5 failed deliveries in a row, Capybaroar turns the webhook off and shows the reason in Settings. That can feel alarming the first time, but it only means your address stopped answering. Fix it, switch the webhook back on, and you're done.

::product magpiereply | If the message you most want to catch is a customer asking for help, an AI helpdesk can receive it and answer without you building the plumbing.

## How to Get Started with Social Media Webhooks

A good way to get started with social media webhooks is to set up one for failed posts and send it to a chat channel that at least two people read. Leave it for two weeks before adding more, so you can see whether the messages help or only add noise. You may never hear from it, and that's the best kind of news a webhook can bring.

## FAQ

### Do I need to know how to code to use webhooks?
No, as long as you use an automation tool as the address. Code gives you more control, for example over checking signatures, but plenty of teams run webhooks without any.

### Are webhooks instant?
Close to it in most cases. The message is sent when the event happens, though a retry after a failed delivery can arrive minutes or hours later.

### Can a webhook publish a social media post?
A webhook only brings news. To create a post you'd use an API, and the two pair up nicely. Our [webhooks vs API](/blog/webhooks-vs-api) page shows which does what.

### How many social media webhooks can I set up?
It depends on the tool. In Capybaroar it's 10 per workspace, and each one can listen for several events.
