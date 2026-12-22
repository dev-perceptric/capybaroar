---
title: How to Make a Google Sheets Social Media Planner in 5 Steps
desc: Make a Google Sheets social media planner with dropdowns, a character counter and a view for each teammate, then send the finished rows to your scheduler.
keyword: google sheets social media planner
tags: google sheets, planning, templates
kind: tutorial
product: arrowsterr
cover: {"type": "calendar", "networks": ["instagram", "facebook", "linkedin", "youtube"], "mix": true, "bg": "yolk"}
publish: 2027-01-18T17:39:00Z
---
A Google Sheets social media planner can hold your whole posting plan and send the finished posts to a scheduler without any retyping. It's free, many people already know how to use Sheets, and your teammates can open it from a link.

You'll need about half an hour and a blank sheet. We'll set up the columns so a scheduling tool can read them, which saves you from rebuilding the sheet later.

::answer
To turn Google Sheets into a social media planner, make one row per post with columns for date, time, channels, text and status. Add dropdowns under **Data**, then **Data validation**, so everyone uses the same words. Count characters with the LEN formula, save a filter view for each person, and send finished rows to your scheduler as a CSV file. Sheets can plan your posts, but it can't publish them by itself.
::end

## Step 1: Set Up Your Social Media Planner Template

Your planner template is one tab with ten columns and one row for each post. Open a blank sheet, name the first tab **Plan**, and type these headings in row 1. The first seven are the names Capybaroar reads from a file, and the last three are for you and your team.

| Column | Heading | What goes in it |
|---|---|---|
| A | date | 2027-02-15 |
| B | time | 09:30 |
| C | channels | LinkedIn, or several with a bar between them |
| D | text | The post itself |
| E | media url | A public link to one picture or video |
| F | first comment | Optional, for LinkedIn, Facebook and Instagram |
| G | campaign | Winter menu, New shop, and so on |
| H | status | Idea, Writing, Check, Ready or Posted |
| I | owner | One name |
| J | length | Leave it empty for now |

Write dates as year, month, day. It looks a little stiff, but a date like 03/04 means March to some people and April to others, and this way nobody can misread it.

It's best to keep the channels column even if you're only on one network, because the file you'll make in step 5 needs it.

## Step 2: Add Dropdowns in Google Sheets

Dropdowns in the status and owner columns make sure everyone uses the same words. Without them, one person writes "ready", another writes "done", and your filters stop working. These are the steps in [Google's help page](https://support.google.com/docs/answer/186103?hl=en&co=GENIE.Platform%3DDesktop), on a computer:

1. Select the cells under **status**.
2. Click **Data**, then **Data validation**, then **Add rule**.
3. Choose a dropdown and type your options: Idea, Writing, Check, Ready, Posted.
4. Save it, then do the same for **owner** with your teammates' names.

By default, Sheets rejects anything that isn't on the list. If you'd rather allow the odd exception, open the advanced options and choose to show a warning instead.

## Step 3: Count Post Characters in Google Sheets

The LEN formula counts the characters in a post, so you'll see right away if it's too long for a network. Put this in cell J2 and copy it down the column:

::code Character counter for column J
=LEN(D2)
::end

These are the limits you'll probably use most, taken from what Capybaroar, our own scheduler, checks before it schedules a post:

| Network | Characters |
|---|---|
| X | 280 |
| Bluesky | 300 |
| Threads | 500 |
| Instagram | 2,200 |
| LinkedIn | 3,000 |

If one row goes to several networks, write for the shortest one, or give each network its own row. Separate rows take longer, but your LinkedIn post won't have to squeeze into a Bluesky-sized box.

LEN counts every character in the cell. X counts any link as 23 characters, so a post with a long link has more room than the sheet suggests.

## Step 4: Create Filter Views in Google Sheets

Filter views let each person see only the rows they need, without changing the planner for anyone else. They help most once the sheet gets long, because 80 rows are hard to read at once.

1. Click **Data**, then **Create filter view**.
2. Filter **status** to Ready, or **owner** to your name.
3. Click **Save view**, give it a clear name, and save.

[Google explains the difference well](https://support.google.com/docs/answer/3540681?hl=en&co=GENIE.Platform%3DDesktop): a filter view changes only your own screen, while a normal filter changes what everyone sees. People need edit access to save a view.

Most small teams do well with a view for posts that need checking and another for each writer.

## Step 5: Export Google Sheets to a Social Media Scheduler

To send your planner to a scheduler, put the finished rows on their own tab and download it as a CSV file, a plain spreadsheet file most schedulers can read. First make a second tab called **Upload**, copy the first seven headings into row 1, and put this in cell A2:

::code Pull only the finished posts into the Upload tab
=FILTER(Plan!A2:G, Plan!H2:H="Ready")
::end

It copies every row marked Ready and skips the rest. If the dates come through as plain numbers, format column A as a date again, in the year, month, day style.

Then download that tab as a CSV file. In Capybaroar, the upload goes like this:

1. Open **Calendar**, press **Bulk**, and pick **CSV file**.
2. Press **Choose file** and select your download. Each row shows as **Ready** or **Draft only**, or tells you what to fix.
3. Press **Schedule**, or save the rows as drafts and look them over on the calendar first.
4. Go back to your sheet and change those rows to Posted, so you don't upload them twice.

One file can hold up to 500 rows. If a row won't go through, our guide to [scheduling posts from a CSV](/blog/how-to-bulk-schedule-social-posts-from-a-csv) lists the usual reasons.

::capy week | Your planner rows on a calendar | Upload the sheet you already keep. Capybaroar checks each row, then shows your posts on their days, where you can drag them around and preview each network. | /bulk-scheduling | See bulk scheduling

::product arrowsterr | If you add a tab for blog articles next to your posts, this is a good place to find topics people already search for.

## What a Google Sheets Social Media Planner Can't Do

A planner in Google Sheets won't show you how a post will look on a phone, warn you that a picture is the wrong shape, or tell you when a post fails. Approvals are also hard to track, because anyone with edit access can change a row after it was approved.

Plenty of people plan happily in Sheets for years and only use a scheduler for the last step. If you spend most of your time in the scheduler's calendar, you can [plan your posts there](/social-media-calendar) from the start. Our [content calendar guide and template](/blog/social-media-content-calendar-template-and-guide) can help you decide.

## Conclusion

A Google Sheets social media planner needs clear columns, a few dropdowns, a length counter and a tab for the posts that are ready to upload. To try yours, add three posts for next week and take them through all five steps once. The first time will feel a bit fiddly, mostly because of the file. By the second week it's a five-minute job, and you'll have a planner that fits you because you built it.

## FAQ

### Can Google Sheets post to social media by itself?
No. Sheets holds the plan, and you need a scheduling tool or some automation to publish it. A CSV upload is the simplest link between the two.

### Can I add pictures to a Google Sheets planner?
Yes, as links. Scheduling tools need a public link that leads straight to the file, so a picture placed inside a cell won't travel with the CSV.

### Is Google Sheets or Excel better for a social media planner?
Both work. Buffer's help page says Google Sheets is more reliable for dates in its uploads, so Sheets is the safer choice if you plan to use a CSV.

### How do I plan social media for several clients in Google Sheets?
Give each client their own tab with the same headings, plus an Upload tab for each. In Capybaroar, one row can only hold channels from a single brand, so keeping clients apart saves trouble later.
