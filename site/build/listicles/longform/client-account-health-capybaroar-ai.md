---
title: How to Check Client Account Health With Capybaroar
desc: A five-part client account health check for agencies, with where to look in Capybaroar, a prompt for the AI agent, and messages to send when things slip.
keyword: client account health
tags: capybaroar, agency, client management, reporting
kind: guide
product: libertino
cover: {"type": "analytics", "networks": ["linkedin", "instagram", "youtube", "threads"], "mix": true, "bg": "yolk"}
heroAlt: A results chart for LinkedIn, Instagram, YouTube and Threads
publish: 2027-02-11T14:44:00Z
---
A regular health check lets you spot a client account that's slipping while there's still time to fix it. You'll go into calls knowing what's wrong and what you're doing about it, which is a much nicer place to be than hearing it from the client first.

Capybaroar has no single "health score" for a client, and no color that turns red by itself. It does have the five things you'd base one on, all in one place for each client. Below you'll find where to look, simple rules for green, amber and red, and a prompt that has the AI agent gather most of it for you.

::answer
A client account is healthy when its channels are connected, posts are planned for the next two weeks, results are steady or growing, approvals keep moving and comments get answered. In Capybaroar you can check all five by picking the client's brand and looking at Channels, the calendar, Analytics and the Inbox.

- Check weekly, and share the results with the client monthly.
- Fix a disconnected channel first, since nothing can go out on it until it's back.
::end

## The five signs, and where to find them

Each sign answers a question your client might ask. The lines between green and amber are our suggestion, so move them to fit what you promised each client.

| Sign | Where to look | Green | Amber | Red |
|---|---|---|---|---|
| Connection | **Channels**, Status column | All Active | | Any channel says Reconnect |
| Plan | Calendar, **List** view | Two weeks filled | One week filled | Nothing after this week |
| Results | **Analytics**, 30 days | Up, or level | Down a little | Down two months in a row |
| Approvals | Calendar, posts **In review** | Answered in time | Waiting 3 days or more | A post missed its date |
| Comments | **Inbox**, Open list | Answered within a day | A few older ones | A complaint left open |

The connection row has no amber, because there's no in-between. When a channel says Reconnect, posts due on it will fail until someone signs in again.

## Set up each client once

The check only stays quick if every client's work is kept apart. In Capybaroar that's what brands are for: one brand per client, each with its own channels, calendar, Inbox and results. Pro covers 5 brands at $49 a month, and Agency has no brand limit at $99.

Three settings do a lot of the watching for you:

- **Posts need approval**, in **Settings**, then **Brands**. Your editors' posts wait for a yes, and you can see at a glance which ones are stuck.
- **A monthly report.** In **Reports**, set **Range** to **Last month** and **Email** to **Monthly**. Your client gets their numbers on the 1st, so they see a dip at the same time you do. We've written about [reports clients read to the end](/blog/how-to-build-a-social-media-report-clients-actually-read).
- **A review link.** The client can approve posts from a web page without making an account, so there's one less login standing between them and a yes.

There's more on the setup in [managing several brands without mixing up accounts](/blog/how-to-manage-multiple-brands-without-mixing-up-accounts).

## Run the weekly check

Pick a quiet moment, such as Monday morning, and go through your clients one by one. The order below starts with whatever would do the most damage.

1. Choose the client in the brand menu at the top of the sidebar. Every screen now shows only their work.
2. Open **Channels** and read the Status column. If anything says Reconnect, sort that out before you go on.
3. Open the calendar and switch to **List**, which shows four weeks. Look for empty stretches and for posts still in review.
4. Open **Analytics** with **Period** set to 30 days. Read the percentages under the four cards, which compare with the 30 days before.
5. Open the **Inbox** and look at what's in the **Open** list, starting with anything that sounds unhappy.
6. Write down one color per client and one sentence on why.

That last sentence is worth the effort. In three months, "amber: two approvals stuck, client on holiday" will tell you far more than a color alone.

## Let the agent do the gathering

You can ask Capybaroar's AI agent to collect the facts, so your time goes into deciding what to do. Pick the client's brand first, open **Agents**, start a **New chat** and paste this:

::prompt Weekly health check for one client
Check how [client name]'s account is doing. Use only their brand.
1. List their channels and say if any need reconnecting.
2. List what's scheduled, in review or failed for the next 14 days, and name any days with nothing planned.
3. Show results for the last 30 days against the 30 days before, for each channel.
4. Tell me how many comments are open in the Inbox, and quote any that sound like a complaint.
Then give each of the four a color, green, amber or red, with one sentence on why. Don't change or send anything.
::end

It's still good to open the calendar yourself now and then. The agent reads numbers well, but it doesn't know that your client's shop was closed for two weeks, or that the founder is nervous about a launch.

::capy analytics | Every client's numbers, kept apart | Pick a client's brand to see their reach, engagement and best posts, then send the same results as a report they can open without an account. | /client-reports | See client reports

## Hear about problems before your check

Some things shouldn't wait until Monday. Capybaroar emails workspace owners and admins when a channel loses its connection, and again when a post fails to go out. If those emails go to an address nobody reads, that's a five-minute fix that could save you a hard phone call.

If someone on your team writes code, you can also send these events to your own tools with webhooks. A webhook is a message Capybaroar sends to a web address you choose the moment something happens. The two useful ones here are `channel.reconnect` and `post.failed`.

## What to do when a sign turns amber or red

**Connection.** Ask the client to sign in again, or do it yourself if you hold the login. Then reopen any posts that failed and schedule them again, since they won't send themselves later.

**Plan.** Fill the next seven days first and leave the perfect month for another day. The agent can draft a week from a topic, and [client-friendly approval steps](/post-approval) keep it moving.

**Results.** Look at which channel dropped before you change the plan. One quiet month after a big campaign is normal. Two in a row deserves a conversation.

**Approvals.** Find out what's slowing them down. Often it's too many posts at once, so try sending one week at a time.

**Comments.** Answer the complaint first, then work from newest to oldest, since the newest conversations are the ones people are still following.

It's easy to put off telling a client about a dip. A short, calm message sent early usually builds trust, so here are two you can adapt:

::copy When results are down
Hi [name],

A quick heads-up before your report arrives: [reach / engagement] was down [number]% this month, mostly on [channel]. We think it's because [your best reason].

Here's what we're changing in the next two weeks: [one or two changes]. I'll send you a short update on [date] so you can see whether it's working.

Happy to talk it through if that's easier.
::end

::copy When approvals are stuck
Hi [name],

There are [number] posts waiting for your okay, and the first one is planned for [day]. You can approve them here, no login needed: [review link].

If you're short on time, just look at the first two. And if someone else could approve while you're busy, tell me who and I'll set them up.
::end

## What this check can't tell you

Numbers on social only cover part of the relationship. Capybaroar doesn't see your client's sales or the mood on your last call. TikTok, Discord, Telegram and WordPress don't send post numbers back yet either, so for those channels you'll need to look in the app itself or lean on what the client tells you. The Inbox leaves some networks out too, such as TikTok and Pinterest, so comments there need a separate look.

A good way to fill the gap is to ask one question every month: "Is social doing what you hoped it would?" An account can be green on all five signs while the client still wonders why they're paying for it.

::product libertino | A lot of account health comes down to work outside the calendar, such as late files and unanswered questions, so it helps to keep each client's project where both sides can see it.

## Try it on your most worrying client

You probably thought of one while reading this. Try the five signs on that client today, write your one sentence, and fix whatever looks most urgent. You'll probably feel lighter afterward, and next Monday's round will already have a head start.

## FAQ

### How often should I check a client's account?
Weekly is a good rhythm to start with, plus a proper look at results once a month. If a client is mid-launch, a daily glance at Channels and the calendar is worth it.

### Does Capybaroar give clients a health score?
No. It shows the pieces, such as connection status, planned posts and results, and you or the agent turn them into a color.

### Can clients see their own results?
Yes. On Pro and Agency you can share a report as a live link, a PDF or a regular email, and clients don't need an account to open it.

### What's the most common reason a healthy account turns red?
We don't have a figure to share, but a lost connection is the one that stops everything at once. It can happen after a password change, so it's no one's fault and it's quick to fix.
