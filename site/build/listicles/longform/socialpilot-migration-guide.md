---
title: SocialPilot Migration Guide (2027)
desc: SocialPilot migration in five steps: what to export, how to move your queue to a new scheduler, and a safe order for switching so nothing posts twice.
keyword: socialpilot migration
tags: socialpilot, migration, csv, scheduling, agencies
kind: tutorial
product: arrowsterr
cover: {"type": "calendar", "networks": ["facebook", "instagram", "linkedin"], "mix": true}
publish: 2027-02-06T09:11:00Z
---
A SocialPilot migration goes well when nothing posts twice and no client notices. Both are very doable, as long as you save your things before you cancel and pick one clear day for the handover.

The steps work for any new tool. Where we need an example, we use Capybaroar, which is our own, so please keep that in mind as you read. SocialPilot does plenty well, and there's a section further down about staying or moving the other way.

::answer
To migrate from SocialPilot, go in this order:

- check that your new tool covers every network you use
- export your posts as a CSV file and your reports as PDFs
- connect your channels in the new tool and upload the posts
- clear the SocialPilot queue on your handover day, so nothing goes out twice, and cancel a week later

With a handful of accounts, plan for an afternoon plus that quiet week. An agency with many clients should move a few clients at a time.
::end

## What Can You Move from SocialPilot to Another Tool?

You can move your scheduled posts from SocialPilot to another tool, but your past results and settings mostly stay behind. That's true whichever tool you choose, so here's what to expect for each part:

| In SocialPilot | What happens when you leave |
|---|---|
| Posts waiting to go out | You can export them and upload them elsewhere |
| Published posts | They stay on the networks. Only the record in SocialPilot stays behind |
| Reports and past results | Save them as files. Most new tools count from the day you connect |
| Content library and media | Download the files you still want |
| Repeat posts | Set them up again in the new tool |
| Client approvals and roles | Set up again, and tell your clients about the new link |

Before you go further, check that your new tool covers every network you use, because one missing network can change your mind. If you're looking at Capybaroar, there are three gaps to know about. It doesn't post to Google Business right now, and SocialPilot does. Its inbox covers comments, while private messages from Instagram and Facebook aren't in it yet. And there's no mobile app. If any of those is part of your week, SocialPilot or another tool may suit you better.

If Google Business is the only gap, you can [schedule those posts](https://support.google.com/business/answer/7342169) from the profile itself.

## Step 1: Export Your SocialPilot Posts and Reports

To export posts from SocialPilot, use its [Export as CSV](https://help.socialpilot.co/article/442-what-is-export-as-csv-or-how-does-the-export-as-a-csv-feature-work) option, which the help center describes for queued, published, unscheduled and failed posts. A CSV is a plain spreadsheet file. We couldn't open every screen ourselves, so the buttons may look a little different, but it goes roughly like this:

1. Open the area where you manage your posts, and choose the queued ones.
2. Filter by account or group, so each client gets a separate file.
3. Select the posts and click the CSV button.
4. Do the same for drafts or unscheduled posts you'd like to keep.

Then save your results. SocialPilot lists PDF reports from the Standard plan up. Download the last twelve months for each client if you can, because it's unclear whether you can still open them after you cancel. If your plan has no reports, take screenshots of the numbers you care about.

::note If you can't find the SocialPilot CSV export
SocialPilot has an MCP server on every plan, which lets an AI assistant such as Claude see what's scheduled. You could ask it to list next month's posts in a table with date, time, account and text. Check it against your calendar before you rely on it. Our [SocialPilot MCP guide](/blog/socialpilot-mcp) shows the setup.
::end

## Step 2: Set Up Your New Social Media Scheduler

Set up your new scheduler while SocialPilot is still running, so your posts keep going out in the meantime. In Capybaroar, the 14-day trial of the Pro plan gives you time for it, and there's no card to enter. It goes like this:

1. Go to **Settings**, then **Brands**, and add one brand per client. The Pro plan has room for 5 brands, and Agency has no limit.
2. Open **Channels**, click **Add channel** and connect each account. Being connected to two tools at once is usually fine, since nothing goes out until you schedule it.
3. Set your posting times under **Settings**, then **Queue**. All your brands share these times, so posts that need their own hour get one when you schedule them.
4. Invite your team, and turn on **Posts need approval** for the clients who sign things off.

Connecting accounts can take the longest, because you may be waiting for a client to give you access. Start there, and do the rest in the meantime.

## Step 3: Convert the SocialPilot CSV for Your New Tool

SocialPilot's CSV won't match another tool's columns, so you'll need to copy the contents into the new tool's template. Download that template, put the two files next to each other, and move one column at a time.

This is what a Capybaroar file looks like:

::code Capybaroar CSV example (posts.csv)
date,time,channels,text,media url,first comment,title,campaign
2027-03-01,09:00,LinkedIn | Facebook,"We're open on Saturdays again from this week.",https://example.com/saturday.jpg,,,Spring
2027-03-02,12:30,Instagram,"Before and after: the hallway in ten hours.",https://example.com/hallway.jpg,"The paint is a warm white from our local shop.",,Spring
::end

A few things tend to trip people up here:

- **Dates.** Write them as year-month-day. Spreadsheets like to change dates on their own, so look at the column once more before you save.
- **Pictures.** The file needs a public link to each picture or video. If yours sit on your computer, upload them separately and attach them to the draft.
- **Two networks, one post.** Put both names in the same cell with a `|` between them.
- **Networks with extra questions.** A Pinterest post needs a board, for example, and the file has no column for it. Those rows come in as drafts for you to finish.

On the calendar, click **Bulk**, choose your file and read the check. Each row says whether it's ready, a draft or has a problem. You can bring in up to 500 rows at a time, and there's more detail in our [CSV guide](/blog/how-to-bulk-schedule-social-posts-from-a-csv).

With fewer than 20 posts, copying them by hand may be quicker than fixing a spreadsheet.

::capy calendar | Check the whole month before anything goes out | Upload your posts as drafts, look them over on the calendar, and schedule them once every client's week looks right. | /bulk-scheduling | See bulk scheduling

## Step 4: Switch from SocialPilot Without Posting Twice

To avoid posting twice, schedule your posts in the new tool and clear the same ones from SocialPilot in one sitting. It's an easy slip to make in a move like this, and one calm hour prevents it. Choose a day with few posts, such as a Friday, and work through these steps:

1. In the new tool, schedule everything dated from Monday on.
2. In SocialPilot, delete or unschedule the same posts, and turn off repeat posts and RSS feeds.
3. Open both calendars and compare the first three days, account by account.
4. Post something small from the new tool to each account, so you know the connection works.

RSS feeds and repeat posts are easy to forget, because they run in the background. In Capybaroar, you'd set them up again as [feeds and evergreen posts](/social-media-automation). One difference to plan for is that a post has to go out from Capybaroar once before you can mark it as evergreen (a post that repeats).

## Step 5: Cancel SocialPilot After One Week

It's safest to cancel SocialPilot about a week after the switch, once every account has posted from the new tool. Keep it open with an empty queue until then, so you can go back if something's missing.

::checklist What to check before you cancel SocialPilot
- Every account has posted at least once from the new tool
- Your exports open, and they're saved somewhere the team can reach
- Clients have the new approval link and have used it once
- Repeat posts and RSS feeds are off in SocialPilot
- You've checked your renewal date, so you don't pay for another period
::end

SocialPilot says there are [no contracts](https://www.socialpilot.co/plans) and that you can cancel anytime. The same page says you can pause your subscription, which is a nice safety net if you aren't sure yet.

## SocialPilot vs Capybaroar Pricing

For an agency that needs client approvals, SocialPilot Premium costs $100 a month for 25 accounts. Capybaroar Pro costs $49 for 40 accounts, and Agency costs $99 for 200, all on monthly billing. This table has more of the differences:

::facts socialpilot, capybaroar

Premium has 25 accounts and 6 users. Pro has 40 channels, 15 brands and no limit on people. If you have more than 40 accounts or 15 clients, the plan to compare is Capybaroar's Agency at $99, which also has no limit on brands.

SocialPilot gives you more in some places. Premium includes competitor reports, which we don't have, and reports with your own branding, which start on our Agency plan. You can compare all of ours on the [pricing page](/pricing).

## How to Migrate to SocialPilot from Another Tool

To migrate to SocialPilot, follow the same steps in the other direction: export from your old tool, upload to SocialPilot and clear the old queue. SocialPilot reads CSV files [on Premium and Ultimate](https://www.socialpilot.co/plans), and it lists help with migration on Ultimate and Enterprise. If you have many clients to bring over, ask its sales team what that help includes before you choose a plan. Our [SocialPilot review](/blog/socialpilot-review) covers who it suits best.

::product arrowsterr | While you're setting up each client again, it's a good moment to find out what ChatGPT and Google say about them, since that's a report most clients haven't seen yet.

## Conclusion

Most of a SocialPilot migration is saving your files first and switching the queue on one quiet day. If you run an agency, start with your easiest client, the one with two accounts and a sense of humor. Take them through all five steps, and write down whatever slowed you down. The second client should go faster, and by the third you'll have a routine you can hand to a colleague.

## FAQ

### Will I lose followers or old posts if I leave SocialPilot?
No. Both live on the networks themselves, so changing the tool that posts for you doesn't touch them.

### How long does a SocialPilot migration take?
A single brand with a few accounts can be done in an afternoon. For an agency, moving two or three clients a week keeps it calm.

### Should I tell my clients I'm switching from SocialPilot?
Yes, if they approve posts or receive reports. Send one short message with the new link and the date it starts, and offer to do the first approval together.
