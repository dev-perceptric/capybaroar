---
title: Bulk Scheduling: How to Personalize Posts Across Many Accounts
desc: Bulk scheduling for many accounts with posts that still sound local: a worked example, a spreadsheet formula, a ready CSV and the limits of five tools.
keyword: bulk scheduling
tags: bulk scheduling, multiple accounts, csv
kind: guide
product: arrowsterr
cover: {"type": "repurpose", "from": "text"}
publish: 2027-03-16T20:57:00Z
---
With bulk scheduling, you can book posts for ten accounts in one sitting and still have each one sound as if it was written for the people who follow it. It works when you decide early which parts stay the same and which parts change, then let a spreadsheet do the repetitive bit.

This is for anyone who looks after several branches, client accounts or regional pages. If you've ever pasted the same post ten times and changed the town name by hand, you'll like the next part.

::answer
Write one core message, then list the details that differ for each account, such as the place, a name, the offer and the link. Put those details in a sheet, build each post with a short formula, and give every account its own row. Import the file into your scheduler, read each post once, and fix the two or three that sound odd.

- One row for each account gives you full control over the words.
- Keep different clients or brands on separate rows, so their details can't mix.
::end

## What Is Bulk Scheduling?

[Bulk scheduling](/social-media-terms/bulk-scheduling) means adding many posts to your calendar at once, usually from a file. It saves the most time on posts you can plan ahead: weekly offers, class times, tips and event reminders.

It's a poor fit for anything that depends on the day, such as a reply to news or a photo from this morning. It helps to leave a few slots open each week for those, so the accounts stay steady without feeling automated.

## Which Parts of a Bulk Post Should You Personalize?

The parts to personalize are the ones that belong to a single account: the place, the person, the picture and the link. The news and the tone can stay the same for everyone. Say you run three gyms under one name and you're opening on a public holiday.

| Part of the post | Same for everyone | Different for each gym |
|---|---|---|
| The news | Open on Monday, free class at 10 | |
| Place | | Northgate, Harbor, Old Town |
| Person | | The coach who teaches that class |
| Picture | | A photo of that gym |
| Link | | That gym's booking page |
| Tone | Friendly, short | |

The person and the picture do the most to make a post feel local. A town name in the text is easy to spot as a fill-in, but followers know Coach Maya's face and the blue wall behind her. If you only have time to personalize two things, choose those.

## How to Personalize Bulk Posts with a Spreadsheet Formula

A spreadsheet formula can write most of each post for you by joining your fixed text to the details that change. Make a sheet with one row for each account and a column for each detail:

| A: Gym | B: Coach | C: First line | D: Link |
|---|---|---|---|
| Northgate | Maya | Northgate, we're keeping the lights on this Monday. | example.com/northgate |
| Harbor | Tom | No plans for the holiday, Harbor? | example.com/harbor |
| Old Town | Priya | The market is closed on Monday. We aren't. | example.com/old-town |

In the next column, join the pieces together. The `&` sign glues text to a cell:

::code Formula for the text column, row 2
=C2&" "&B2&" is teaching a free class at 10, and you can bring a friend. Save your spot: "&D2
::end

Drag it down and you have three posts. The first reads: "Northgate, we're keeping the lights on this Monday. Maya is teaching a free class at 10, and you can bring a friend. Save your spot: example.com/northgate"

Notice that column C holds a whole first line, written by hand for each gym. People often decide from the first line whether to keep reading, so it's worth writing that part yourself and letting the formula handle the rest.

## How to Make a CSV File for Bulk Scheduling

To make a file for bulk scheduling, save your spreadsheet as a CSV, which is a plain text version that most tools can read. In Capybaroar, our own scheduler, the three gym posts would look like this:

::code gym-holiday.csv
date,time,channels,text,media url,campaign
2027-03-29,08:30,@northgategym,"Northgate, we're keeping the lights on this Monday. Maya is teaching a free class at 10, and you can bring a friend. Save your spot: example.com/northgate",https://example.com/photos/northgate.jpg,Holiday opening
2027-03-29,09:15,@harborgym,"No plans for the holiday, Harbor? Tom is teaching a free class at 10, and you can bring a friend. Save your spot: example.com/harbor",https://example.com/photos/harbor.jpg,Holiday opening
2027-03-29,08:45,@oldtowngym,"The market is closed on Monday. We aren't. Priya is teaching a free class at 10, and you can bring a friend. Save your spot: example.com/old-town",https://example.com/photos/old-town.jpg,Holiday opening
::end

To import it, open **Bulk** on the calendar, pick **CSV file** and choose your file. Every row shows as **Ready**, **Draft only** or a red problem before anything is saved, so a typo in a date won't reach your followers. The **campaign** column groups all three, and you can see how they did together afterwards.

If a post should go to more than one channel with the same words, list them in one cell: `@northgategym | Northgate Facebook`. When a row is only a little different on one network, import it as a draft, open it, and use **Text for** to give that channel its own version.

::capy composer | One post, a different version for each account | Write the shared text once, then open any channel and change its words without touching the others. | /bulk-scheduling | See bulk scheduling

## Bulk Scheduling Tools: Post Limits Compared

Most of these bulk scheduling tools take between 100 and 500 posts in a file on their paid plans. Each one has its own template, so download a fresh copy before you begin.

| Tool | Posts per file | How you choose accounts |
|---|---|---|
| Capybaroar | Up to 500 rows | A channels column, so one file can cover many accounts |
| [Buffer](https://support.buffer.com/articles/how-to-upload-posts-in-bulk-to-buffer-cTIhl4mv6H) | Up to 100 on paid plans, 10 on Free | One upload for each channel, with text and single pictures |
| [Hootsuite](https://help.hootsuite.com/hc/en-us/articles/204585120-Create-csv-Files-and-Schedule-in-Bulk) | Up to 350 | You pick the accounts when you upload |
| [Metricool](https://help.metricool.com/how-to-schedule-posts-in-batch-with-a-csv-file-3zwxj) | No fixed limit, 50 or fewer suggested | One row for each brand, with a TRUE or FALSE for each network |
| [Publer](https://publer.com/help/en/article/why-can-i-only-upload-5-posts-with-the-csv-file-9ac61y.md) | Up to 500 on Professional, 5 on Free | See its template |

Buffer's way takes more clicks with many accounts, but it's easy to understand, and it suits people whose channels all say different things. Already have a file for Buffer or Hootsuite? Capybaroar's Bulk screen reads both as they are. For the full steps, see [how to bulk schedule from a CSV](/blog/how-to-bulk-schedule-social-posts-from-a-csv).

## How to Avoid Duplicate Posts Across Accounts

To keep posts on several accounts from looking like duplicates, change the time, the picture and a few of the words. Some of your followers will follow two branches, and when both post the same sentence at 9:00, it looks a bit robotic. These habits help:

- **Leave some space.** Give each account its own time, even if it's only 15 minutes apart. Local habits differ anyway.
- **Swap the picture first.** Two posts with different photos feel different, even when half of the text matches.
- **Write three versions of the call to action.** "Save your spot", "Bring a friend" and "Come say hi" can rotate through your rows.
- **Tag with care.** Typing @name in a sheet doesn't always make a link. On LinkedIn, for example, a mention has to be [tied to the exact account](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/little-text-format?view=li-lms-2026-10), or it shows as plain text. Check the first one after it goes live before you use the same tag in thirty rows.

As for reach, the official pages we've read about duplicate content are mostly about reusing other people's work. They don't say your own similar posts on sister accounts get punished, and they don't promise the opposite either. Different photos and first lines are a sensible choice either way.

## How to Check a Bulk Upload Before You Schedule It

Read the whole bulk upload once, slowly, before you schedule it. It's easy to send Harbor's link to Old Town by mistake, and a few minutes of reading catches most slips like that.

::checklist Checklist before you import a bulk file
- Each account's name, link and picture belong together
- Every date has the same format, and the times are in the right time zone
- No cell still shows a formula error or an empty gap where a name should be
- The longest row fits the shortest limit, which is 280 characters on X
- Two or three rows have been read out loud, to hear whether they sound human
::end

If a teammate or a client should check them too, save the batch as drafts first. With [several brands](/brands-and-teams) in one workspace, one row can only go to channels of the same brand, which is a nice safety net against mixing clients.

::product arrowsterr | If each of your branches has its own page on your website, the same local details can help people nearby find that page on Google.

## Conclusion

Bulk scheduling can still sound personal when you write each first line yourself and let a spreadsheet fill in the rest. To try it, pick one message for next week and make three rows for three accounts. Import them as drafts and read them side by side. If you'd be happy to see all three in your own feed, you've got a system, and a fourth account is only one more row.

## FAQ

### Can each account have its own picture in a bulk upload?
Yes, as long as the tool's file has a column for media. Each row carries its own link, and that link has to open the picture itself without a login.

### How far ahead should I bulk schedule posts?
Two to four weeks is a comfortable range for many teams. Prices, staff and opening hours change, and a post from three months ago can be wrong without anyone noticing.

### What happens if one row in a bulk upload has a mistake?
It depends on the tool. Capybaroar shows the problem in red before you import, Metricool skips rows with errors, and Buffer leaves out extra rows without a message, so count your posts afterwards.

### Can AI help me personalize bulk posts?
Yes. Give it your core message and the table of details, and ask for a different first line for each account. Check the names and links yourself, since that's where a small slip would hurt most.
