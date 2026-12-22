---
title: How to Export LinkedIn Post Analytics
desc: How to export LinkedIn post analytics from a profile or a company Page, then turn the file into answers with a few formulas and one monthly habit.
keyword: export linkedin post analytics
tags: linkedin, analytics, export, reporting
kind: guide
product: perceptric
cover: {"type": "analytics", "networks": ["linkedin", "instagram", "youtube", "threads"], "mix": true}
publish: 2027-03-01T17:07:00Z
---
Once you export your LinkedIn post analytics to a spreadsheet, you can answer questions that are hard to answer in the app, such as which topic brings people to your profile or whether March really was better than February.

LinkedIn has separate exports for profiles and company Pages, and a smaller one with a row for each post. You'll find the steps for all of them below, along with what to do once the file is open. It's best to be at a computer for this.

::answer
On a computer, open your profile, scroll to **Analytics**, click **Show all**, then click **Export** in the upper right corner. You'll get an .XLSX file with your post results for the dates you picked.

- **For a company Page:** go to the admin view, open **Analytics**, choose **Content**, then click **Export**.
- **For a row per post:** use the **Export** button on the Post performance table, which gives you a CSV file.
::end

## How to Export LinkedIn Post Analytics from Your Profile

To export post analytics from your own LinkedIn profile, open **Analytics** on a computer, choose your dates and click **Export**. These steps follow [LinkedIn's creator analytics help page](https://www.linkedin.com/help/linkedin/answer/a704175) and are right at the time of writing.

1. Click the **Me** icon and select your profile card.
2. Scroll down to **Analytics** and click **Show all**.
3. Open your content analytics, and choose whether to see results by impressions or by engagements.
4. Set the date range. It starts on the past 7 days, so change it if you want a month or more.
5. Click **Export** in the upper right corner. The file downloads as an .XLSX, which opens in Excel or Google Sheets.

If you can't find a way to type your own dates, you haven't missed anything. LinkedIn says custom ranges are only in its mobile app. If the menus look different by the time you read this, find the **Analytics** area on your own profile and start from there.

## How to Download LinkedIn Analytics for Each Post

To get a file with one row per LinkedIn post, use the **Export** button on the **Post performance** table. It's in the same area as the first export, and it's only there on a computer. The first file is good for the big picture, and this one makes it easier to compare posts with each other.

1. Click **Load more** until all the posts you want are showing. The table begins with your five most recent posts, and it's easy to export too early and wonder where the rest went.
2. Click **Export** on the table.
3. Open the CSV and check which columns you got before you plan any charts around them.

::note Who can see your LinkedIn post analytics
Your post analytics are private, so nobody else can export them for you. If a colleague helps with your posts, you'll need to send them the file yourself.
::end

## How to Export LinkedIn Company Page Analytics

To export analytics from a LinkedIn company Page, open the admin view, go to **Analytics**, choose **Content** and click **Export**. Super admins, content admins and analysts of a Page can all do this. The analyst role can't post, which makes it a comfortable choice for a client or a manager who only needs numbers.

1. Open your Page's admin view.
2. Select **Analytics** in the left menu.
3. Choose **Content** for post results. **Visitors** and **Followers** have exports of their own.
4. Click **Export** in the upper right corner.
5. Pick a timeframe and click **Export** once more.

[The Page export](https://www.linkedin.com/help/linkedin/answer/a551206) is an XLS file. Give it a clear name straight away, such as `acme-page-2027-03`, because files with nearly the same name are hard to tell apart later.

## LinkedIn Post Analytics Explained

LinkedIn post analytics show how often your post was shown, how people reacted to it and what they did afterwards. The names sound alike, so here's what each one counts, based on [its own definitions](https://www.linkedin.com/help/linkedin/answer/a516971). Your file may not include every one of them.

| Name | What it counts | A question it helps with |
|---|---|---|
| Impressions | Times your post was shown | Is LinkedIn showing my posts to people? |
| Members reached | Different people and Pages who saw it (an estimate) | How many people was that really? |
| Reactions, comments, reposts | How often people did each one | Did it start a conversation? |
| Saves | Times someone kept your post for later | Was it useful enough to come back to? |
| Sends | Times it was sent to someone privately | Did people pass it on? |
| Profile viewers from this post | People who opened your profile after it | Did it make anyone curious about me? |
| Followers gained from this post | New followers it brought | Do they want more of this topic? |
| Link visits | Clicks on your link, repeats included | Did they leave to read more? |

Impressions get the most attention, but the lower half of that table often tells you more. A post with 900 impressions and twelve profile viewers may have done more for your business than one with ten times the reach and no visits.

## How to Analyze LinkedIn Post Data in a Spreadsheet

To analyze your LinkedIn export, add three columns beside each post: its topic, its format (text, picture, video or document) and its engagement rate. You don't need to be good at spreadsheets for this part. The rate evens things out, because a post shown to more people naturally collects more likes.

LinkedIn works out engagement rate as clicks, reactions, comments and shares, [divided by impressions](https://www.linkedin.com/help/linkedin/answer/a564051). If your columns are in the order shown here, you can paste these in:

::code LinkedIn engagement rate formulas for Excel or Google Sheets
Columns: A Topic, B Format, C Impressions, D Clicks, E Reactions, F Comments, G Reposts, H Engagement rate

In H2, then drag down:
=IF(C2=0,"",(D2+E2+F2+G2)/C2)

Average rate for one topic:
=AVERAGEIF(A:A,"pricing tips",H:H)

Average rate for one format:
=AVERAGEIF(B:B,"document",H:H)
::end

Set column H to show percentages. For a worked example, say a post had 2,000 impressions, 40 clicks, 60 reactions, 15 comments and 5 reposts. That's 120 out of 2,000, so the rate is 6%.

As a rough yardstick, [Socialinsider's 2026 study](https://www.socialinsider.io/social-media-benchmarks/linkedin) found an average of 5.20% by impressions for company Pages in 2025. It covers Pages only, so for a personal profile, your own average from the last three months is a fairer comparison.

If you'd like a second pair of eyes, this prompt works with Claude or ChatGPT. It helps to delete any columns you don't want to share before you upload the file.

::prompt Analyze a LinkedIn analytics export
I've attached an export of my LinkedIn posts from [start date] to [end date]. I post for [who you want to reach] and my goal is [followers, enquiries, applications or something else].

1. Tell me which columns you're using and what you think each one means. Ask me if any are unclear.
2. Group the posts by topic and by format, and show the average engagement rate for each group with the number of posts in it.
3. Name the three posts that did best for my goal and say what they share.
4. Suggest two things to try next month.

If a group has fewer than five posts, say that it's too small to be sure about.
::end

## How Often Should You Export LinkedIn Post Analytics?

Once a month is a good rhythm for exporting LinkedIn post analytics, and after three or four exports you'll begin to see a pattern. Try doing it on the first working day of the month, while last month is still fresh, and add the new rows to one main sheet. That way you never have to rebuild your history from ten old files.

::checklist Monthly LinkedIn export checklist
- Load every post before exporting the table
- Name the file with the month and year
- Add topic and format to each new row
- Note anything unusual, such as a holiday, a launch or a paid ad
- Write one sentence about what you'll do differently
::end

## How to See LinkedIn Page Analytics Without Exporting

You can see LinkedIn Page analytics without exporting them if you connect the Page to a tool that collects the numbers for you. Exports are a good fit when you check in once a month. If you report to a client or add up several channels, the copying gets old.

Our own tool, Capybaroar, can take that off your hands for company Pages: it collects impressions, reach, clicks, shares, likes and comments by itself, then shows your top posts and best times. On the Pro plan at $49 a month you can also send a [report](/client-reports) as a link, a PDF or a monthly email.

For personal profiles, Capybaroar can only read likes and comments, so LinkedIn's own export will tell you more there.

::capy analytics | LinkedIn Page analytics without the download | Capybaroar reads your LinkedIn Page results after each post goes out and shows them next to your other channels, with the best posts on top. | /social-media-analytics | See analytics

::product perceptric | If the numbers are clear but nobody has time to act on them, a team can write and run your LinkedIn posts from what the export shows.

## Conclusion

You can export LinkedIn post analytics from a profile or a company Page in a few clicks, and the Post performance table gives you a row for each post. For your first export, try about three months of posts, or the nearest range on offer. Then sort by impressions and by comments, and look at the top five of each.

Any post on both lists is worth writing again from a new angle. From there, our guide to [LinkedIn Page KPIs](/blog/linkedin-page-kpis) can help you choose what to track. You may be surprised by which post comes out on top.

## FAQ

### Can I export who liked or commented on my LinkedIn posts?
Post analytics give you counts and groups, such as job titles, and LinkedIn's help pages don't describe a file with names. We cover your options in [exporting LinkedIn comments and reactions](/blog/export-linkedin-post-comments-and-reactions).

### Why don't my LinkedIn analytics match what I see on the post?
LinkedIn calls impressions an estimate, and the count on a post also includes views on other people's reposts of it. Small differences are normal, so pick one place to read from and stick with it.

### How far back can I export LinkedIn analytics?
LinkedIn's help pages don't give a clear limit, so open the date menu and look at the longest range on offer. That's another good reason to save a file each month.
