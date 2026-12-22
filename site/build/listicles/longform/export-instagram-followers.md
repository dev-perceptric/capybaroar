---
title: How to Export Instagram Followers (2027)
desc: Get your Instagram followers list from Instagram's own data export, turn it into a spreadsheet, and compare two lists to see who came and who left.
keyword: export instagram followers
tags: instagram, followers, export, analytics
kind: tutorial
product: magpiereply
cover: {"type": "analytics", "networks": ["instagram", "linkedin", "youtube", "threads"], "mix": true}
heroAlt: A results chart for Instagram, LinkedIn, YouTube and Threads
publish: 2027-02-09T19:12:00Z
---
Your followers list belongs in a spreadsheet more often than you'd think. You might want a backup before a big account change, or you'd like to know who left after last month's giveaway. Instagram's own data export gets you there without giving your password to anyone.

It takes about five minutes to ask for, then some waiting. After that we'll turn the file into rows and compare two months, so you can see who came and who left.

::answer
Open Instagram's settings and go to **Accounts Center**, then **Your information and permissions**, then **Export your information**. Choose **Create export**, pick your Instagram profile, save it to your device and select **JSON** or **HTML**. Instagram lets you know when the file is ready.

- **Choose HTML** if you only want to read the list.
- **Choose JSON** if you want it in a spreadsheet.
- **Need the total only?** Your profile already shows it, so you can skip the export.
::end

## Ask Instagram for the file

These steps follow [Instagram's help page](https://help.instagram.com/181231772500920) at the time of writing. Meta is [renaming Accounts Center to "Meta Account"](https://redact.dev/blog/instagram-data-file-download) for some people, so if you can't see the first name, look for the second.

1. Open **Settings** in Instagram and tap **Accounts Center**.
2. Tap **Your information and permissions**, then **Export your information**. Some versions still call it "Download your information".
3. Tap **Create export** and choose the Instagram profile you want. If you manage several, check the name twice, because it's easy to export the wrong one.
4. Pick **Export to device**.
5. Choose the format. HTML opens in your browser like a web page, while JSON is a plain data file that spreadsheets and AI apps can work with.
6. If you're given a date range, pick the longest one, so people who followed you years ago aren't left out.
7. Enter your password to confirm.

Then comes the slow part. [One third-party guide](https://www.igeeksblog.com/how-to-download-view-your-instagram-data/) puts the wait between a few hours and a few days. You'll find the download through the link in your email or back on the export page, under **Available downloads**.

::note Keep the file somewhere private
An export can hold much more than followers, including personal details about you. Save it to your own computer, and leave it out of shared team folders.
::end

## Find your followers in the download

The download usually opens as a folder with a lot inside. Search it for the word "followers" and you should land in the right place. We're not giving an exact file name here because the layout can change from one export to the next.

Expect usernames, and perhaps a date for each one. Don't expect email addresses or phone numbers, since those belong to the people who follow you. If you were hoping to email your followers, there's a kinder route further down.

## Turn the file into a spreadsheet

JSON looks messy when you first open it, so please don't worry if it seems like gibberish. The names are in there, wrapped in brackets and quotes, and an AI app can unwrap them for you.

::prompt Turn an Instagram followers file into a table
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

## See who followed or left between two exports

One list tells you who follows you today. Two lists, a month apart, tell you who changed their mind. Put the older list in a tab named `Old` and the newer one in a tab named `New`, with the usernames in column A of each.

::code In the Old tab, cell B2 (people who left)
=IF(COUNTIF(New!A:A, A2)=0, "left", "")
::end

::code In the New tab, cell B2 (people who joined)
=IF(COUNTIF(Old!A:A, A2)=0, "new", "")
::end

Drag each formula down to the last name, then filter column B. A name can also show up as "left" because that person changed their username or closed their account, so treat the result as a hint. If you spot a friend on the list, there's a good chance it's one of those.

## Which method suits what you need?

| What you're after | Good way to get it | How long it takes |
|---|---|---|
| A backup of names | Instagram's data export | Hours to days |
| Who left since last month | Two exports and the formulas above | A month between exports |
| Your follower count over time | Insights or an analytics tool | A minute |
| Age, gender and location of followers | Instagram's insights | A minute |
| Emails of people who like your work | A sign-up form in your bio | An afternoon to set up |

For the age and location view you'll need a professional account, and [Instagram asks for more than 100 accounts reached or engaged](https://help.instagram.com/1407497629635879/) before it shows any. The steps are in [exporting Instagram insights](/blog/how-to-export-instagram-insights).

## Be careful with follower export apps

Search for this topic and you'll meet apps and browser add-ons that promise the same list in one click, sometimes with emails attached. If one works through your login or your open Instagram session, someone you don't know can act inside your account, and that's a high price for a spreadsheet.

A good rule is to close any tool that asks you to type your Instagram password into its own page. Tools that use Instagram's official connection send you to Meta's sign-in screen instead.

## When you only want to watch the number

If a monthly export sounds like a chore, you may only need the trend. Capybaroar, our own tool, shows the follower count and its change for your connected channels over 7, 30 or 90 days, next to the results of your posts. It doesn't list names, so keep Instagram's export for that.

::capy analytics | Follower changes without the file | See how each channel is growing in Capybaroar and which posts came out on top, so a jump in followers is easier to explain. | /social-media-analytics | See analytics

And if you wanted the list so you could reach people outside Instagram, invite them to join one. A [link in bio page](/link-in-bio) from Capybaroar, with an email button or a sign-up link, lets followers choose to hear from you, and that list stays yours even if your account ever has trouble.

::product magpiereply | You can't message a whole followers list on Instagram, but you can take good care of the followers who write to you first, even when they write at midnight.

## Set the first export going today

Ask for your file now, since the wait is out of your hands anyway. Name it with today's date when it arrives and put a reminder in your calendar for the same day next month. When the second one lands, the two formulas will take you ten minutes, and you'll finally have an answer to "who left?" that doesn't involve scrolling.

## FAQ

### Can I export someone else's followers?
Instagram's export covers your own profiles. For a competitor, their public follower count and the way people respond to their posts will tell you more than a list of names would.

### Do people find out that I exported my followers?
The export is a private request on your own account. None of the help pages we read mention any notice to followers.

### Can I export the accounts I follow too?
The same export covers your Instagram information as a whole, so look in the folder for the accounts you follow. It's a handy way to tidy up, since [Instagram lets you follow at most 7,500 accounts](https://help.instagram.com/408167069251249/).

### Do I need a business account for this?
No. The data export works from your account settings. A professional account only matters when you want insights, such as reach or where your followers live.
