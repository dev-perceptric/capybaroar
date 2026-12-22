---
title: How to Export X Followers, Likes and Posts
desc: How to export X followers, likes and posts: download your X archive step by step, see what it holds, and learn what to do when you need names or results.
keyword: export x followers
tags: x, export, analytics, data
kind: tutorial
product: claritia
cover: {"type": "analytics", "networks": ["x", "linkedin", "instagram", "youtube"], "mix": true}
publish: 2027-01-02T17:19:00Z
---
To export X followers, likes or posts, the place to begin is your X archive. X will give you a copy of your whole account if you ask for it, and the request takes about two minutes. You'll find the steps here, along with a plain list of what comes in the file and what doesn't.

Posts are the easy part. Followers and likes have a catch or two, so it's worth reading on before you promise anyone a list. There's a second way to get each of them further down.

::answer
On X, open **More**, choose **Your account**, then **Download an archive of your data**. Confirm your password, enter the code X sends you, and wait for the email with your .zip file.

- X says the archive includes your profile, posts, Direct Messages, media and followers.
- Likes aren't on X's list of what's inside, so check your own file before you count on them.
- For follower details or post results in a spreadsheet, you'll usually need a separate tool.
::end

## How to Download Your X Archive

You can request your X archive under **Your account**, and X emails you when the file is ready. These steps come from [X's help page](https://help.x.com/en/managing-your-account/how-to-download-your-x-archive), read in December 2026. If a menu has moved since then, search X's settings for the word "archive".

1. Log in to X and open **More** in the menu.
2. Choose **Your account**, then **Download an archive of your data**.
3. Type your password when X asks for it.
4. Ask for a verification code and enter it. The extra check protects you, because the file holds private things.
5. Request the archive, then wait for an email saying it's ready.
6. Follow the email, download the .zip file and unzip it on your computer.

X's page doesn't promise a waiting time. If you need the file for a meeting or a report, it's safest to ask for it several days early.

::note Your X archive includes private messages
Your archive includes Direct Messages. Before you send it to a freelancer or drop it in a shared folder, take out the parts they don't need, because the people who wrote to you didn't expect a wider audience.
::end

## What Does an X Archive Include?

X says an archive includes your profile, posts, Direct Messages, media and followers. Likes and post views aren't on its list.

| What you want | In X's list of contents? | Good to know |
|---|---|---|
| Your posts | Yes | The most complete copy you can get |
| Your followers | Yes | X doesn't say how much detail you get on each person, so open the file and look |
| Photos and videos | Yes | Handy if you've lost the originals |
| Direct Messages | Yes | Keep these private |
| Your likes | Not mentioned | Look for a file with "like" in its name |
| Views and clicks on posts | Not mentioned | Use an analytics tool, covered below |

The archive arrives in two forms. One is HTML, which opens in your browser like a small website and is the nicest way to read. The other is JSON, a plain text format made for software. JSON looks scary the first time you open it, but it's the one that turns into a spreadsheet.

## How to Export X Posts to a Spreadsheet

To get your X posts into a spreadsheet, give the posts file from your archive to an AI app that accepts files, such as Claude or ChatGPT, and ask for a table. You don't need to write code for this. It's best to upload only the file with your posts, so your private messages stay with you.

::prompt Prompt to turn X posts into a CSV file
I've attached the posts file from my X archive. It's in JSON format.

Turn it into a CSV with one row per post and these columns: date, time, text, number of characters, has a link (yes or no), is a reply (yes or no).

Rules:
- Use only what is in the file. If a field is missing, leave the cell empty.
- Keep the original text of each post.
- Sort from newest to oldest.
- Tell me how many posts you found, so I can check that nothing was dropped.
::end

If the file is too big for the app to read, ask for one year at a time. Then compare five or six rows with your real profile, since a long file can get cut off without anyone noticing.

## How to Export an X Followers List

The free way to export your X followers list is the archive, which comes from X itself. If it doesn't hold enough detail for your plan, there are two other ways.

**Use a follower tool.** Circleboom's Pro plan has follower and following insights and tracks who followed or left, from $23.99 a month when you pay for a year. Fedica's Grow plan includes follower analysis for $19 a month on yearly billing. Both pages talk about seeing your followers, so ask their support whether you can download the list on that plan before you pay.

**Use X's API.** An API is a way for software to ask X for data, so this suits you if a developer is close by. [X's price list](https://docs.x.com/x-api/getting-started/pricing) charges $0.010 for each follower it reads, or $0.001 when the data is your own and you use your own app. A list of 5,000 followers would come to about $50 at the first rate and $5 at the second. Prices like these change, so it helps to set a spending limit first.

If your plan is to follow up with people, one of these [social CRMs for tracking followers and leads](/blog/social-crm-tracking-followers-leads) may suit you better than a raw file.

## How to Export X Likes

To export your X likes, look in your archive first, because X's list doesn't say whether they're in it. If you don't see them there, X's API reads them for $0.001 each, which again means having someone technical around.

For many people, likes are a messy bookmark list: a recipe here, a good opening line there. If that's how you use them, it may be quicker to scroll through once, copy the ten or twenty you'd really use again into a note, and save new finds there from now on. [Finding strong posts on X](/blog/find-viral-posts-on-x) shows how to search for more of them.

## How to Export X Analytics

To export X analytics such as views and clicks, you'll usually want an analytics tool. The archive is a record of what you said, and X's page doesn't mention how your posts performed. Typefully lists X analytics with a CSV download on its paid plans.

Capybaroar is our own tool, and it reads your X results too: impressions, likes, replies, reposts, bookmarks and clicks on your recent posts. You see them next to your other channels. On the Pro plan you can turn them into a report and press **Download PDF**, which saves you from building charts by hand every month. If you ever want the raw data, Capybaroar's workspace export gives you your posts and their results in one .zip. You can see which plan has what on our [pricing page](/pricing).

::capy analytics | Your X results without the file work | Capybaroar gathers the numbers for your recent X posts and shows your best ones beside your other channels, so there's no archive to unpack. | /social-media-analytics | See analytics

::product claritia | Your X followers haven't given you their email addresses, so a sign-up form linked from your profile is the kindest way to build a contact list that's really yours.

## Conclusion

Your X archive is the free way to export your followers and posts, and a separate tool or X's API can help when you need more detail. An archive is a snapshot, so it starts going out of date the day you download it. Try setting a reminder every three months, and name each folder with the date, such as `x-archive-2027-04`. Go ahead and send today's request before you close this tab. Your posts took real work, and it's a nice feeling to know you have a copy.

## FAQ

### Does downloading my X archive delete anything?
No. You're asking for a copy, and your account stays as it is.

### Can I export someone else's X followers?
The archive only covers your own account. X's API and some paid tools can read public follower data within X's rules, so check those rules and the privacy law where you live before you build a list of people who don't know you.

### Can I move my old X posts to another network?
It depends on the network. [Mastodon's guide](https://docs.joinmastodon.org/user/moving/), for example, says posts can't be imported. Rewriting your best twenty for the new place usually works out better anyway.

### Why download an X archive if I'm staying on X?
Accounts do get hacked or locked now and then. With a copy, years of writing won't go with it.
