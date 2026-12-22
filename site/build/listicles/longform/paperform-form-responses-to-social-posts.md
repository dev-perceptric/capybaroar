---
title: How to Turn Paperform Responses into Social Media Posts
desc: Turn Paperform responses into social media posts: ask the right questions, get a clear yes to share, and post by hand, from a file or with an automation.
keyword: paperform social media posts
tags: paperform, forms, user-generated content, automation
kind: tutorial
product: claritia
cover: {"type": "flow", "from": ["zapier.com"], "to": ["instagram", "linkedin", "facebook"]}
publish: 2027-03-02T21:51:00Z
---
You can turn Paperform responses into social media posts, often with very little rewriting. A good answer can become a customer story, a tip or a "you asked, we answered" post. Paperform collects the answers for you, and the steps here take them from there to your calendar.

The part that decides whether this works is the form itself. If you ask for a rating from 1 to 10, you'll get a number. If you ask "What nearly stopped you from ordering?", you'll get something people want to read.

::answer
Build a Paperform form with a few open questions, a photo upload and a clear permission question. Send the responses to a spreadsheet, choose the good ones once a week, rewrite each as a short post, and schedule them. Automations can prepare the drafts, but a person should read every one before it goes out.

- Paperform's free plan covers 30 submissions a month, which is plenty for a first try.
- Ask for permission inside the form, so you never have to chase it later.
- Never let raw answers post by themselves, because people sometimes write private things.
::end

## What to Ask in a Paperform Form for Social Media Posts

Ask a few open questions about what the customer wanted, what nearly stopped them and what changed, and then ask if you may share the answers. Keep it short, because people tend to give up on a long form. Here are seven quick questions, two of them optional, that you can paste into Paperform and adjust:

::copy Paperform questions for customer stories
1. What's your first name, and where are you based?
2. What were you trying to do when you found [product or service]?
3. What nearly stopped you from going ahead?
4. What's different now? A small detail is perfect.
5. May we share your answer on our social media pages? (Yes, with my first name and photo / Yes, but keep me anonymous / No, this is only for you)
6. Would you like to add a photo? (Optional)
7. If you'd like us to tag you, what's your handle? (Optional)
::end

Question 3 usually gives the best posts. Other people have the same worry, so an honest answer helps them more than praise does.

Question 5 is the one to keep word for word. It lets someone say yes to the words and no to their name. If you may also use answers in ads or on your website, add that as a separate choice.

Paperform includes conditional logic on every plan, which means a question can appear only when an earlier answer calls for it. It's a kind touch to show the photo and handle questions only to people who said yes to sharing.

## Which Paperform Plan Do You Need?

Paperform's free plan is enough for a first try, since it takes 30 submissions a month and connects to Zapier and Make. These are the parts of [Paperform's plans](https://paperform.com/pricing/) that matter for this job, as listed in December 2026.

| | Free | Pro |
|---|---|---|
| Price | $0 | $59 a month, or $49 a month billed yearly |
| Submissions | 30 a month | Unlimited, under a fair use policy |
| Space for uploads | 100 MB in total | 10 GB |
| Zapier and Make connections | Yes | Yes |
| Webhooks and API | No | Yes |

Photos fill 100 MB quite fast, so on the free plan it helps to download them each week. New accounts start on a trial of Pro, so check which plan your form needs before the trial ends. If you'd like to compare another form builder, we also have a guide to [collecting customer photos with Tally](/blog/ugc-submission-system-with-tally).

## How to Send Paperform Responses to a Spreadsheet

You can send Paperform responses to a spreadsheet with Zapier or Make, two tools that pass information from one app to another. Either one can add a row to a sheet for each new response, and Paperform offers direct connections as well. A spreadsheet is the easiest home for the answers, because you can add your own columns next to them.

Next to the answers, add three columns of your own: **Use it?**, **Post text** and **Date**.

Your weekly look can be short:

1. Skip every row where question 5 says no. Hide them if you can, so nobody uses one by accident.
2. Mark the answers with a real detail in them, such as a place, a number or a small worry.
3. Take out anything private, like an address or the name of someone's child.
4. Write the post in the next column. Keep the person's own words where you can, and don't add claims they didn't make.

## How to Turn a Form Response into a Social Media Post

To turn a form response into a post, build it around one real detail and keep the person's own words where you can. Say you run a small online shop for running shoes. A customer called Marta writes: "I nearly didn't order because I have wide feet and I've sent back so many pairs. These fit on the first try and I ran 5 km without stopping, first time ever."

That one answer can become several posts:

::copy Facebook post example: a customer story | facebook
Marta nearly didn't order from us. She has wide feet, and she'd already sent back so many pairs.

These fit on the first try. Then she ran 5 km without stopping, for the first time ever.

Marta, thank you for telling us. We've been smiling about it all week.
::end

::copy Instagram post example: an answer to a common worry | instagram
"I have wide feet. Will these fit?"

We hear this a lot, so here's how to check at home:

1. [First step of your measuring tip]
2. [Second step]
3. [What to do if you're between sizes]

Save this for your next pair, and ask us below if you're not sure.
::end

::copy Threads post example: a short customer quote | threads
"I've sent back so many pairs. These fit on the first try."

Marta, who has wide feet and now runs 5 km.
::end

If you have twenty answers, an AI assistant can write the first versions. This prompt asks it to leave out anything nobody said.

::prompt Write social media posts from form responses
Below are answers from customers who agreed to be featured. For each one, write a short social post of 40 to 80 words.

Rules:
- Use only facts from the answer. Don't add numbers, results or feelings.
- Keep at least one sentence in the person's own words, in quotation marks.
- If they chose to stay anonymous, write "a customer" and leave out anything that could identify them.
- If an answer is too thin for a post, say so and suggest one question I could ask them.

Answers:
[Paste the answers here]
::end

## How to Schedule Social Media Posts from Paperform

To schedule the posts, copy them into your scheduler if you have a handful a week, or upload them all in a file if you have more. Capybaroar's [bulk screen](/bulk-scheduling) reads a CSV file, which is a plain version of a spreadsheet. Rename your columns like this and each row becomes a post:

::code responses.csv
date,time,channels,text,campaign
2027-05-04,09:30,Facebook,"Marta nearly didn't order from us...",Customer stories
2027-05-06,12:30,Threads,"""I've sent back so many pairs. These fit on the first try.""",Customer stories
::end

Press **Bulk** on the calendar, choose **CSV file** and pick your file. You'll see each row checked before anything is saved, and you can keep them all as drafts. A photo can go in too, with a `media url` column that holds a public link to the file.

::capy week | Schedule customer stories from one file | Bring the answers in from one file, see them beside your other posts, and move any that land too close together. | /bulk-scheduling | See bulk scheduling

## How to Automate Social Media Drafts from Paperform

You can have every approved Paperform response turn into a draft post with Zapier or Make. It takes some setup, so wait until you've done it by hand for a few weeks and know which answers you pick.

In Zapier or Make, start with a new Paperform response and add a filter that only lets a yes through. Then send the text to the [Capybaroar API](/api), which is on every plan. In Make, the HTTP module can do this, and in Zapier, webhooks start on the Professional plan. The message looks like this:

::code POST https://app.capybaroar.com/api/v1/posts
{
  "channel_ids": ["your-channel-id"],
  "text": "The answer to question 4 goes here",
  "mode": "draft",
  "publish_at": "2027-05-10T09:00:00+00:00"
}
::end

Keep `mode` on `draft`. The post then waits on your Capybaroar calendar until someone has read it, fixed it and pressed **Schedule**. If you're choosing between the two tools, we compare them in [Zapier vs Make vs n8n](/blog/zapier-vs-make-vs-n8n-for-social-media-automation).

::product claritia | If you'd like the form, the thank-you email and the monthly newsletter to live together, one workspace for all three saves you a few connections.

## Conclusion

Paperform social media posts begin with a short form that asks open questions and gets a clear yes to sharing. To try yours, pick five customers who like you, send them the form with a short personal note, and see what comes back. If two answers make you want to post them right away, the questions work. If they don't, change question 3 and try five more. It's a pleasant kind of homework, since you get to read nice things about your work.

## FAQ

### Can I use answers from an older form that had no permission question?
Write to those people first and ask. Most will be glad you did, and you'll have a clear yes to keep on file.

### Can the photos go straight from Paperform to Instagram?
It's better to put a person in between. Save the photo, check that you may use it, and add it to the post in your scheduler, where you can also crop it to fit.

### What if I only get negative form responses?
They're useful too. Fix what you can, then post about the change: "Several of you told us our size chart was confusing, so here's the new one."
