---
title: How to Bulk Schedule Social Posts From a CSV
desc: Lay out a CSV file your scheduler can read, upload a month of social posts at once, and fix the row errors that come up most. Includes a sample file to copy.
keyword: bulk schedule social posts from csv
tags: bulk scheduling, csv, how to schedule
kind: guide
product: arrowsterr
cover: {"type": "calendar", "networks": ["tiktok", "instagram", "youtube", "x"], "mix": true}
heroAlt: A week on a calendar with posts for TikTok, Instagram, YouTube and X
publish: 2027-01-04T07:39:00Z
---
One spreadsheet can fill your calendar for a month, as long as it's laid out the way your scheduling tool expects. The layout is the fussy bit, so we'll spend most of our time there and get you through the upload without a screen full of red.

A CSV is a plain text file that holds a spreadsheet. Any spreadsheet app can make one, and each row becomes one post.

::answer
To bulk schedule posts from a CSV, download your scheduling tool's template and fill in one row per post with the date, time, channel and text. Save it as a CSV and upload it, then look through the preview before you confirm.

- Use the template's exact column names, because most tools match them word for word.
- Write dates one way throughout, such as 2027-02-15.
- Test with three rows before you upload a full month.
::end

## Check your tool's rules first

Every scheduler has its own template, and a file made for one often won't load in another. These are the rules at the time of writing, from each tool's own help pages.

| Tool | Posts per file | Good to know |
|---|---|---|
| [Buffer](https://support.buffer.com/articles/how-to-upload-posts-in-bulk-to-buffer-cTIhl4mv6H) | 100 on paid plans, 10 on Free | One file per channel. Text and single pictures only |
| [Hootsuite](https://help.hootsuite.com/hc/en-us/articles/204585120-Create-csv-Files-and-Schedule-in-Bulk) | 350 | Times must end in 0 or 5 and be at least 20 minutes ahead |
| [Metricool](https://help.metricool.com/how-to-schedule-posts-in-batch-with-a-csv-file-3zwxj) | About 50 recommended | Each network has its own column, marked TRUE or FALSE |
| [Publer](https://publer.com/help/en/article/why-can-i-only-upload-5-posts-with-the-csv-file-9ac61y.md) | 500 on paid plans, 5 on Free | Keep every column, even the empty ones |
| [Pinterest](https://help.pinterest.com/en/business/article/bulk-upload-video-pins) | 200 images or videos | Business account, on a computer. Times are in UTC |
| Capybaroar | 500 | One file covers all your channels |

Capybaroar is our own tool, and it's the one we'll use for the steps below. The advice on dates and links works anywhere.

## What the file looks like

Here's a small file with three posts in Capybaroar's columns. You can copy it into a text editor and save it with a name ending in .csv, or press **Template** in the app to download a blank one.

::code sample-posts.csv
date,time,channels,text,media url,first comment,campaign
2027-02-15,09:30,LinkedIn | X,"Our winter menu is here, and the soup is back.",,,Winter menu
2027-02-16,12:00,Instagram,"Three ways to keep bread fresh for longer.",https://example.com/bread.jpg,Which one do you use?,Winter menu
2027-02-18,17:00,Facebook,"We're open until 8 tonight. Come and say hello.",,,
::end

Text that contains a comma has to sit inside double quotes. Spreadsheet apps add those for you when you save as CSV, so you only need to think about it if you're typing the file by hand.

## Fill in each column

1. **date** and **time.** Write the date like 2027-02-15 and the time like 09:30 or 2:30 PM. Both use your workspace's time zone, which you'll find in **Settings** under **General**.
2. **channels.** Use the name you see on your Channels screen, an @handle, or a network name. Put a bar between two or more. Writing LinkedIn picks every channel you have on that network, so use the exact name if you have two.
3. **text.** The post itself. For a thread, put three dashes on their own line where the next part begins.
4. **media url.** A public link to one picture, video or PDF. Instagram always needs one.
5. **first comment** and **campaign.** Both optional. The first comment works on LinkedIn, Facebook and Instagram, and a new campaign name creates that campaign for you.

There's also an optional **title** column for the networks that use one, such as YouTube and Pinterest.

::note About picture links
The link has to open the file itself, for anyone, without signing in. A quick way to check is to paste it into a private browser window. If you see only the picture, it'll work. If you see a page around the picture or a login screen, it probably won't.
::end

## Turn rough notes into rows

If your posts live in a document or a chat with a colleague, copying them into cells is the dull part. Claude or ChatGPT can do it, as long as you check the dates afterwards.

::prompt Turn my posts into CSV rows
Turn the posts below into a CSV with exactly these columns, in this order: date,time,channels,text,media url,first comment,campaign

Rules:
- Dates as YYYY-MM-DD and times as HH:MM, 24-hour clock.
- Start on [date] and post on [days] at [time], one post per slot.
- Channels for every row: [channel names, with | between them].
- Put every text in double quotes. If a text has a double quote inside it, write it twice.
- Leave a cell empty when I haven't given you something. Don't invent links, offers or facts.
- Don't change my wording. If a text is over [number] characters, tell me after the CSV.

My posts:
[paste them here]
::end

## Upload it and check the rows

1. Open **Calendar** in Capybaroar, press **Bulk**, and pick **CSV file**.
2. Drop your file in, or press **Choose file**. Nothing is saved yet, so it's safe to look around.
3. Read down the list. Every row says **Ready**, says **Draft only**, or shows its problem in red.
4. Fix any red rows in your spreadsheet, save it again, and press **Choose another file**.
5. Press **Schedule** to book the rows that are ready, or save them all as drafts if you'd like to see them on the calendar first.

**Draft only** means the words are fine but the network needs a setting that has no column, such as the board for a Pinterest Pin. Save the row as a draft, then open it and add what's missing.

::capy week | Your spreadsheet, on a calendar | Upload up to 500 rows, see each one checked before it's saved, then drag posts around until the month looks right. | /bulk-scheduling | See bulk scheduling

## Fix the errors that come up most

Almost everyone gets a few red rows the first time. These are the usual causes, and each takes a moment to put right.

| What you see | What to do |
|---|---|
| The time is in the past | Check the year first. In January, it's easy to type last year's |
| No channel with that name | Copy the name from your Channels screen, spaces included |
| Channels from two brands in one row | Split it into two rows, one for each brand |
| The text is too long | Shorten it, or give the short networks a row of their own |
| Instagram needs a picture or video | Add a public link in the media url column |
| Dates changed by themselves | Your spreadsheet app reformatted them. Set the column to year, month, day and save again |

That last one catches people using Excel in particular. Hootsuite's help page warns that it can shorten years to two digits, and Buffer suggests Google Sheets because it handles dates more reliably. If you'd like to plan in Sheets from the start, here's how to build a [planner with a tab ready for upload](/blog/google-sheets-social-media-planner).

## Already have a file from Buffer or Hootsuite?

You can keep it. Capybaroar's bulk screen reads Buffer's upload template and Hootsuite's bulk file as they are, and you choose the channels on screen because neither file names them. Posts that have already gone out are skipped. If you're moving everything over, we wrote a separate walkthrough on [switching from Buffer](/blog/how-to-migrate-from-buffer-to-capybaroar).

::product arrowsterr | If you've run out of things to put in the text column, a list of questions people ask Google and ChatGPT about your field will fill quite a few rows.

## Test it with three rows

Before you load the whole month, upload three posts with dates a week or two away. You'll find out whether your dates and links are right while there are only three rows to fix. When all three say **Ready**, add the rest. [Bulk upload is on every Capybaroar plan](/pricing) and in the 14-day trial, so you can try it with your own posts and see the month fill up.

## FAQ

### Can I schedule videos from a CSV?
In Capybaroar, yes, with a public link to the video in the media url column. Buffer's bulk upload doesn't take video or carousels, so check your own tool's rules first.

### Can one row go to several networks?
It can in Capybaroar, where you list the channels with a bar between them. In tools that use one file per channel, such as Buffer, you'll need a file for each.

### Do I have to choose a time for every post?
In Capybaroar's file, yes. Buffer lets you leave the time blank, and the post takes the next slot in your queue.

### Can I bulk schedule carousels from a CSV?
In Capybaroar's file, a row takes one picture or video. For a carousel, save the row as a draft and add the other pictures in the editor.
