---
title: How to Migrate From Hootsuite to Capybaroar
desc: A two-week plan for moving from Hootsuite to Capybaroar: what to check first, how to bring your bulk file, where your team fits, and when to cancel.
keyword: migrate from hootsuite to capybaroar
tags: capybaroar, hootsuite, switching tools, bulk scheduling
kind: tutorial
product: magpiereply
cover: {"type": "flow", "from": ["hootsuite.com"], "to": ["facebook", "linkedin", "youtube"]}
heroAlt: Hootsuite connected through Capybaroar to Facebook, LinkedIn and YouTube
publish: 2027-04-09T08:01:00Z
---
Two weeks is usually enough to move from Hootsuite to Capybaroar with no gap in your posting and nobody on the team left behind. Your bulk schedule file comes across as it is, and the rest is a short list of things to set up.

We make Capybaroar, so please read this with that in mind. We'll be open about what Hootsuite does that we don't, because it's much nicer to find that out now than after you've cancelled.

::answer
Connect your channels in Capybaroar, invite your team, then open **Calendar**, press **Bulk** and upload the file you made for Hootsuite's Bulk Composer. Choose the channels, tell us how the dates are written if we ask, and schedule the rows. Remove the same posts from Hootsuite before you do.

- Pictures aren't in Hootsuite's file, so posts that need one take an extra step.
- Direct messages from Instagram and Facebook don't come into Capybaroar's Inbox yet.
- Hootsuite's listed prices are for yearly billing, so look up your renewal date first.
::end

## Check these before you decide

Hootsuite is a large platform, and some teams use a lot of it. Go through this list with whoever works in it every day, because they'll know which parts you'd miss.

| What you may use in Hootsuite | In Capybaroar |
|---|---|
| Scheduling to all your accounts | Yes, to 14 networks |
| Bulk scheduling from a file | Yes, up to 500 rows, and Hootsuite's file works |
| Comments in one inbox | Yes, for most networks. X is coming soon |
| Direct messages | Mastodon only today. Instagram and Messenger are coming soon |
| Automated inbox replies | No. You get suggested replies that you send yourself |
| Watching competitors and brand mentions elsewhere | No |
| Approvals | Yes, one step, on Pro and Agency |
| Reports by email or PDF | Yes, on Pro and Agency |
| Single sign-on | It isn't something we list today |

If your team lives in direct messages or listening, or your company requires single sign-on, Hootsuite is likely the better home for now. If you mostly plan posts, answer comments and send reports, you'll find those here.

The price is often what starts this conversation. Hootsuite charges per person, from $99 a month each on the Standard plan with yearly billing, and team approvals come with Advanced at $399. Capybaroar's Pro plan is $49 a month, or $39 if you pay yearly, with unlimited members. You can see more in [what Hootsuite costs](/blog/what-is-hootsuite-pricing).

## Week one: set up without touching Hootsuite

Nothing in this week affects what's already scheduled, so you can go at an easy pace.

1. Start the 14-day trial. It's the Pro plan with no card, so approvals and team seats are included.
2. Set your time zone in **Settings**, then **General**. Do this before any upload, since times in your file are read in that zone.
3. [Connect your channels](/blog/how-to-connect-your-social-channels-to-capybaroar). If you look after several clients, add a brand for each one first, so their accounts stay apart.
4. Invite people in **Settings**, then **Members**. Pick **Editor** for those who write, **Admin** for those who manage, and **Client** for people who only approve. Clients don't use up a seat.
5. If posts need a sign-off, turn on **Posts need approval** for that brand under **Settings**, then **Brands**.
6. Write two or three new posts from scratch, so everyone gets a feel for the editor.

## Bring your scheduled posts across

Hootsuite's Bulk Composer takes a plain file with no header row. The first column is the date and time, the second is the post, and the third is an optional link. It looks like this:

::code A Hootsuite bulk file
15/03/2027 09:30,"Spring opening hours start today.",https://example.com/hours
16/03/2027 12:00,"Three ways to repot a fern without the mess.",
18/03/2027 17:05,"We're looking for a Saturday helper.",https://example.com/jobs
::end

If you still have the file from your last upload, delete the rows that have passed and use the rest. If you never used the Bulk Composer, you can make this file from your planner by copying the posts across. It's slow work, so it helps to move only what's booked more than two weeks out and let the nearer posts finish in Hootsuite.

Then, in Capybaroar:

1. Open **Calendar**, press **Bulk**, pick **CSV file** and choose your file.
2. Pick the channels for it. The file doesn't name any, so we ask.
3. If we can't tell whether 04/03 means March or April, you'll see **Day/month/year** and **Month/day/year**. Choose the one you use, then check a date you know.
4. Look down the list for anything red. Text that's too long for X is a common one, because the same row may be going to several networks.
5. Press **Save as drafts**, and look at the calendar with your team before you schedule.

::note Posts that need a picture
Instagram, TikTok and Pinterest posts always need a file, and Hootsuite's layout has no column for one. Put those posts in Capybaroar's own template, which has a **media url** column for a public link. Or use [**Pictures and videos**](/bulk-scheduling) in the same Bulk screen, where each file you drop becomes a post. TikTok and Pinterest posts come in as drafts, because each one needs a setting you choose in the editor.
::end

Did you make a file with 350 posts, the most Hootsuite takes at once? That fits in one go here too.

::capy approvals | Your team and your clients in one place | Editors write, the right person says yes, and clients can approve from a link without making an account. | /post-approval | See approvals

## Week two: switch, one channel at a time

The aim this week is that every post has exactly one tool looking after it. Agree on a day for each channel and write it somewhere the whole team can see.

- On that day, delete the channel's future posts in Hootsuite. Then schedule the drafts in Capybaroar.
- Look at the network itself after the first post, so you know it went out once.
- Keep someone on messages. If you answered Instagram or Facebook messages in Hootsuite, decide where that happens now. Meta's own inbox in Business Suite is free, or a helpdesk can take it over.
- Save the reports you'd want to compare against later. Results from before the move don't come across, and Capybaroar begins counting with its own posts.

::product magpiereply | If your team answered a lot of direct messages in Hootsuite, a helpdesk made for customer conversations can take that part over while Capybaroar handles the posts.

## Pick your changeover day

Open your Hootsuite billing page, find the renewal date, and count back three weeks. That's a relaxed day to begin. You'll have time to set things up, a full week with both tools side by side, and a few spare days in case somebody's on vacation. Moves like this feel big from the outside, and once the first channel is across you'll see it's mostly a tidy list.

## FAQ

### Can I export my scheduled posts from Hootsuite?
Look in your planner for an export option first. At the time of writing, we couldn't confirm one from the help pages we read. If you connect [Hootsuite's Perch server](https://www.hootsuite.com/integrations/mcp) to an AI app, you can also ask it to list your scheduled posts and lay them out in the bulk format.

### Do I need to cancel Hootsuite before I start?
No, and we'd keep it running until your last channel has moved. Most networks let you connect the same account to more than one tool.

### Does every person on my team need a paid seat?
On Pro and Agency, no. Members are unlimited there, and clients who only approve never count. Solo has 1 member and Creator has 3.

### What happens to the content library I built in Hootsuite?
Download the files you want to keep and upload them to **Media** in Capybaroar, several at a time. Clear file names help, because that's how you'll search for them later.
