---
title: How to Export Instagram DMs (2027)
desc: How to export Instagram DMs with Meta's own tool, save a single chat when that's all you need, and keep what customers told you in a tidy log.
keyword: export instagram dms
tags: instagram, direct messages, export
kind: tutorial
product: magpiereply
cover: {"type": "settings", "network": "instagram", "bg": "yolk"}
publish: 2027-03-08T10:23:00Z
---
You can export Instagram DMs without buying anything or trusting a stranger's app with your login. Meta's own data export is the way to do it, and it's a good one to know about before you change phones, close an account or let a teammate go.

We couldn't find an official button that exports a single conversation. So you'll see the full export first, then two smaller methods for when you only need one chat.

::answer
Request a copy of your account's information: **Settings**, **Accounts Center**, **Your information and permissions**, **Export your information**, **Create export**. If you're asked which information to include, choose your messages, which keeps the file small.

- Pick **HTML** to read the chats in your browser, or **JSON** for a program.
- Only need one conversation? Screenshots and a short written summary are faster.
::end

## Ways to Export or Save Instagram DMs

Meta's data export is the way to get every Instagram DM at once, while screenshots or a simple log suit a single chat. Here's how the methods compare:

| Your situation | A good method | How much work it is |
|---|---|---|
| You want everything, for safekeeping | Meta's export in HTML | A few minutes, then a wait |
| You're moving chats into another system | Meta's export in JSON, with some technical help | More, depending on the system |
| You need proof of one agreement | Screenshots with the date and username showing | A few minutes |
| You want to remember what customers asked | A simple log, filled in as you go | A minute per chat |
| Your team builds its own software | Meta's messaging API | A project for a developer |

## How to Export All Your Instagram DMs

To export all your Instagram DMs, you ask Meta for a copy of your information and choose messages as the part you want. The labels below come from [Instagram's help page](https://help.instagram.com/181231772500920) at the time of writing. Some versions say **Download your information**, and [some accounts now show](https://redact.dev/blog/instagram-data-file-download) **Meta Account** where others still have **Accounts Center**.

1. In Instagram, open your profile, then the menu, then your settings.
2. Go to **Accounts Center**, then **Your information and permissions**.
3. Tap **Export your information**, then **Create export**, and choose the Instagram profile.
4. If you can choose what goes in the copy, keep messages and leave the rest out.
5. Tap **Export to device** and pick HTML or JSON.
6. If there's a date range, make sure it reaches back to the conversations you care about.
7. Confirm with your password, then wait. [One guide says](https://www.igeeksblog.com/how-to-download-view-your-instagram-data/) it can take from a few hours to a few days.

When it's ready, you'll find it on the same page under **Available downloads**. Open it on a computer, because it's much easier to search there. In your browser, Ctrl+F (or Command+F on a Mac) finds a name or an order number on the page you have open.

If you'd like a copy of the whole account while you're there, our guide to [downloading your Instagram data](/blog/download-your-instagram-data) covers the formats and how to store the file.

## How to Export One Instagram Conversation

Screenshots are the quickest way to save one Instagram conversation, because a full export is a lot of waiting for a single chat. A few small habits make them far more useful later.

- Start with one that shows the person's username, so it's clear who you were talking to.
- Scroll until a date is visible, because a message without a date is hard to use when there's a disagreement.
- Overlap the shots by a line or two, so nobody wonders if something was left out.
- Name the files by person and date, such as "Rosa Lind cake order 14 Feb".

Then write two lines about what was agreed. In six months you'll read those two lines first and may not need the pictures at all.

## How to Keep a Log of Instagram Messages From Customers

A small table holds what customers told you better than a long export does. If you run a business, what you usually want from old messages is the handful of facts inside them: who asked, what they needed, and what you promised. You can paste this into any spreadsheet:

::code Instagram message log template (CSV)
date,username,name,what they asked,what we agreed,follow up on,done
2027-02-14,@example_customer,Rosa,Cake for 20 people,Lemon and pick up Saturday 10 am,2027-02-19,no
2027-02-15,@example_shop,Tom,Wholesale prices,Sent the price list,2027-02-22,no
::end

Both rows are examples, so delete them before you start. If the same names keep coming back, it may be time to [send your Instagram leads to a CRM](/blog/sync-instagram-leads-to-your-crm), which is a program that keeps contacts and their history together.

## Can You Export Instagram DMs With the API?

A developer can collect Instagram DMs through Meta's messaging API, and it suits ongoing records better than a one-time copy. An API is a way for one program to ask another for data. This one has some limits in [Meta's messaging docs](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/messaging-api):

- It's for professional accounts, meaning Business or Creator.
- Group chats aren't supported.
- Chats in the requests folder that have been inactive for 30 days don't come through.
- An app that handles accounts you don't own or manage needs Meta's Advanced Access first.

For one backup, Meta's export is much less work. If you do want to build something, our [Instagram Graph API guide](/blog/instagram-graph-api-setup-guide) is a good place to begin.

## Is It Safe to Export Instagram DMs?

The safest way to export Instagram DMs is Meta's own tool, which costs nothing. We'd stay away from browser extensions and websites that offer to download your chats once you sign in, because they'd be able to read everything.

The people in your messages need some care, too. Someone who sent you their address or a worry about their health was talking to you, and probably never pictured a file on a laptop. So keep the copy behind a password, share only the lines a colleague needs, and delete it when its job is done. If you're in a business with privacy duties, such as a clinic or a law office, please ask whoever handles compliance before you export anything.

## How to Manage Instagram DMs Without Exporting Them

You'll need fewer exports when Instagram questions arrive somewhere your whole team can see them from the start.

::product magpiereply | When the everyday Instagram questions are answered in one shared place, your whole team can find the conversation, and there's less to dig out later.

Public comments are the other half of the conversation. Capybaroar brings in comments and replies from your recent [Instagram posts](/instagram-post-scheduler) and lets you answer them next to your other channels. Instagram direct messages aren't in the Capybaroar inbox yet, so it can't show or export your DMs.

::capy inbox | Answer Instagram comments in one inbox | Answer from the Capybaroar inbox while the post is still busy. A quick public answer about prices or opening hours helps everyone who reads the post. | /social-media-inbox | See the inbox

If you type the same answers a lot, setting up [saved replies](/blog/saved-replies-for-comments-and-dms) can take a good chunk of that work away.

## Conclusion

Meta's own data export is the way to export all your Instagram DMs, and screenshots are enough for one conversation. If you're not sure which you need, try starting with the question "what do I need from these messages?" If it's one promise, take screenshots. If it's everything, send the export request today, since the waiting is the longest part. Either way your conversations will be somewhere safe, and you can get on with answering the new ones.

## FAQ

### Can I export Instagram DMs to PDF?
Meta offers HTML and JSON. If you want a PDF, open the HTML page in your browser, choose print, and save it as a PDF from there.

### Does Instagram tell someone when I export our chat?
We haven't found anything from Meta that says the other person is told. They may well care, though, so if the chat is sensitive it's kind to mention it.

### Does an Instagram export include deleted messages?
Don't count on it. An export is a copy of what's in your account when you ask for it, which is a good reason to export before you tidy up.

### How often should a business export its Instagram messages?
Every three to six months is a sensible habit, plus once before any big change such as a new phone number or someone leaving the team.
