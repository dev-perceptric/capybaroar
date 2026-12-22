---
title: How to Export Instagram Followers (2027)
desc: How to export Instagram followers with Instagram's own data export, turn the list into an Excel sheet, and compare two lists to see who came and who left.
keyword: export instagram followers
tags: instagram, followers, export, analytics
kind: tutorial
product: magpiereply
cover: {"type": "analytics", "networks": ["instagram", "linkedin", "youtube", "threads"], "mix": true, "take": 5}
publish: 2027-02-09T19:12:00Z
---
You can export your Instagram followers with Instagram's own data export, without giving your password to anyone. It's handy when you want a backup before a big account change, or when you'd like to know who left after last month's giveaway.

It takes about five minutes to ask for, then some waiting. After that we'll turn the file into spreadsheet rows and compare two months, so you can see who came and who left.

::answer
Open Instagram's settings and go to **Accounts Center**, then **Your information and permissions**, then **Export your information**. Choose **Create export**, pick your Instagram profile, save it to your device and select **JSON** or **HTML**. Instagram lets you know when the file is ready.

- **Choose HTML** if you only want to read the list.
- **Choose JSON** if you want it in a spreadsheet.
- **Need the total only?** Your profile already shows it, so you can skip the export.
::end

## How to Export Your Instagram Followers List

To export your Instagram followers list, you ask Instagram for a copy of your information in Accounts Center. These steps follow [Instagram's help page](https://help.instagram.com/181231772500920) at the time of writing. Meta is [renaming Accounts Center to "Meta Account"](https://redact.dev/blog/instagram-data-file-download) for some people, so if you can't see the first name, look for the second.

1. Open **Settings** in Instagram and tap **Accounts Center**.
2. Tap **Your information and permissions**, then **Export your information**. Some versions still call it "Download your information".
3. Tap **Create export** and choose the Instagram profile you want. If you manage several, check the name twice, because it's easy to export the wrong one.
4. Pick **Export to device**.
5. Choose the format. HTML opens in your browser like a web page, while JSON is a plain data file that spreadsheets and AI apps can work with.
6. If you're given a date range, pick the longest one, so people who followed you years ago aren't left out.
7. Enter your password to confirm.

Then comes the wait. [One third-party guide](https://www.igeeksblog.com/how-to-download-view-your-instagram-data/) puts it between a few hours and a few days. You'll find the download through the link in your email or back on the export page, under **Available downloads**.

::note Keep your followers file private
An export can hold much more than followers, including personal details about you. Save it to your own computer, and leave it out of shared team folders.
::end

## Where to Find Your Followers in the Instagram Export

Your followers sit in their own part of the downloaded folder, and searching that folder for the word "followers" should take you there. There's usually a lot inside, and the layout can change from one export to the next, so we can't promise you an exact file name.

Expect usernames, and perhaps a date for each one. Don't expect email addresses or phone numbers, since those belong to the people who follow you. If you were hoping to email your followers, a sign-up form works better, and you'll find that further down.

## How to Export Instagram Followers to Excel

To get your Instagram followers into Excel, export them as JSON and ask an AI app to turn the file into a CSV, which is a plain table that spreadsheet apps can open. JSON looks messy at first, so please don't worry if it seems like gibberish. The names are in there, wrapped in brackets and quotes.

This prompt also puts your followers in order, from newest to oldest:

::prompt Prompt to turn an Instagram followers file into a CSV
I'm attaching the followers file from my Instagram data export, in JSON.

Please turn it into a CSV with these columns:
1. username
2. followed_on (the date, written as YYYY-MM-DD, if the file has one)

Rules:
- One row per person, sorted from newest to oldest.
- Don't guess or add anything that isn't in the file.
- If a date is missing, leave that cell empty.
- At the end, tell me how many rows you made, so I can compare it with my follower count.
::end

The names in that file are real people, so check your AI app's privacy settings before you upload it. If you'd rather keep everything on your own machine, choose HTML, open the page, select the list and paste it into a sheet. It takes a little tidying, but nothing leaves your computer.

## How to See Who Unfollowed You on Instagram

To see who unfollowed you on Instagram, compare two exports of your followers, made about a month apart. One list only tells you who follows you today. Put the older list in a tab named `Old` and the newer one in a tab named `New`, with the usernames in column A of each.

::code Formula for people who left (Old tab, cell B2)
=IF(COUNTIF(New!A:A, A2)=0, "left", "")
::end

::code Formula for new followers (New tab, cell B2)
=IF(COUNTIF(Old!A:A, A2)=0, "new", "")
::end

Drag each formula down to the last name, then filter column B. A name can also show up as "left" because that person changed their username or closed their account, so treat the result as a hint. If you spot a friend on the list, there's a good chance it's one of those.

## Ways to Get Instagram Follower Data

Instagram's data export is the way to get follower names, and other tools suit totals, locations or emails better.

| What you're after | Good way to get it | How long it takes |
|---|---|---|
| A backup of names | Instagram's data export | Hours to days |
| Who left since last month | Two exports and the formulas above | A month between exports |
| Your follower count over time | Insights or an analytics tool | A minute |
| Age, gender and location of followers | Instagram's insights | A minute |
| Emails of people who like your work | A sign-up form in your bio | An afternoon to set up |

For the age and location view you'll need a professional account, and [Instagram asks for more than 100 accounts reached or engaged](https://help.instagram.com/1407497629635879/) before it shows any. You'll find the steps in our guide to [exporting Instagram insights](/blog/how-to-export-instagram-insights).

## Are Instagram Follower Export Extensions Safe?

A follower export extension is risky if it works through your login or your open Instagram session, because someone you don't know can then act inside your account. You'll find apps and browser extensions that promise the same list in one click, sometimes with emails attached, and that's a high price for a spreadsheet.

A good rule is to close any tool that asks you to type your Instagram password into its own page. Tools that use Instagram's official connection send you to Meta's sign-in screen instead.

## How to Track Instagram Followers Without an Export

If you only need the trend, an analytics tool can show your Instagram follower count over time, so you can skip the monthly export. Capybaroar, our own tool, shows the follower count and its change for your connected channels over 7, 30 or 90 days, next to the results of your posts. It doesn't list names, so keep Instagram's export for that.

::capy analytics | See Instagram follower growth without a file | See how each channel is growing in Capybaroar and which posts came out on top, so a jump in followers is easier to explain. | /social-media-analytics | See analytics

And if you wanted the list so you could reach people outside Instagram, invite them to join one. A [link in bio page](/link-in-bio) from Capybaroar, with an email button or a sign-up link, lets followers choose to hear from you, and that list stays yours even if your account ever has trouble.

::product magpiereply | You can't message a whole followers list on Instagram, but you can take good care of the followers who write to you first, even when they write at midnight.

## Conclusion

Instagram's own data export is the way to export your Instagram followers, and JSON is the format to pick if you want them in a spreadsheet. Try asking for your file now, since the wait is out of your hands anyway. When it arrives, name it with today's date and set a reminder for the same day next month. Once the second one is ready, the two formulas will take you ten minutes, and you'll finally have an answer to "who left?" that doesn't involve scrolling.

## FAQ

### Can I export someone else's Instagram followers?
Instagram's export covers your own profiles. For a competitor, their public follower count and the way people respond to their posts will tell you more than a list of names would.

### Do people know when I export my Instagram followers?
The export is a private request on your own account. None of the help pages we read mention any notice to followers.

### Can I export my Instagram following list too?
The same export covers your Instagram information as a whole, so look in the folder for the accounts you follow. It's a handy way to tidy up, since [Instagram lets you follow at most 7,500 accounts](https://help.instagram.com/408167069251249/).

### Do I need a business account to export Instagram followers?
No. The data export works from your account settings. A professional account only matters when you want insights, such as reach or where your followers live.
