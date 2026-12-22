---
title: How to Download LinkedIn Posts: 3 Ways to Save Your Content
desc: How to download LinkedIn posts into one file, add their numbers, save the images and PDFs, and sort it all into a content library you can reuse.
keyword: download linkedin posts
tags: linkedin, content library, export, repurposing
kind: tutorial
product: arrowsterr
cover: {"type": "library", "network": "linkedin"}
publish: 2027-01-31T11:02:00Z
---
You can download LinkedIn posts you've written, and with about an hour of light work you'll have them in one sheet, sorted by topic and ready to use again. We'll start with three ways to get them out, then turn the file into a library you'll want to open.

This helps most on the days when you have to post and nothing comes to mind. You've already explained your best ideas once. Many of your followers will have missed them or forgotten them, so there's no harm in saying them again in fresh words.

::answer
To download your LinkedIn posts, open **Settings & Privacy** on a computer, choose **Data Privacy**, click **Download your data** and pick **Shares**. LinkedIn emails you a file with your posts, their dates and their links.

- **For the numbers behind each post:** export the Post performance table in your analytics.
- **For pictures and documents:** save your best posts by hand, because LinkedIn's description of the file doesn't mention them.
::end

## 3 Ways to Download LinkedIn Posts

You can download LinkedIn posts by requesting your data, exporting your analytics or saving each post by hand. Here's what each way gives you:

| Way | What you get | Good for | Time |
|---|---|---|---|
| 1. Download your data | The posts you've shared, with dates and links | A full record of your words | A few clicks, then up to a couple of days' wait |
| 2. Export your analytics | Results for each post you've loaded | Finding out which posts to reuse | A few minutes |
| 3. Save by hand | The post with its picture or PDF | Your 10 or 20 best posts | A minute or two for each |

They work well together. The first tells you what you said, the second tells you what worked, and the third keeps the pictures.

## Way 1: Download All Your LinkedIn Posts in One File

To download all your LinkedIn posts at once, ask for the **Shares** file in your LinkedIn settings on a computer. The steps are from [LinkedIn's help page](https://www.linkedin.com/help/linkedin/answer/a1339364) and match the site at the time of writing.

1. Click the **Me** icon at the top, then **Settings & Privacy**.
2. Choose **Data Privacy** in the left menu.
3. Under "How LinkedIn uses your data", click **Download your data**.
4. Pick **Shares**. That's LinkedIn's name for your posts and reposts, and it's easy to scroll past when you're looking for the word "posts".
5. Request the archive and watch for an email.

LinkedIn gives a few different waiting times on that page, so allow a day or two. Once the file is ready you have 72 hours to download it. If you miss that, you can ask again.

::note Posts from a LinkedIn company Page aren't in this file
The download is about you as a member. For posts you published as a company Page, use the Page export in the next section.
::end

## Way 2: Export LinkedIn Post Analytics to a Spreadsheet

To see how each post did, export the **Post performance** table from your LinkedIn analytics. A list of 200 posts is hard to use until you know which ones people liked. For your own profile:

1. Click the **Me** icon, select your profile card, scroll to **Analytics** and click **Show all**.
2. Find the **Post performance** table, which is [only on a computer](https://www.linkedin.com/help/linkedin/answer/a704175).
3. Click **Load more** until you can see all the posts you want. It starts with only five.
4. Click **Export** to download a CSV, which opens in any spreadsheet.

For a company Page, open the admin view, choose **Analytics**, then **Content**, and [click **Export**](https://www.linkedin.com/help/linkedin/answer/a551206). You'll pick a timeframe and get an XLS file.

## Way 3: Save LinkedIn Post Images, Videos and PDFs

To keep the image, video or PDF from your own LinkedIn post, copy the text and save the file from wherever you made it. It sounds old-fashioned, and for your strongest posts it's the best of the three. The original from your computer is usually sharper than a copy taken from LinkedIn.

Give the files names you could search for. "2026-10-pricing-mistakes-checklist.pdf" will make sense in a year, and "final_v3.pdf" won't.

## How to Build a LinkedIn Content Library

To build a LinkedIn content library, bring your posts together in one sheet you can filter by topic, format and results. The columns matter more than the design. Here's a header row and two example lines to copy:

::code Columns for a LinkedIn content library
Date,Post link,First line,Topic,Format,Impressions,Comments,Still true?,Last used,File name
2026-10-06,https://www.linkedin.com/...,Three questions I ask before I quote a price,Pricing,Text,2100,18,Yes,2026-10-06,
2026-11-12,https://www.linkedin.com/...,Our refund checklist,Refunds,Document,3400,9,Check the dates,2026-11-12,2026-11-refund-checklist.pdf
::end

Put your posts from Way 1 in first. If your analytics file includes the link to each post, you can match the two lists with a lookup formula. With the analytics in a tab called Stats, links in column A and impressions in column B, this one goes in the Impressions column:

::code Formula to match impressions to each LinkedIn post
=IFERROR(VLOOKUP(B2, Stats!A:B, 2, FALSE), "")
::end

If the links don't match up, don't spend an evening on it. Fill in the numbers for your 20 best posts by hand and leave the rest blank.

**Topic** is the column you'll use most. Try to keep it to five or six words you repeat, because a library with 40 different topics is hard to filter. **Still true?** saves you from reposting a price or a rule that has changed.

### Sort your LinkedIn posts by topic with Claude or ChatGPT

Labeling 100 posts is dull work, and it's a job Claude or ChatGPT handles well. Remove anything private from the sheet first, since you'll be pasting it into another service.

::prompt Label my old LinkedIn posts
Here are my LinkedIn posts with their dates. I write for [who your readers are] about [your subject].

1. Suggest five or six topics that cover nearly all of them. Wait for me to agree before you go on.
2. Then label each post with one topic and one format: story, how-to, opinion, question or news.
3. Mark any post that mentions a price, a date, an event or a rule that may be out of date.
4. List the ten posts most worth writing again, and give me a new first line for each.

Keep my wording as it is in the original column. Don't add facts to the new first lines.

[Paste your posts]
::end

## How to Reuse Old LinkedIn Posts

To reuse an old LinkedIn post, rewrite it with a new first line and a new example, and check that it's still true. It helps to open your library before you write something new. A good rule is to leave a few months between two versions of the same idea, so regular readers get something fresh.

Some posts deserve a different shape as well. A text post that got a lot of comments may work as a document, and a long document can become four short posts.

When you have a batch ready, you can book them together. Capybaroar, our own tool, has a CSV template with columns for the date, time, channel and text. Paste your rewritten posts in, and it checks [up to 500 rows](/bulk-scheduling), shows you any with a problem, and puts the rest on your calendar. Pictures and PDFs you've used stay in the [media library](/media-library), so you won't have to hunt for them next time.

For a post that never goes out of date, Capybaroar can also bring it back by itself with a setting called **Evergreen**. It sends out an exact copy, so choose a long gap such as every 26 weeks. Our guide to [recycling your best posts](/blog/evergreen-content-queues-how-to-recycle-your-best-posts) helps you pick the right ones.

::capy calendar | Schedule your old LinkedIn posts from one file | Upload your rewritten posts to Capybaroar in one file, check each one, and spread them over the next few weeks between your new ones. | /bulk-scheduling | See bulk scheduling

::product arrowsterr | The topics that got the most comments may well be ones people search for too, so your library makes a good first list of articles for your website.

## Conclusion

The easiest way to download LinkedIn posts is the Shares file, and it's worth asking for first because LinkedIn needs time to prepare it. Request it now, and it'll be ready when you have a quiet hour later this week. While you wait, save three posts you're proud of, with their pictures. That's already a small library. If you'd like more help reading the numbers, we explain them in [exporting LinkedIn post analytics](/blog/how-to-export-linkedin-post-analytics).

## FAQ

### Can I download someone else's LinkedIn posts?
There's no official way to do it in bulk, and LinkedIn [doesn't allow](https://www.linkedin.com/help/linkedin/answer/a1340567) unauthorized tools that copy its pages. You can save the link to a post you admire and note what you liked about it.

### Is it fine to post the same thing twice on LinkedIn?
Yes, if some time has passed and the post is still true. LinkedIn does say it's showing less [repetitive content](https://news.linkedin.com/2026/ImprovingTheFeed), so a rewritten version is a better idea than an exact copy.

### Does the LinkedIn data download include my comments?
Only if you pick them. **Comments** is a separate choice in the same list, and it covers comments you've written on other people's posts too.

### How often should I update my LinkedIn content library?
Once a month is enough for most people. If you add each new post on the day it goes out, you may never need to do the big download again.
