---
title: How to Migrate From Sprout Social to Capybaroar
desc: See which Sprout Social features have a match in Capybaroar, then move one brand at a time with a CSV, new team roles and a message you can send your team.
keyword: migrate from sprout social to capybaroar
tags: capybaroar, sprout social, switching tools, team
kind: tutorial
product: arrowsterr
cover: {"type": "flow", "from": ["sproutsocial.com"], "to": ["linkedin", "facebook", "instagram"], "bg": "yolk"}
heroAlt: Sprout Social connected through Capybaroar to LinkedIn, Facebook and Instagram
publish: 2027-02-18T21:49:00Z
---
Before you move a single post, it's worth finding out whether Capybaroar covers the parts of Sprout Social your team really uses. If it does, you can switch one brand at a time and keep everyone posting while you do it.

Sprout is made for bigger teams and does several things we don't. We make Capybaroar, so we've written this the way we'd want to hear it from someone else, gaps included.

::answer
There's no direct import from Sprout Social. To move, connect your channels in Capybaroar, put your scheduled posts into our CSV template, and upload it from **Calendar**, **Bulk**. Then add your team with roles and switch on approvals for each brand that needs them.

- Start with one brand as a trial run.
- Approvals have one step here, so longer chains need to be simplified.
- Social listening, competitor reports and most direct messages stay behind.
::end

## Does Capybaroar cover what you use?

Ask each person on the team to name the two screens they open most. Their answers will tell you more than a feature list, and you can check them against this one.

| Your work in Sprout | What you'd have in Capybaroar |
|---|---|
| Publishing to your profiles | 14 networks, with a queue, bulk upload and evergreen posts |
| Approval workflows with several steps | One step: someone approves or sends it back with a note |
| Clients who sign off | Yes, by login or by a link with no account |
| Smart Inbox | Comments on most networks, and mentions on Bluesky and Mastodon. Direct messages only on Mastodon for now, and X is coming soon |
| Tags on posts | Campaigns, which group posts and count their results |
| Reports | A live link, a PDF, or a weekly or monthly email |
| Social listening and competitor reports | Not available |
| Talking to an AI assistant | A built-in agent, and a connection for Claude or ChatGPT |

If your day runs on listening or customer care, please stay with Sprout, or look at our list of [Sprout Social alternatives](/blog/sprout-social-alternatives) for tools that do more there. If you mainly plan, approve, publish and report, keep reading.

Here's the cost side, at the time of writing. [Sprout charges per seat](https://sproutsocial.com/pricing/): $79 a month on Essentials with yearly billing, $199 on Standard and $299 on Professional. Capybaroar's Pro plan is $39 a month when you pay yearly ($49 otherwise) and has unlimited members, 30 channels and 5 brands. A team of four on Sprout's Standard plan pays that $199 four times over. The gap is large partly because the two products cover different ground, so let the table decide before the price does.

## Choose one brand to go first

A small first run keeps any surprise small too. A good candidate posts to three or four networks and doesn't have a launch coming up.

1. Start the 14-day trial, which gives you the Pro plan with no card.
2. In **Settings**, then **Brands**, add the brand. Pick it in the menu at the top of the sidebar, so the channels you connect next join it.
3. [Connect its channels](/blog/how-to-connect-your-social-channels-to-capybaroar). A Facebook or LinkedIn Page needs someone who's an admin of that Page.
4. Open the brand's menu, press **Brand kit**, and describe how the brand sounds. AI drafts and suggested replies will follow it.
5. Invite the two or three people who work on it.

## Give people the right role

Capybaroar has four roles, so for each person you'll be choosing the closest fit to what they do now.

| Someone who | Role |
|---|---|
| Owns the account and pays for it | Owner (one person) |
| Manages people, brands and settings, and can approve | Admin |
| Writes and schedules posts for certain brands | Editor |
| Only says yes or no to posts | Client, which doesn't use a seat |

Turn on **Posts need approval** for the brand, and every post an editor schedules will wait for a yes. Posts by owners and admins skip that step. If your current workflow has three approvers in a row, try agreeing on who has the final word, and let the others comment before the post is submitted. We have more ideas in [how to set up an approval workflow](/blog/social-media-approval-workflow-how-to-set-one-up).

## Turn your scheduled posts into a CSV

Look for an export option in your Sprout publishing calendar first. If you can't find one, copy the posts into a document. Then let an AI app do the reshaping:

::prompt Reshape my scheduled posts for Capybaroar
Below are scheduled posts from our old social media tool. Turn them into a CSV with exactly these columns, in this order:
date,time,channels,text,media url,first comment,title,campaign

First, show me a short table of how you matched the old fields to the new ones, and list anything that has no place to go. Wait for my OK before you write the CSV.

Rules:
- Dates as YYYY-MM-DD, times as HH:MM on a 24-hour clock, in this time zone: [your time zone].
- Use these channel names: [names as they appear on your Channels screen]. Put | between several.
- Use our old tag as the campaign name.
- Copy every text word for word, in double quotes. If there's a double quote inside it, write it twice.
- Leave out posts dated before [today's date].
- If something is missing or unclear, leave the cell empty and tell me the row.

The posts:
[paste them here]
::end

Now go to **Calendar**, press **Bulk**, pick **CSV file** and choose your file. Capybaroar checks each row and marks it **Ready**, **Draft only** or shows the problem in red. It takes up to 500 rows at once, and a file can cover all of the brand's channels. Save the rows as drafts, so the team can look before anything is booked. Our [CSV guide](/blog/how-to-bulk-schedule-social-posts-from-a-csv) explains every column.

A row with a picture needs a public link to it. For everything else, upload the files to **Media** and add them to the drafts.

::capy approvals | One clear yes before a post goes out | Editors write, a manager or client approves, and a note comes back when something needs changing. | /post-approval | See how approvals work

## Tell your team what's changing

People worry less when they know the date and who to ask. You can send something like this:

::copy A message for your team
Hi all,

From [date], posts for [brand] will be planned in Capybaroar. Everything else stays in Sprout for now.

What you need to do: accept the invite in your email by [date]. It expires after 7 days.
What's already moved: scheduled posts from [date] onward. They're saved as drafts, so please check yours by [day].
What stays in Sprout: direct messages and past reports.

If you spot a post that looks wrong or appears twice, tell [name] right away. It's no trouble, and catching it early helps.

Thank you for being patient with the first week.
[Your name]
::end

On the day itself, delete the brand's future posts in Sprout first and then schedule the drafts in Capybaroar. Doing it in that order means nothing goes out twice.

## Save your history before you close Sprout

Results don't come with you. Download the reports you'd be sad to lose, such as last year's totals and your best campaigns, and keep them in a shared folder. Capybaroar starts counting with the first post it publishes, so the first comparison with an earlier period will take a month or two to mean something.

Check your contract as well. If you pay yearly, the renewal date tells you how much time you have, and it's kinder to your team to move in stages well before it.

::product arrowsterr | If competitor reports were your favorite part of Sprout, you may enjoy seeing which brands ChatGPT and Google's AI answers recommend in your field.

## After the pilot week

Sit down with the people who worked on that first brand and ask what slowed them down. Fix that one thing, then bring the next brand across with the same steps. By the third one you'll have your own rhythm, and [plans with room for more brands](/pricing) will be there when you need them.

## FAQ

### Can I run Sprout Social and Capybaroar side by side?
Yes, and for a few weeks it's a good idea. Keep each brand in only one of them at a time, so it's always clear where a post lives.

### How long does the move take?
It depends mostly on how many brands and scheduled posts you have. A single brand with a month of posts is often an afternoon of work plus a week of watching.

### Does Capybaroar work with Salesforce or a helpdesk?
There's no ready-made connection today. There is a [REST API with webhooks](/api) on every plan, so a developer can link them.

### Can I bring my saved replies over?
There are no saved replies in the Inbox. You can put your usual tone in the brand kit, and **Suggest reply** will draft an answer that you edit and send.
