---
title: How to Export Instagram Insights (2027)
desc: Four ways to export Instagram insights, from Meta Business Suite to a PDF for your client, plus the formulas that turn the file into decisions.
keyword: export instagram insights
tags: instagram, analytics, export, reporting
kind: guide
product: arrowsterr
cover: {"type": "analytics", "networks": ["instagram", "linkedin", "youtube", "threads"], "mix": true}
heroAlt: A results chart for Instagram, LinkedIn, YouTube and Threads
publish: 2027-01-06T14:08:00Z
---
Need last month's Instagram numbers in a file by this afternoon? You can do it on a computer with Meta Business Suite, or from your phone if you pay for Meta One. Which one you'll like better depends on who's going to read the file.

We'll cover both, along with two routes people often miss: a report you can send to a client, and a newer Google export that shows how people find your posts in search. Then we'll put the spreadsheet to work with a few formulas.

::answer
On a computer, open **Meta Business Suite**, choose your Instagram account, go to **Insights**, then **Content**, set your dates and click **Export data**. You'll get a CSV, which opens in Excel or Google Sheets.

- You need a Business or Creator account, connected to a Facebook Page.
- With a **Meta One** plan (Advanced, Expert or Max), you can also export from the Instagram app.
- Story numbers are the quickest to disappear from other tools, so save those first.
::end

## Pick the route that fits

| Route | Cost | What you get | Good for |
|---|---|---|---|
| Meta Business Suite | Free, according to the guides we read | CSV with a row per post | Your own analysis |
| Instagram app with Meta One | Paid plan | CSV of content insights | People who work on a phone |
| A scheduling or analytics tool | Paid plan | A PDF or a shareable link | Clients and managers |
| Google Search Console | Free | Searches that led to your posts | Finding topics |

## Export from Meta Business Suite

The clearest steps we found come from [a guide by Graphed](https://graphed.com/blog/how-to-download-insights-from-meta-business-suite) and [one from the University of Arkansas System](https://uada.edu/employees/communications/social-media/getting-started/meta-analytics.aspx). The labels may differ a little on your screen.

1. Open Meta Business Suite on a computer and choose the right account in the switcher. If you look after several, check the profile picture too, since client names can look alike in a menu.
2. Click **Insights** in the menu, then **Content**.
3. Set the date range before anything else, because the export follows it.
4. Click **Export data**. In some versions it's a small download icon above the list of posts instead.
5. Choose the options you're offered and wait until the progress reaches 100%.
6. Download the file and rename it right away, for example `bakery-instagram-2027-01`.

If Instagram doesn't appear in the switcher at all, the account probably isn't linked to a Facebook Page yet. Personal accounts have no insights to export, so you may need to [switch to a professional account](https://help.instagram.com/502981923235522) first. Switching makes a private account public, so think it over if you share family photos there.

## Export from the Instagram app with Meta One

[Meta's help page](https://www.meta.com/help/subscriptions/882345181477896/) says eligible public accounts on the Advanced, Expert or Max plan can export content insights from their phone.

1. Open your **Professional dashboard** and go to **Insights**.
2. Tap the **share icon** at the top right.
3. Save the CSV or send it to yourself.

The same plans let you look back further than 90 days. Everyone else can view [any period within the past 90 days](https://help.instagram.com/1407497629635879/), so if you'd like a full year to look at, exporting every month is the way to build one.

## Save your Story numbers sooner

Stories are the one format where waiting can cost you data. Tools that read Instagram through Meta's API (the official connection between apps) can only get [Story metrics for 24 hours](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/). In the app itself, the totals [stay available for up to 2 years](https://help.instagram.com/383939598845756/), but the list of names who watched goes after 48 hours.

So if a Story really matters, such as a sale or an event, it helps to note its views, replies and link clicks the next morning. One line in a sheet is plenty.

## Know what each column means

Column names vary from file to file, so have a look at your own headers before you build anything on top of them. These are the ones people mix up, with the meanings [Instagram gives them](https://help.instagram.com/788388387972460).

| Column | What it counts | What it helps you decide |
|---|---|---|
| Views | Times your content was played or shown, repeats included | Do people come back to it? |
| Reach or viewers | Different accounts that saw it at least once, as an estimate | Is it getting past my regulars? |
| Saves | People who kept it for later | Should I make more how-to posts? |
| Shares | People who sent it on | Which topics travel? |
| Interactions | Likes, comments, saves and shares together | Which posts got a response? |

If an older file has a column called impressions, that's the number views replaced. For posts made after July 2, 2024, [Meta's API no longer returns impressions](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/), so please don't join the two into one long chart. The line would show a jump that never happened.

## Three formulas worth adding

A raw export favors your biggest posts, and those are often the ones that got lucky. Dividing by reach makes a small post and a big one comparable. The examples below assume reach is in column C, saves in D, shares in E and interactions in F, so change the letters to match your file.

::code Paste into row 2, then drag down
=F2/C2    engagement rate by reach
=E2/C2    shares per person reached
=D2/C2    saves per person reached
::end

Format the three columns as percentages and sort by the second one. In January 2025, Instagram's head Adam Mosseri [named watch time, likes and sends](https://buffer.com/resources/instagram-algorithms/) among the top ranking signals, so posts with a high share rate are good candidates for a follow-up.

Here's how that can change your mind. Say a team photo reached 5,000 people and was shared 10 times, which is 0.2%. A plain checklist reached 1,200 and was shared 36 times, or 3%. The photo looks like the winner in the app, while the checklist is the one to make again.

If formulas aren't your thing, you can hand the file to Claude or ChatGPT:

::prompt Find the pattern in an Instagram export
I'm attaching a CSV with my Instagram post results for [month and year]. My account is about [topic] and I want more [saves, messages, website visits].

1. List the column headers and tell me what you think each one means. Ask me if any are unclear.
2. Work out engagement, shares and saves as a share of reach for every post.
3. Show the five best and five worst posts by shares per person reached.
4. Tell me what the best ones have in common in topic, format and first line. Say so if there are too few posts to be sure.
5. Suggest three posts for next month, each based on something in this file.

Use only the numbers in the file. Don't compare me with industry averages.
::end

## Send it as a report instead

A client usually doesn't want rows. They want to know what went well and what happens next. Reports in Capybaroar, our own tool, do this part on the Pro and Agency plans. You choose a brand, a range such as last month and the sections you'd like, then add a note in your own words. You can download it as a PDF, copy a link, or have it emailed every week or month.

::capy analytics | A report that writes its own numbers | Pick the month in Capybaroar, keep the sections your client cares about and add your notes. They open it from a link, with no account needed. | /client-reports | See client reports

The Analytics screen in Capybaroar has no CSV button, so if you want raw rows, use Meta's export above or our [API](/api).

## See what people searched to find you

Since July 2026, [Google Search Console offers "platform properties"](https://developers.google.com/search/blog/2026/07/platform-properties-social-video-guide) for Instagram. Search Console is Google's free tool for seeing how you appear in search, and now it can show which searches lead to your posts and which themes are going up. It has its own export too.

Say you run a bakery and "sourdough starter schedule" turns up as a theme. That's your next carousel, and probably a page for your website as well.

::product arrowsterr | When your Instagram posts start turning up in Google, it's a good time to see which searches your website could win too, and what AI answers say about you.

## Make it a monthly habit

Choose the same day each month, export the month before, add it as a new tab and write two sentences underneath: what worked, and what you'll try. A year from now, those sentences may be the most useful part of the file. Our guide to [the Instagram metrics worth following](/blog/instagram-metrics) can help you decide which columns to keep, and it's perfectly fine to delete the rest.

## FAQ

### Why don't my numbers match between two exports?
Reach is an estimate, and Meta says insight data can take up to 48 hours to arrive in its API. Wait two days after the month ends before you export, and the totals should settle.

### Can I export insights for each picture in a carousel?
Meta's API gives no insights for single pictures inside a carousel, so tools can't show them either. You'll see the results for the carousel as a whole.

### Can I get my competitor's insights?
No, insights are private to each account. You can still count what's public, such as how often they post and which posts get the most comments.

### How do I download my photos and captions along with the numbers?
That's a separate request called a data export. We explain it step by step in [downloading your Instagram data](/blog/download-your-instagram-data).
