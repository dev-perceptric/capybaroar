---
title: How to Check Client Account Health with Capybaroar
desc: A five-part client account health check for agencies, with where to look in Capybaroar, a prompt for the AI agent, and messages to send when things slip.
keyword: client account health
tags: capybaroar, agency, client management, reporting
kind: guide
product: libertino
cover: {"type": "analytics", "networks": ["linkedin", "instagram", "youtube", "threads"], "mix": true, "bg": "yolk"}
publish: 2027-02-11T14:44:00Z
---
A regular client account health check lets you spot an account that's slipping while there's still time to fix it. You'll go into calls knowing what's wrong and what you're doing about it, which is a much nicer place to be than hearing it from the client first.

Capybaroar has no single "health score" for a client, and no color that turns red by itself. It does have the five things you'd base one on, all in one place for each client. Below you'll find where to look and simple rules for green, amber and red. There's also a prompt that has the AI agent gather most of it for you.

::answer
A client account is healthy when its channels are connected, posts are planned for the next two weeks, results are steady or growing, approvals keep moving and comments get answered. In Capybaroar you can check all five by picking the client's brand and looking at Channels, the calendar, Analytics and the Inbox.

- Check weekly, and share the results with the client monthly.
- Fix a disconnected channel first, since nothing can go out on it until it's back.
::end

## What Is Client Account Health? 5 Signs to Check

Client account health is a quick picture of how well a client's social media is running, based on five signs: connection, plan, results, approvals and comments. Each sign answers a question your client might ask. The lines between green and amber are our suggestion, so move them to fit what you promised each client.

| Sign | Where to look | Green | Amber | Red |
|---|---|---|---|---|
| Connection | **Channels**, Status column | All Active | | Any channel says Reconnect |
| Plan | Calendar, **List** view | Two weeks filled | One week filled | Nothing after this week |
| Results | **Analytics**, 30 days | Up, or level | Down a little | Down two months in a row |
| Approvals | Calendar, posts **In review** | Answered in time | Waiting 3 days or more | A post missed its date |
| Comments | **Inbox**, Open list | Answered within a day | A few older ones | A complaint left open |

The connection row has no amber, because there's no in-between. When a channel says Reconnect, posts due on it will fail until someone signs in again.

## How to Set Up Client Accounts in Capybaroar

Give each client their own brand in Capybaroar, so that their channels, calendar, Inbox and results stay together and away from everyone else's. The check only stays quick if every client's work is kept apart like this. Pro covers 5 brands at $49 a month, and Agency has no brand limit at $99.

Three settings do a lot of the watching for you:

- **Post approval**, in **Settings**, then **Brands**. Your editors' posts wait for a yes, and you can see at a glance which ones are stuck.
- **A monthly report.** In **Reports**, set **Period** to **Last month** and **Email schedule** to **Monthly**. Your client gets their numbers on the 1st, so they see a dip at the same time you do. We've written about [reports clients read to the end](/blog/how-to-build-a-social-media-report-clients-actually-read).
- **A review link.** The client can approve posts from a web page without making an account, so there's one less login standing between them and a yes.

There's more on the setup in [managing several brands without mixing up accounts](/blog/how-to-manage-multiple-brands-without-mixing-up-accounts).

## How to Run a Weekly Client Account Health Check

To run the check, go through your clients one by one and look at Channels, the calendar, Analytics and the Inbox. The order starts with whatever would do the most damage. It helps to pick a quiet moment, such as Monday morning.

1. Choose the client in the brand menu at the top of the sidebar. Every screen now shows only their work.
2. Open **Channels** and read the Status column. If anything says Reconnect, sort that out before you go on.
3. Open the calendar and switch to **List**, which shows four weeks. Look for empty stretches and for posts still in review.
4. Open **Analytics** with **Period** set to 30 days. Read the percentages under the four cards, which compare with the 30 days before.
5. Open the **Inbox** and look at what's in the **Open** list, starting with anything that sounds unhappy.
6. Write down one color per client and one sentence on why.

That last sentence is worth the effort. In three months, "amber: two approvals stuck, client on holiday" will tell you far more than a color alone.

## AI Prompt for a Client Account Health Check

Capybaroar's AI agent can collect the facts for a health check, so your time goes into deciding what to do. Pick the client's brand first, open **Agents**, start a **New chat** and paste this:

::prompt Prompt for a weekly health check of one client
Check how [client name]'s account is doing. Use only their brand.
1. List their channels and say if any need reconnecting.
2. List what's scheduled, in review or failed for the next 14 days, and name any days with nothing planned.
3. Show results for the last 30 days against the 30 days before, for each channel.
4. Tell me how many comments are open in the Inbox, and quote any that sound like a complaint.
Then give each of the four a color, green, amber or red, with one sentence on why. Don't change or send anything.
::end

It's still good to open the calendar yourself now and then. The agent reads numbers well, but it doesn't know that your client's shop was closed for two weeks, or that the founder is nervous about a launch.

::capy analytics | See each client's results separately | Pick a client's brand to see their reach, engagement and best posts, then send the same results as a report they can open without an account. | /client-reports | See client reports

## How to Get Alerts About Client Account Problems

Capybaroar emails workspace owners and admins when a channel loses its connection, and again when a post fails to go out, so you don't have to wait for Monday's check. If those emails go to an address nobody reads, changing it takes about five minutes and could save you a hard phone call.

If someone on your team writes code, you can also send these events to your own tools with webhooks. A webhook is a message Capybaroar sends to a web address you choose the moment something happens. The two useful ones here are `channel.reconnect` and `post.failed`.

## How to Fix a Client Account That's Slipping

Fix a lost connection first, since nothing can go out on that channel until it's back, and then work on whichever sign is red. Here's what helps with each one.

**Connection.** Ask the client to sign in again, or do it yourself if you hold the login. Then reopen any posts that failed and schedule them again, since they won't send themselves later.

**Plan.** Fill the next seven days first, so nothing runs dry while you plan the rest of the month. The agent can draft a week from a topic, and [client-friendly approval steps](/post-approval) keep it moving.

**Results.** Look at which channel dropped before you change the plan. One quiet month after a big campaign is normal. Two in a row deserves a conversation.

**Approvals.** Find out what's slowing them down. Often it's too many posts at once, so try sending one week at a time.

**Comments.** Answer the complaint first, then work from newest to oldest, since the newest conversations are the ones people are still following.

It's easy to put off telling a client about a dip. A short, calm message sent early usually builds trust, so here are two you can adapt:

::copy Message to a client when results are down
Hi [name],

A quick heads-up before your report arrives: [reach / engagement] was down [number]% this month, mostly on [channel]. We think it's because [your best reason].

Here's what we're changing in the next two weeks: [one or two changes]. I'll send you a short update on [date] so you can see whether it's working.

Happy to talk it through if that's easier.
::end

::copy Message to a client when approvals are stuck
Hi [name],

There are [number] posts waiting for your okay, and the first one is planned for [day]. You can approve them here, no login needed: [review link].

If you're short on time, just look at the first two. And if someone else could approve while you're busy, tell me who and I'll set them up.
::end

## What a Client Account Health Check Can't Show

A health check only covers the social media part of a client relationship. Capybaroar doesn't see your client's sales or the mood on your last call. TikTok, Discord, Telegram and WordPress don't send post numbers back yet either, so for those channels you'll need to look in the app itself or lean on what the client tells you. The Inbox leaves some networks out too, such as TikTok and Pinterest, so comments there need a separate look.

A good way to fill the gap is to ask one question every month: "Is social doing what you hoped it would?" An account can be green on all five signs while the client still wonders why they're paying for it.

::product libertino | A lot of account health comes down to work outside the calendar, such as late files and unanswered questions, so it helps to keep each client's project where both sides can see it.

## Conclusion

Client account health comes down to five signs you can check once a week, and a short note on each client helps you act while a problem is still small. You probably thought of one client while reading this. Try the five signs on that account today, write your one sentence, and fix whatever looks most urgent. You'll probably feel lighter afterward, and next Monday's round will already have a head start.

## FAQ

### How often should I check client account health?
Weekly is a good rhythm to start with, plus a proper look at results once a month. If a client is mid-launch, a daily glance at Channels and the calendar is worth it.

### Does Capybaroar have a client health score?
No. It shows the pieces, such as connection status, planned posts and results, and you or the agent turn them into a color.

### Can clients see their own results in Capybaroar?
Yes. On Pro and Agency you can share a report as a live link, a PDF or a regular email, and clients don't need an account to open it.

### What's the most common reason a healthy client account turns red?
We don't have a figure to share, but a lost connection is the one that stops everything at once. It can happen after a password change, so it's no one's fault and it's quick to fix.
