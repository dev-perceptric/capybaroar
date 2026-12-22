---
title: How to Import Posts Into a Social Media Calendar: 5 Methods
desc: Move the posts you already have into your social media calendar. Five ways, with steps: a CSV, an old scheduler's file, a folder of photos, a blog feed and AI.
keyword: import posts into a social media calendar
tags: calendar, bulk scheduling, csv, import
kind: tutorial
product: arrowsterr
cover: {"type": "repurpose", "from": "text", "bg": "yolk"}
heroAlt: One piece of content turned into four posts for different networks
publish: 2027-03-07T18:30:00Z
---
You can move the posts you already have into a calendar without typing a single one again. It works for posts in a spreadsheet, an old scheduler, a folder of photos or a long chat with a colleague.

There are five ways to do it, and the best one depends on where your posts are sitting today. We'll use our own calendar, Capybaroar, for the steps. The preparation and the checks at the end work in any tool.

::answer
To import posts into a social media calendar, match the method to where your posts are. Use a CSV file for a spreadsheet, your old scheduler's upload file if you have one, a bulk media upload for photos and videos, an RSS feed for blog articles, or a connected AI app for rough notes.

- Import everything as drafts the first time, so nothing goes out by surprise.
- Start with a few posts, check them on the calendar, then bring in the rest.
::end

## Which method fits what you have

| Where your posts are now | Use this | How much at once in Capybaroar |
|---|---|---|
| A spreadsheet | 1. A CSV file | 500 rows |
| A file made for Buffer or Hootsuite | 2. The same file, as it is | 500 rows |
| A folder of photos and videos | 3. Bulk media upload | 100 files, one post each |
| Your blog | 4. An RSS feed | Up to 3 new articles each time it's read |
| A document, notes or a chat | 5. An AI app connected to your calendar | As many as you'd like to check |

## Tidy your posts before you move them

A few minutes here can save you a lot of fixing later, because every mistake in the source gets copied along with the good parts.

- **Take out posts with a date in the past.** They'll either be refused or land in the wrong week.
- **Open a few links.** Old sales pages and event forms are easy to miss when you've stopped reading them.
- **Decide on one time zone.** Your old tool and your new one may use different settings, and that's the usual reason a 9:00 post shows up at 14:00.
- **Split brands apart.** If you look after two clients, give each one its own file.

## Method 1: Import a CSV file

A CSV is a plain text file that holds a spreadsheet, with one row for each post. Most schedulers can read one, though each has its own column names and limits. [Buffer](https://support.buffer.com/articles/how-to-upload-posts-in-bulk-to-buffer-cTIhl4mv6H), for example, takes up to 100 posts per channel on paid plans, and [Metricool](https://help.metricool.com/how-to-schedule-posts-in-batch-with-a-csv-file-3zwxj) recommends about 50 per file.

In Capybaroar:

1. Open **Calendar**, press **Bulk** and pick **CSV file**.
2. Press **Template** to download a blank file, then copy your posts into its columns. You need a date, a time and the channels, plus some text or a link to a picture.
3. Upload it with **Choose file** and read down the list. Each row says **Ready** or **Draft only**, or shows its problem in red.
4. Press the button that saves the rows as drafts, or schedule them if you've already checked every word.

**Draft only** usually means the network needs a setting that has no column, such as the board for a Pinterest Pin. You can add it once the draft is on your calendar. For dates, picture links and the most common red rows, see our full guide to [scheduling posts from a CSV](/blog/how-to-bulk-schedule-social-posts-from-a-csv).

## Method 2: Bring a file from your old scheduler

If you've ever filled in Buffer's bulk upload template or Hootsuite's Bulk Composer file, hang on to it. Capybaroar's bulk screen reads both of them as they are, so you don't have to rename a single column.

1. Press **Bulk**, pick **CSV file** and choose the Buffer or Hootsuite file.
2. Pick the channels on screen, because neither file says which ones the posts belong to.
3. Check the rows. Posts that have already gone out are skipped for you.
4. Save them.

In Buffer's file, a row with an empty posting time takes the next free slot in your queue. Later and Sprout Social don't have an importer here, so with those you'd copy your posts into the CSV template from method 1. We have separate walkthroughs for moving from [Buffer](/blog/how-to-migrate-from-buffer-to-capybaroar) and from [Hootsuite](/blog/how-to-migrate-from-hootsuite-to-capybaroar).

## Method 3: Turn a folder of photos into posts

This one suits shops, restaurants, photographers and anyone else whose posts begin with a picture. Every file becomes its own post.

1. Press **Bulk** and pick **Pictures and videos**.
2. Drop in up to 100 files, then choose your **Channels**.
3. Under **When**, pick **Queue** to use your posting times, or **One a day** to spread them out.
4. Write a caption for each one. If you'd like a first version, **Write captions** drafts them for 4 credits a file, and a line in **Notes for Claude** ("we're a flower shop, keep it short") makes them sound more like you.

PDFs don't work here, so add LinkedIn document posts one at a time in the editor.

::capy week | See where everything landed | Import a file, a folder or a feed, then look at the whole week and drag posts apart where two similar ones ended up side by side. | /bulk-scheduling | See bulk scheduling

## Method 4: Connect your blog with an RSS feed

An RSS feed is a page your website keeps for other apps, listing your newest articles. Your calendar can read it and turn each new article into a post, so this import keeps going by itself.

1. Find your feed's address. Many blogs have one switched on. In Webflow you [turn it on in the settings](https://help.webflow.com/hc/en-us/articles/33961360200723-Set-up-an-RSS-feed) of the collection page.
2. In Capybaroar, open **Channels**, then the **Feeds** tab, and press **Add feed**.
3. Paste the address, choose the brand and channels, and write a short template such as `New on the blog: {title} {link}`.
4. Under **New items**, choose **Drafts** for the first week. Once you like what comes out, switch to **Add to queue**.

It reads the feed every 30 minutes. When you add one, it takes only the newest article, so your whole archive won't pour into next week. Feeds can't fill Instagram, TikTok, YouTube or Pinterest, because those networks need a picture or a video.

## Method 5: Ask an AI app to place your notes

Rough notes are the hardest thing to import by hand, and AI is patient with them. Claude and ChatGPT can both connect to Capybaroar through MCP, which is a standard way for AI apps to use other tools. In Claude, you add it under **Settings**, then **Connectors**, and [our MCP page](/mcp) shows the address to paste.

::prompt Put my notes on the calendar
Here are notes for posts we want to publish in [month].

First, list my channels in Capybaroar and tell me which ones these notes suit. Then turn each note into one post and save them all as drafts, spread over [days of the week] at [time].

Rules:
- Keep my wording where it's good, and fix only spelling and length.
- Don't add facts, prices or links I haven't given you.
- If a note is too thin for a post, put it in a list for me and don't fill the gaps yourself.

My notes:
[paste them here]
::end

Saving as drafts matters most with this method. The AI may read a note differently from how you meant it, and a draft gives you a calm moment to catch that.

## Check the calendar after any import

::checklist Five minutes after the import
- The number of new posts matches the number of rows or files
- The first and last posts sit on the right day, at the right hour
- One post from each network looks right in the preview
- Pictures are attached, and to the right posts
- Links open the page you meant
- No two posts about the same thing are next to each other
::end

::product arrowsterr | If the blog feed in method 4 has been a little empty lately, this is where you'd find topics people search for and get help writing the articles.

## Bring one week in first

Choose the next seven days of posts and import only those, as drafts. If the times and pictures are right, the rest of the month will take you a few minutes. If something is off, you've got seven posts to fix. You can do the whole trial run in Capybaroar's 14-day trial, without a card, and see your old posts settle into their [new calendar](/social-media-calendar).

## FAQ

### Can I import posts that are already published?
In most schedulers, importing is for posts that still have to go out. Capybaroar skips published rows in Buffer and Hootsuite files. If you'd like to reuse an old post, give it a new date and bring it in as a fresh one.

### Will my likes and comments come along?
No. A CSV file carries the text, times and links of a post. The likes and comments stay with the original post on its network.

### Can I import carousels?
In a Capybaroar CSV, each row takes one picture or video. For a carousel, save the row as a draft, open it, and add the other pictures in the editor.

### What happens if I import the same file twice?
Expect duplicates, since each row makes a new post. It helps to rename a file once it's in, for example by adding "imported" to the end.
