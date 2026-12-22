---
title: How to Bulk Schedule Social Posts from a CSV
desc: How to bulk schedule social posts from a CSV: lay out the file, upload a month at once and fix the most common row errors. Includes a sample file to copy.
keyword: bulk schedule social posts from csv
tags: bulk scheduling, csv, how to schedule
kind: guide
product: arrowsterr
cover: {"type": "calendar", "networks": ["tiktok", "instagram", "youtube", "x"], "mix": true}
publish: 2027-01-04T07:39:00Z
---
You can bulk schedule social posts from a CSV and fill your calendar for a month, as long as the file is laid out the way your scheduling tool expects. The layout is the fussy bit, so we'll spend most of our time there and help you get through the upload with as few errors as possible.

A CSV is a plain text file that holds a spreadsheet. Any spreadsheet app can make one, and each row becomes one post.

::answer
To bulk schedule posts from a CSV, download your scheduling tool's template and fill in one row per post with the date, time, channel and text. Save it as a CSV and upload it, then look through the preview before you confirm.

- Use the template's exact column names, because most tools match them word for word.
- Write dates one way throughout, such as 2027-02-15.
- Test with three rows before you upload a full month.
::end

## CSV Upload Limits and Rules by Social Media Tool

Every social media scheduler has its own CSV template and limits, so a file made for one often won't load in another. These are the rules at the time of writing, from each tool's own help pages.

| Tool | Posts per file | Good to know |
|---|---|---|
| [Buffer](https://support.buffer.com/articles/how-to-upload-posts-in-bulk-to-buffer-cTIhl4mv6H) | 100 on paid plans, 10 on Free | One file per channel. Text and single pictures only |
| [Hootsuite](https://help.hootsuite.com/hc/en-us/articles/204585120-Create-csv-Files-and-Schedule-in-Bulk) | 350 | Times must end in 0 or 5 and be at least 20 minutes ahead |
| [Metricool](https://help.metricool.com/how-to-schedule-posts-in-batch-with-a-csv-file-3zwxj) | About 50 recommended | Each network has its own column, marked TRUE or FALSE |
| [Publer](https://publer.com/help/en/article/why-can-i-only-upload-5-posts-with-the-csv-file-9ac61y.md) | 500 on paid plans, 5 on Free | Keep every column, even the empty ones |
| [Pinterest](https://help.pinterest.com/en/business/article/bulk-upload-video-pins) | 200 images or videos | Business account, on a computer. Times are in UTC |
| Capybaroar | 500 | One file covers all your channels |

Capybaroar is our own tool, and it's the one we'll use for the steps below. The advice on dates and links works anywhere.

## CSV Template for Social Media Posts

A CSV for social media posts has a header row with the column names, then one row for each post. Here's a small file with three posts in Capybaroar's columns. You can copy it into a text editor and save it with a name ending in .csv, or press **Template** in the app to download a blank one.

::code sample-posts.csv
date,time,channels,text,media url,first comment,campaign
2027-02-15,09:30,LinkedIn | X,"Our winter menu is here, and the soup is back.",,,Winter menu
2027-02-16,12:00,Instagram,"Three ways to keep bread fresh for longer.",https://example.com/bread.jpg,Which one do you use?,Winter menu
2027-02-18,17:00,Facebook,"We're open until 8 tonight. Come and say hello.",,,
::end

Text that contains a comma has to sit inside double quotes. Spreadsheet apps add those for you when you save as CSV, so you only need to think about it if you're typing the file by hand.

## What to Put in Each CSV Column

Each row in the CSV needs a date, a time, a channel and the text, and you can add a picture, a first comment or a campaign when the post calls for it.

1. **date** and **time.** Write the date like 2027-02-15 and the time like 09:30 or 2:30 PM. Both use your workspace's time zone, which you'll find in **Settings** under **General**.
2. **channels.** Use the name you see on your Channels screen, an @handle, or a network name. Put a bar between two or more. Writing LinkedIn picks every channel you have on that network, so use the exact name if you have two.
3. **text.** The post itself. For a thread, put three dashes on their own line where the next part begins.
4. **media url.** A public link to one picture, video or PDF. Instagram always needs one.
5. **first comment** and **campaign.** Both optional. The first comment works on LinkedIn, Facebook and Instagram, and a new campaign name creates that campaign for you.

There's also an optional **title** column for the networks that use one, such as YouTube and Pinterest.

::note How to check a picture link for your CSV
The link has to open the file itself, for anyone, without signing in. A quick way to check is to paste it into a private browser window. If you see only the picture, it'll work. If you see a page around the picture or a login screen, it probably won't.
::end

## How to Turn Your Posts into a CSV with AI

Claude or ChatGPT can turn a list of posts into CSV rows for you, as long as you check the dates afterwards. That helps when your posts live in a document or a chat with a colleague, because copying them into cells is the dull part.

::prompt Prompt to turn your posts into CSV rows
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

## How to Upload a CSV and Bulk Schedule the Posts

To bulk schedule the posts, upload the CSV, check every row in the preview and confirm. In Capybaroar it goes like this:

1. Open **Calendar**, press **Bulk**, and pick **CSV file**.
2. Drop your file in, or press **Choose file**. Nothing is saved yet, so it's safe to look around.
3. Read down the list. Every row says **Ready**, says **Draft only**, or shows its problem in red.
4. Fix any red rows in your spreadsheet, save it again, and press **Choose another file**.
5. Press **Schedule** to book the rows that are ready, or save them all as drafts if you'd like to see them on the calendar first.

**Draft only** means the words are fine but the network needs a setting that has no column, such as the board for a Pinterest Pin. Save the row as a draft, then open it and add what's missing.

::capy week | Posts from your CSV on a calendar | Upload up to 500 rows, see each one checked before it's saved, then drag posts around until the month looks right. | /bulk-scheduling | See bulk scheduling

## Common CSV Upload Errors and How to Fix Them

The usual cause of a CSV upload error is a date, a channel name or a picture link that the tool can't use. It's normal to get a few red rows the first time, and each one usually takes a moment to put right.

| What you see | What to do |
|---|---|
| The time is in the past | Check the year first. In January, it's easy to type last year's |
| No channel with that name | Copy the name from your Channels screen, spaces included |
| Channels from two brands in one row | Split it into two rows, one for each brand |
| The text is too long | Shorten it, or give the short networks a row of their own |
| Instagram needs a picture or video | Add a public link in the media url column |
| Dates changed by themselves | Your spreadsheet app reformatted them. Set the column to year, month, day and save again |

That last one comes up in Excel in particular. Hootsuite's help page warns that it can shorten years to two digits, and Buffer suggests Google Sheets because it handles dates more reliably. If you'd like to plan in Sheets from the start, here's how to build a [planner with a tab ready for upload](/blog/google-sheets-social-media-planner).

## Can You Use a Buffer or Hootsuite CSV in Capybaroar?

Yes, you can use a CSV made for Buffer or Hootsuite in Capybaroar without changing it. Capybaroar's bulk screen reads both templates as they are, and you choose the channels on screen because neither file names them. Posts that have already gone out are skipped. If you're moving everything over, we wrote a separate walkthrough on [switching from Buffer](/blog/how-to-migrate-from-buffer-to-capybaroar).

::product arrowsterr | If you've run out of things to put in the text column, a list of questions people ask Google and ChatGPT about your field will fill quite a few rows.

## Conclusion

Bulk scheduling social posts from a CSV goes smoothly when the file matches your tool's template and you try a few rows first.

Before you load the whole month, upload three posts with dates a week or two away. You'll find out whether your dates and links are right while there are only three rows to fix. When all three say **Ready**, add the rest. [Bulk upload is on every Capybaroar plan](/pricing) and in the 14-day trial, so you can try it with your own posts and see the month fill up.

## FAQ

### Can I schedule videos from a CSV?
In Capybaroar, yes, with a public link to the video in the media url column. Buffer's bulk upload doesn't take video or carousels, so check your own tool's rules first.

### Can one CSV row go to several social networks?
It can in Capybaroar, where you list the channels with a bar between them. In tools that use one file per channel, such as Buffer, you'll need a file for each.

### Does every post in the CSV need a time?
In Capybaroar's file, yes. Buffer lets you leave the time blank, and the post takes the next slot in your queue.

### Can I bulk schedule carousels from a CSV?
In Capybaroar's file, a row takes one picture or video. For a carousel, save the row as a draft and add the other pictures in the editor.
