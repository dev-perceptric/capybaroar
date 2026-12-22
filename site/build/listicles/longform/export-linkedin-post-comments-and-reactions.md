---
title: How to Export LinkedIn Post Comments and Reactions
desc: How to export LinkedIn comments: what LinkedIn lets you download, how to save comments from one post by hand, and a prompt that sorts them for you.
keyword: export linkedin comments
tags: linkedin, comments, export, analytics
kind: tutorial
product: omniscient
cover: {"type": "inbox", "networks": ["linkedin", "instagram", "facebook", "youtube"], "mix": true, "bg": "yolk"}
publish: 2027-03-05T16:15:00Z
---
The comments under a good LinkedIn post can hold sales leads, new post ideas and honest feedback, so it makes sense to want to export LinkedIn comments to a spreadsheet. This guide shows you which files LinkedIn will give you, and a simple way to save the parts it won't.

You should know one thing before you go looking for a button. LinkedIn's help pages don't describe an export with the names of people who commented on or reacted to your post. There are safe ways around that, and we'll go through each one.

::answer
LinkedIn lets you export the **results** of your posts, and a list of the comments and reactions **you** made. It doesn't describe a download for other people's comments on your posts.

- **For totals:** click **Export** in your post analytics.
- **For your own comments and reactions:** request them under **Download your data**.
- **For names and comments on one post:** open the post and copy them into a sheet by hand.
::end

## Can You Export LinkedIn Comments?

You can export the comments you've written on LinkedIn, but LinkedIn doesn't describe an export of the comments people leave on your posts. Here's the best route for each thing you might want:

| What you're after | Best route | What you get |
|---|---|---|
| Results for each of your posts | Post analytics, **Export** | A spreadsheet of numbers, with no names |
| Comments you've written on other posts | Download your data, **Comments** | A list with your own comments |
| Reactions you've given | Download your data, **Reactions** | Type, date and link to the post |
| What people wrote under your post | Copy by hand | A sheet you build yourself |
| Who reposted your post | Open the reposts list on the post | Names on screen, with no download |

It's easy to pick the wrong one. The **Comments** file sounds like the replies from your readers, and it's really a record of the comments you wrote.

## How to Copy LinkedIn Comments into a Spreadsheet

To copy LinkedIn comments into a spreadsheet, open the post on a computer and paste each comment into its own row. This is the slow part, so choose a post that earned it. For most posts, you're looking at a few minutes of copying.

1. Open the post on a computer, where it's easier to have a spreadsheet beside it.
2. Open all the comments, including the replies underneath them, before you copy anything. LinkedIn may show only some of them at first.
3. Make a new sheet and paste in the header row below.
4. Copy each comment in, one per row. Skip the ones that only say "congrats", unless you need a full record.
5. Fill in the last two columns while you remember the conversation. That's what makes the sheet useful later.

::code Header row for a LinkedIn comments spreadsheet
Date,Name,Job title or company,Comment,Post topic,Type,Next step
2027-03-05,Example Person,Office manager at a dental clinic,"Does this work for two locations?",Scheduling,Question,Answer and ask about their setup
::end

For **Type**, four words are enough: question, idea, objection or praise. An objection is a doubt that stops someone from buying, such as "our staff would never use it", and it's often the most useful kind to collect.

### How to save LinkedIn reactions and reposts

Reactions tell you less than comments do, so it's fine to be choosy. Open the list of people who reacted from the count under your post, and write down anyone you'd like to talk to.

For reposts, [select the "reposts" link](https://www.linkedin.com/help/linkedin/answer/a525047) at the lower right of the post. A window opens with the people who shared it. Private shares don't appear there, so your real number may be higher. We go through this in [finding who shared your LinkedIn post](/blog/find-who-shared-your-linkedin-post).

## How to Export Totals for All Your LinkedIn Posts

To export totals for your LinkedIn posts, use the **Post performance** table in your analytics. If you want to know which posts start conversations, totals are all you need. Here's how it works for a profile, [at the time of writing](https://www.linkedin.com/help/linkedin/answer/a704175):

1. On a computer, click the **Me** icon and select your profile card.
2. Scroll to **Analytics** and click **Show all**.
3. Find the **Post performance** table and click **Load more** until every post you want is showing.
4. Click **Export** to get a CSV file, then check which columns you got before you plan any charts.

For a company Page, open **Analytics** in the admin view, choose **Content**, and click **Export**. Our guide to [exporting LinkedIn analytics](/blog/how-to-export-linkedin-post-analytics) explains what to do with the numbers.

## How to Download Your Own LinkedIn Comments and Reactions

To download the LinkedIn comments and reactions you've made, request them under **Download your data** in your settings. This file is handy if you comment a lot and want to reuse your best lines as posts.

1. On a computer, click the **Me** icon, then **Settings & Privacy**.
2. Choose **Data Privacy** in the left menu.
3. Under "How LinkedIn uses your data", click **Download your data**.
4. Tick **Comments**, **Reactions** or both, and request the archive.

LinkedIn emails you when it's ready. [Its help page](https://www.linkedin.com/help/linkedin/answer/a1339364) gives a few different waiting times, so allow up to a couple of days. After that you have 72 hours to download it.

## How to Collect Comments from a LinkedIn Company Page

To collect comments from a LinkedIn company Page, connect the Page to an inbox tool, so new ones come to you. Capybaroar, our own tool, collects comments and replies on your LinkedIn Page posts in one [inbox](/social-media-inbox), where you can search them, answer them and mark them done. It looks back up to seven days, so it's a way to keep up from now on and won't bring in last year's posts.

There's no export button in the inbox itself. You can connect Capybaroar to [Claude](/claude) or ChatGPT, though, and ask it to read your inbox and put the comments in a table. Tools like ours can't read the comments on a personal profile, so for those you'll still be copying by hand.

::capy inbox | LinkedIn Page comments in one inbox | Capybaroar shows new comments on your LinkedIn Page next to the ones from your other channels. Answer them there, and find an older one by searching for a word. | /social-media-inbox | See the inbox

## Are LinkedIn Comment Export Extensions Safe?

It's best to be careful with LinkedIn comment export extensions, because LinkedIn can limit accounts that use them. These browser add-ons promise every commenter in one click, and they work by copying LinkedIn's pages automatically, which is called scraping. [LinkedIn doesn't allow it](https://www.linkedin.com/help/linkedin/answer/a1340567) with unauthorized tools. For one post, copying by hand is safer and doesn't take long.

It's also kind to think about the people on your list. They commented on a post and didn't sign up for a sales campaign, so a personal reply is fine, and adding them to a mailing list without asking isn't.

## How to Analyze LinkedIn Comments with AI

To analyze LinkedIn comments with AI, paste them into an assistant such as Claude or ChatGPT once your sheet has 20 rows or more, and ask it to find the patterns. Take out names first if you don't need them, since the assistant only needs the words.

::prompt Sort the comments on my LinkedIn posts
Below are comments people left on my LinkedIn posts. I help [who you help] with [what you do].

1. Sort them into questions, objections, ideas and praise.
2. List the questions that came up more than once, with how many times.
3. For each objection, tell me what the person seems worried about.
4. Suggest three LinkedIn posts that answer the most common questions. Give me a first line for each.
5. List the comments that look like someone may want to buy, and say why.

Use only what's in the comments. If something is unclear, say so.

[Paste your comments]
::end

Then reply to the people in that last group within a day or two, while they still remember writing to you.

::product omniscient | If several of the people in your sheet could become customers, a CRM will keep their question, your answer and the next step together better than column G can.

## Conclusion

You can export LinkedIn comments you wrote yourself, and copying is the safe way to keep the ones other people leave on your posts. To try it, choose the post with the most comments from the last three months and fill in the sheet for that one alone. You'll find out quickly whether this is worth doing every month. Even if you never build a second sheet, you'll have a handful of questions to answer in public, and those make some of the easiest posts you'll ever write.

## FAQ

### Can a scheduling tool export comments from my LinkedIn profile?
Usually not. LinkedIn restricts access to members' posts through its [official API](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview), which is the approved way for tools to connect, and says it isn't taking new requests for that access.

### Can people in the EU export more LinkedIn data?
LinkedIn offers [data portability tools](https://www.linkedin.com/help/linkedin/answer/a566336) for members in the EU, the wider European Economic Area and Switzerland. They're meant for developers and cover your own data.

### Can I see LinkedIn comments that someone deleted?
No, once a comment is gone it won't be on the post to copy. If a discussion matters to you, save it within a few days.

### Do I need permission to use a LinkedIn comment as a testimonial?
It's best to ask. A short message such as "May we quote this on our website?" takes a minute, and people are usually happy to say yes.
