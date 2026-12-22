---
title: How to Schedule Pinterest Pins in Bulk
desc: How to schedule Pinterest Pins in bulk with Pinterest's free CSV upload or a scheduler. Covers the columns, dates, a sample file and fixes for errors.
keyword: schedule pinterest pins in bulk
tags: pinterest, bulk scheduling, csv
kind: guide
product: arrowsterr
cover: {"type": "channel", "network": "pinterest", "mix": true, "bg": "yolk"}
publish: 2027-01-29T08:11:00Z
---
You can schedule Pinterest Pins in bulk from a single spreadsheet, up to 200 at a time, and Pinterest itself lets you do it for free. The first file takes some patience, because the dates and picture links have to be written in a certain way. After that, each new batch is mostly copying and pasting.

We'll go through Pinterest's own upload first. Then we'll look at when a scheduling tool is easier, and there's a sample file to copy for each.

::answer
On a computer, sign in to your Pinterest business account, open **Settings**, choose **Import content**, and upload a CSV file. Each row is one Pin and needs a title, a public link to the picture and a board name. Add a date in the "Publish date" column to schedule it. One file can hold up to 200 Pins.

- **Times are in UTC,** so convert them from your own time zone.
- **An empty date means now.** Pinterest publishes that Pin right away.
::end

## How to Prepare Pinterest Pins for a Bulk Upload

Before a bulk upload, every Pin needs a title, a board and a picture that's already online. That's because the upload uses a CSV, which is a plain spreadsheet file. It can't hold pictures, so each row has a link to where the picture lives, and that link must be open to everyone. A picture on your own website or shop works well. A link to a private Google Drive folder won't.

It helps to have these ready before you open a spreadsheet:

- Pictures in a 2:3 shape, such as 1000 x 1500 pixels, which is [what Pinterest recommends](https://help.pinterest.com/en/articles/promote-app-install-pins)
- A web address for each picture
- The page each Pin should send people to
- Your board names, copied exactly as they appear on Pinterest

If you make your Pins in Canva or a similar app, putting them on your website first is the slow part. A folder called `pins` with short file names, such as `rye-bread-01.jpg`, will save you some squinting later.

## Pinterest Bulk Upload CSV Template and Columns

A Pinterest CSV file needs a Title, a Media URL and a Pinterest board for every Pin, and video Pins need a Thumbnail too. The other columns are optional.

This list comes from [Pinterest's help page](https://help.pinterest.com/en/business/article/bulk-upload-video-pins) at the time of writing. It's a good idea to check the column names against that page before your first upload, in case one has changed.

| Column | Needed? | What to write |
|---|---|---|
| Title | Yes | Up to 100 characters |
| Media URL | Yes | A public link to the picture or video file |
| Pinterest board | Yes | The board's name. For a section, write Board/Section |
| Thumbnail | Only for video | The cover for the video |
| Description | No | Up to 500 characters in a file |
| Link | No | Where the Pin should take people |
| Publish date | No | For example 2027-03-15T14:00:00 |
| Keywords | No | Words people might search, with commas between them |

It's easy to misspell a board name, and Pinterest won't warn you. It makes a new board with that name, so "Bread recipies" would appear on your profile.

Here's what two rows look like for a made-up bakery:

::code Sample CSV file for a Pinterest bulk upload
Title,Media URL,Pinterest board,Description,Link,Publish date,Keywords
Easy rye bread for beginners,https://www.example.com/pins/rye-bread-01.jpg,Bread recipes,A soft rye loaf you can bake in one afternoon.,https://www.example.com/rye-bread,2027-03-15T14:00:00,"rye bread, easy bread recipe"
How to store fresh bread,https://www.example.com/pins/store-bread-01.jpg,Bread recipes/Tips,Keep a loaf soft for three days with a cotton bag.,https://www.example.com/store-bread,2027-03-17T14:00:00,"bread storage, kitchen tips"
::end

## How to Write the Publish Date for Scheduled Pins

Pinterest accepts a publish date in two forms: a date alone, such as 2027-03-15, or a date with a time, such as 2027-03-15T14:00:00. This is the fiddliest part of the file, so it's worth taking slowly.

If you leave the time off, the Pin goes out at the time of day you uploaded the file. If the date is written any other way, that Pin gives an error and isn't published.

The times are in UTC, a shared world clock. To reach people in New York at 10 a.m. in summer, you'd write 14:00, because New York is four hours behind UTC then. In winter it's five hours, so you'd write 15:00.

::note How to stop Excel and Google Sheets from changing your dates
Excel and Google Sheets like to be helpful and turn your dates into their own style, such as 3/15/2027. Set the date column to plain text before you type in it, then open the finished CSV in a simple text editor to make sure the dates survived.
::end

## How to Upload Pinterest Pins in Bulk

You upload the file from the **Import content** page in your Pinterest settings, and you'll need a computer for it.

1. On a computer, sign in to your business account and click the down arrow at the top right.
2. Open **Settings**, then **Import content**.
3. Next to **Upload .csv or .txt file**, click **Upload** and drop in your file.
4. Wait for the email from Pinterest that says how it went.

For your first try, send a file with two or three rows. That way, if something's wrong, you can fix it in a minute and won't have 200 Pins to tidy up.

### How many Pins can you schedule on Pinterest?

One file can hold up to 200 Pins. For Pins you schedule one by one, [Pinterest's help page](https://help.pinterest.com/en/business/article/schedule-pins) gives a limit of 10 Pins waiting, up to 30 days ahead. It doesn't say whether that covers files too, so if you plan further ahead, test one Pin with a later date first.

## Pinterest Bulk Upload vs a Pinterest Scheduler

Pinterest's own upload is a great fit when Pinterest is all you do. A scheduler starts to earn its price when you want to see the Pins on a calendar, move them around, or post to other networks too.

| | Pinterest's upload | Buffer | Capybaroar |
|---|---|---|---|
| Pins in one file | 200 | 100 on paid plans, 10 on Free | 500 |
| Board named in the file | Yes, and it makes missing ones | Yes, the board must exist | Yes, the board must exist |
| Video from the file | Yes | No | Yes, from a public link |
| Times | UTC | The YYYY-MM-DD HH:mm format | Your workspace's time zone |
| Empty date | Publishes now | Next queue slot | Next queue slot |
| Price | Free | Free plan, or from $5 a month per channel, billed yearly | From $15 a month |

[Buffer's upload](https://support.buffer.com/articles/how-to-upload-posts-in-bulk-to-buffer-cTIhl4mv6H) is a good choice for picture Pins if you already use Buffer. Tailwind is another one to look at if Pinterest is your main channel, since Pinterest is all it does. Our list of [Pinterest schedulers](/blog/pinterest-schedulers) compares more of them.

### How to bulk schedule Pinterest Pins in Capybaroar

Capybaroar's [Pinterest scheduler](/pinterest-pin-scheduler) is ours, so here's a detail you'd want to know. Its own spreadsheet template has no board column, and Pins without a board are saved as drafts for you to finish. To set boards from the file, use Buffer's column names instead, which Capybaroar reads as they are:

::code Sample CSV file for Capybaroar, with board names
Text,Image URL,Posting Time,Board Name,Title,Alt Text,Link
A soft rye loaf you can bake in one afternoon.,https://www.example.com/pins/rye-bread-01.jpg,2027-03-15 10:00,Bread recipes,Easy rye bread for beginners,A sliced rye loaf on a wooden board,https://www.example.com/rye-bread
Keep a loaf soft for three days with a cotton bag.,https://www.example.com/pins/store-bread-01.jpg,,Bread recipes,How to store fresh bread,A loaf inside a cotton bag,https://www.example.com/store-bread
::end

The second row has no posting time, so that Pin takes the next free slot in your queue. Then, in Capybaroar:

1. Open the calendar and click **Bulk**.
2. Choose **CSV file** and pick your spreadsheet.
3. Select your Pinterest channel, since the file doesn't name one.
4. Read down the rows. Each one says **Ready**, or tells you what's missing.
5. Click **Schedule**, or save them all as drafts if someone else should look first.

::capy week | See a month of scheduled Pins on one calendar | Upload the file, then move Pins around on the calendar until the week looks balanced. Each one keeps its board, title and link. | /bulk-scheduling | See bulk scheduling

## Common Pinterest Bulk Upload Errors and Fixes

When a bulk upload goes wrong, look at the dates, the picture links and the board names first. This is what each problem usually looks like:

| What you see | Likely cause | What to try |
|---|---|---|
| A Pin went out straight away | The date cell was empty | Fill in every date before you upload |
| An error on some rows | The date is in another format | Use 2027-03-15 or 2027-03-15T14:00:00 |
| The picture can't be found | The link is private, or opens a page and not the picture file | Open it in a private browser window and see if only the picture shows |
| A new, odd-looking board | A typo in the board name | Move the Pins, delete the board and copy the name next time |

::product arrowsterr | Pins send people to your pages, and it helps to know which topics people also search for on Google and in ChatGPT before you make the next 50.

## Conclusion

You can schedule Pinterest Pins in bulk for free with one CSV file, as long as each row has a title, a public picture link, a board name and a date Pinterest can read.
Five Pins make a good first batch. Choose pictures that are already on your website and give each one a title someone might search for. Set them for [10 a.m. on weekdays](/blog/time-to-post-on-pinterest), upload the file, and wait for that friendly email. Once five have worked, the next fifty are the same steps with more rows, and you'll have earned a quiet month.

## FAQ

### Do I need a business account to bulk upload Pins to Pinterest?
Yes, Pinterest's bulk upload is for business accounts, and you'll need a computer for it. The phone app doesn't have this option.

### Can I bulk upload video Pins to Pinterest?
Yes. Add a link to the video and fill in the Thumbnail column. Videos can be from 4 seconds to 5 minutes long, according to [Pinterest's specs](https://help.pinterest.com/en/article/review-pin-specs).

### Can I edit scheduled Pinterest Pins?
Yes. Pinterest lets you change the date, title, board, description and link. To swap the picture, delete the Pin and make a new one.

### Is it bad to post a lot of Pinterest Pins at once?
Pinterest doesn't publish a rule about it that we could find. Spreading Pins across the month gives each one some room, and you'll see more clearly which ones people like.
