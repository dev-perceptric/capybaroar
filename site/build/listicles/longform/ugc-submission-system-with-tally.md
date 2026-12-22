---
title: How to Create a UGC Submission System With Tally
desc: Collect customer photos and videos through one Tally form, get clear permission to repost them, and turn the best ones into scheduled posts. Free to begin.
keyword: ugc submission form
tags: ugc, tally, workflow, user-generated content
kind: tutorial
product: claritia
cover: {"type": "library", "networks": ["instagram", "facebook", "tiktok"]}
heroAlt: A media library with two pictures picked for a post
publish: 2027-03-14T20:32:00Z
---
One link can replace the jumble of messages, emails and tagged photos that customer content usually arrives in. You'll set up a form where people send you their pictures, agree that you may share them, and land in a tidy list you can post from.

UGC is short for user-generated content, meaning photos, videos and reviews made by your customers. Tally is a form builder with a generous free plan, so you can try all of this without paying.

::answer
Build a Tally form that asks for a name, a social handle, a file and written permission to reuse it. Send the answers to a spreadsheet, review them once a week, then schedule the ones you like with credit to the person who made them.

- The free plan has unlimited forms and submissions, within fair use.
- Files can be up to 10 MB each on the free plan, so ask for videos as a link.
::end

## What the system looks like

There are four stages, and each has one home, so things stay calm even when twenty people send something in the same week.

| Stage | Where it happens | Who does it |
|---|---|---|
| Send | Your Tally form | The customer |
| Check | A spreadsheet or Notion table | You, once a week |
| Prepare | Your media library | You or a teammate |
| Post | Your social calendar | It goes out by itself |

Set aside an hour or two to build it. After that, the weekly check is mostly looking through nice photos.

## 1. Build the form

Keep it short, because most people will fill it in on a phone while they're feeling generous. Seven questions are enough:

| Question | Type | Why you need it |
|---|---|---|
| What's your first name? | Short text, required | So your thank-you sounds human |
| Your email | Email, required | So you can ask a question later |
| Your handle, and on which app | Short text | So you can credit them |
| Upload your photo | File upload | The content itself |
| Or paste a link to your video | Link | For files that are too large |
| What should we know about it? | Long text | It often gives you the caption |
| Permission | Checkbox, required | So you're allowed to post it |

On Tally's free plan [each file can be up to 10 MB](https://tally.so/pricing). That's comfortable for photos and tight for phone videos. The link question solves that, because people can share a Google Drive or Dropbox link instead. If you expect a lot of video, the Pro plan removes the limit and costs $24 a month.

The free plan also includes conditional logic, which means showing a question only when it applies. For example, you could ask "Is anyone else in the picture?" and show a second checkbox about their permission only when the answer is yes.

## 2. Ask for permission in plain words

This part is easy to skip, and it protects everybody. A tag tells you someone likes your brand, but it doesn't clearly say you may use their photo, so it's kinder and safer to ask. When someone tags you, reply with a thank-you and the form link.

::copy Permission text for the checkbox
I made this photo or video myself, and everyone in it is happy for it to be shared.

I'm happy for [brand] to post it on its social media accounts and website, with my name or handle next to it. [Brand] won't use it in paid ads without asking me first.

I can change my mind at any time by writing to [email], and [brand] will take it down from its own pages within [number] days.
::end

Adjust it to what you'll really do. If you'd like to use pictures in ads, say so clearly and consider offering something in return. Rules differ by country, so for a big campaign, or anything with children in it, it's wise to have a lawyer read your wording.

If people get a discount or a prize for taking part, the post should say so. The [FTC's guidance for US brands](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking) also says a reward can't depend on the review being positive.

## 3. Send the answers somewhere you'll look

Tally connects to Google Sheets, Notion and Airtable, among others. Choose the one your team already opens every day, because good photos get lost in a tool nobody checks.

Add three columns of your own next to the answers:

- **Status:** new, yes, maybe, no
- **Checked by:** a name
- **Posted on:** a date, filled in at the end

In Google Sheets you can [make Status a dropdown](https://support.google.com/docs/answer/186103?hl=en&co=GENIE.Platform%3DDesktop), so everyone uses the same words. Then filter by "new" each week and you'll see only what's waiting.

## 4. Share the link where people already are

The best moment to ask is usually right after someone enjoys what you sell. Try a card in the package, a line in your delivery email, a small sign by the register with a QR code, and a button on your [link in bio page](/link-in-bio).

::copy Post that invites customers to join in | instagram
We'd love to see your [product] out in the world.

Send us a photo and we'll share our favorites here every [day of the week], with your name on them.

It takes about a minute. The link is in our bio.

Phone photos are perfect. We like them best when they look like real life.
::end

It helps to say when favorites go up. If people know it's Friday, they'll come back to look for theirs.

## 5. Choose what to post

Once a week, open the new entries and look for pictures that show your product being used, in decent light, with a small story behind them. A slightly wonky photo with a lovely sentence can be worth more than a perfect one with nothing to say.

Before you say yes, check that the permission box is ticked, that you can't see private details such as an address or a license plate, and that the picture looks like the person's own work.

It also helps to mix customer content with your own. Instagram said in April 2026 that accounts which [mostly post content they didn't make](https://creators.instagram.com/blog/rewarding-original-creators-on-instagram) won't be recommended to people who don't follow them. A customer photo once or twice a week, among plenty of your own posts, is a comfortable balance.

## 6. Put the best ones on your calendar

Download the files you chose and upload them to your media library, with the customer's name in the file name so credit never gets lost. In Capybaroar, our own scheduler, add alt text while you're there, then write the post and mention the person with their @handle. If you put these posts in one campaign called "Customer photos", you can see at a glance how many you have lined up. If you're new to booking posts, here's [how to schedule posts, Reels and Stories](/blog/how-to-schedule-instagram-posts-reels-and-stories).

::capy calendar | Give customer photos a regular spot | Drop them on the same day each week, see them next to your own posts, and catch gaps before they happen. If a manager signs things off, approvals are on the Pro and Agency plans. | /media-library | See the media library

Have a stack of approved photos? Claude can write the first drafts for you. Capybaroar connects to Claude through [its MCP server](/mcp), which is a way for an AI app to use another tool for you.

::prompt Turn approved submissions into draft posts
Here are this week's approved customer photos from my form:
[paste the rows: first name, handle, file name, what they told us]

The pictures are in my Capybaroar media library under those file names.

For each one, write an Instagram caption that:
- opens with what the customer said or did, in their own words where you can
- credits them by handle
- stays under 80 words and adds no claims they didn't make

Save each post as a draft in Capybaroar, one per Friday at 10:00, starting [date]. Don't schedule anything. Then list any row where the story is unclear, so I can ask the customer.
::end

Read the drafts before you book them. An AI may smooth over a detail the customer cared about.

## 7. Say thank you

A short, personal note shows people their photo reached a real person, and it's a nice reason to send another.

::copy Thank-you message
Hi [first name], your photo is going up on our [Instagram] on [day], with your handle on it.

Thank you for sending it. [One honest sentence about what you liked.]

If you'd rather we didn't use it, tell me and I'll take it off the list straight away.

[Your name], [brand]
::end

::product claritia | If you'd like the form, the thank-you email and your newsletter to live in one place later on, this could take over from a separate form tool.

## Test it with three friends

Before you share the link widely, ask three people to send you something from their phones. You'll find out whether the upload works, whether a question confuses anyone, and how the answers look in your sheet. Fix what they trip over, then share the link everywhere. If you later want more photos than customers send, [this guide to UGC creators](/blog/ugc-creator) explains how brands pay people to make them. Your first real submission is a lovely moment, so keep an eye out for it.

## FAQ

### Is Tally really free for this?
Yes, for most small brands. The free plan includes file uploads, conditional logic and unlimited submissions within fair use. You'd pay for larger files, your own domain or removing Tally's branding.

### Can I stop taking submissions after a contest ends?
Yes. Tally's free plan lets you close a form on a date or once it reaches a certain number of answers.

### What if someone asks me to remove their photo?
Take it down from your accounts and mark the row in your sheet, so nobody posts it again by accident. On Instagram you'd delete the post in the app, because other tools can't do it for you.
