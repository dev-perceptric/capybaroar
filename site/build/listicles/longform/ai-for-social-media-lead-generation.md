---
title: How to Use AI for Social Media Lead Generation (2027 Guide)
desc: What to hand to AI between a social post and a sale, with prompts to copy, the messaging rules to respect, and a simple way to see if it's bringing leads.
keyword: ai for social media lead generation
tags: ai, lead generation, prompts
kind: guide
product: omniscient
cover: {"type": "funnel"}
heroAlt: People from LinkedIn, Instagram and X narrowing down to one new lead
publish: 2027-01-12T11:28:00Z
---
AI can help you find the people in your comments who are thinking about buying, answer them sooner, and keep track of who's waiting for a reply. This guide shows you which parts of lead generation to hand over, which to keep, and what to paste into Claude or ChatGPT to get going today.

A lead is someone who might buy from you and has shown it in some way: a question about price, a reply to your story, an email address in a form. Many small teams already get leads and then lose a few along the way. Someone asks "do you ship to Ireland?" on a Friday night, and by Monday they've bought from somebody else.

::answer
Use AI for the reading, sorting and first drafts, and keep people in charge of promises and prices. In practice, that means AI helps you:

- plan posts around the questions your buyers ask,
- pick buying questions out of a pile of comments,
- draft quick, personal replies for you to check,
- turn a conversation into a short note for your sales list.
::end

## Where AI helps between a post and a sale

It's easier to see where AI fits when you lay out the whole path. Here's how it looks for a small company that sells standing desks.

| Step | What usually goes wrong | What AI can do | What stays with you |
|---|---|---|---|
| Plan the post | You write about the product, and buyers ask about something else | Group real customer questions into post ideas | Choosing which ones are true and useful |
| Spot interest | "How much for ten?" sits under 60 heart emojis | Sort comments by what the person wants | Checking the ones it wasn't sure about |
| Reply | The answer comes two days later | Draft a reply in your voice | The price, the promise and the send button |
| Qualify | You spend an hour with someone who can't buy | Suggest one friendly question to ask | Reading between the lines |
| Hand over | The sales team gets a screenshot | Write a four-line summary | Deciding who calls, and when |

Speed is the part worth fixing first. In Sprout Social's 2025 Index, [about three quarters of people](https://sproutsocial.com/insights/social-media-customer-service-statistics/) said they expect a brand to answer on social within 24 hours or sooner. An AI draft that's waiting when you open your laptop makes that a lot easier to keep up.

## Plan posts that bring in buying questions

Posts that get leads tend to answer something a buyer is already wondering about. You probably have those questions in your inbox, your call notes and your reviews. The slow part is reading them all, and that's a job AI is good at.

::prompt Turn customer questions into posts
You're helping me plan social posts that attract people who may want to buy.

We sell: [product or service, and who it's for].

Here are real questions from customers, copied from emails and comments:
[paste 20 to 40 questions, with names removed]

1. Group them by what the person is worried about.
2. For the three biggest groups, write one post idea each that answers the worry honestly.
3. For each idea, suggest one easy next step a reader could take, such as asking a question or getting a price list.

Use only facts from my questions and notes. If an answer needs a number I haven't given you, leave a blank in brackets.
::end

The last line is there because AI likes to fill gaps. A blank in brackets is much easier to catch than a made-up delivery time.

Once you like the ideas, put them on a calendar straight away, or they tend to stay in the chat. Capybaroar's [AI agent](/ai-social-media-agent) can write them as posts for each of your channels and save them as drafts. If you'd like more ideas for this stage, our [lead generation strategies](/blog/social-media-for-lead-generation-11-strategies) go wider than AI.

## Find the buyers in your comments

Under a popular post, a real buying question can hide among dozens of friendly ones. Once or twice a day, you can paste the new comments into an assistant and ask it to sort them.

::prompt Sort comments by buying interest
Here are the new comments on our posts: [paste comments].

Put each one into a group:
- Ready to buy: asks about price, stock, delivery, booking or a demo
- Curious: asks how it works or whether it fits their case
- Customer: already bought and needs help
- Friendly: praise, emojis, tagging a friend
- Not for us: spam or off topic

Show "Ready to buy" first, with the exact words the person used. If you aren't sure about one, put it in a group called "Please check" and tell me why.
::end

The words people use are often small. "Asking for my office", "is this available in oak" and "do you do trade prices" are all worth a quick reply. We list more of them in [buying signals in social media comments](/blog/buying-signals-in-social-media-comments).

If you've connected Capybaroar to Claude through its MCP server, you can skip the pasting. The assistant can read the open comments on the channels Capybaroar's [Inbox](/social-media-inbox) covers, such as Instagram, Facebook, LinkedIn Pages and YouTube, and suggest a reply to each.

::capy inbox | Find the "how much is it?" before it goes cold | Comments from your channels arrive in one list, and Suggest reply writes a first draft in your brand's voice for you to edit and send. | /social-media-inbox | See the inbox

## Write replies that sound like you

A good first reply does two small things: it answers the question in public, so others can see it, and it makes the next step easy. AI drafts often answer well and then add a sales pitch. Asking for a length usually fixes that.

::prompt Draft a reply to a buying question
Write a reply to this comment: "[comment]"

Our answer is: [the facts, such as price, sizes, delivery times].

Keep it under 40 words. Answer the question first. Then offer one next step: [send a link, book a call, message us]. Sound like a helpful shop owner, and leave out hashtags and emojis.
::end

Read it out loud before you send it. If you'd feel odd saying it to someone at the counter, change that bit.

## Respect the rules on private messages

This is where well-meant automation gets accounts into trouble, so it's worth going slowly. On Instagram, Meta lets a business app send [one private reply to a comment, within 7 days](https://developers.facebook.com/docs/messenger-platform/instagram/features/private-replies). You can only send more if the person writes back, and then you usually have [24 hours](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/messaging-api) from their last message.

LinkedIn is stricter about tools. It says that using [unauthorized tools can lead to limits on your account](https://www.linkedin.com/help/linkedin/answer/a1340567), and a bot that sends connection requests or messages for you may well fall under that. AI that helps you write a message you send yourself is a much safer way to work.

A comment also isn't a sign-up. If you'd like to email someone, ask them first, since privacy rules in many countries expect it.

## Hand warm leads to sales with a useful note

When someone's ready to talk, the next person needs the story in a few seconds. This is a lovely small job for AI, because it only has to shorten what's already there.

::prompt Turn a chat into a handover note
Here's a conversation with a possible customer: [paste it].

Write a note for our sales person in four lines:
1. Who they are and where we met (post, comment or message)
2. What they want, in their own words
3. Anything that could stop them from buying
4. The next step we promised, and by when

Don't guess. If something is missing, write "not mentioned".
::end

Then put it in one place that everyone checks. A spreadsheet is fine at first. When you're juggling more than a handful at once, a CRM (a tool that keeps contacts and deals) will remember the follow-ups for you.

::product omniscient | Once replies and comments turn into real conversations, you'll want one place that shows who's waiting, what they asked for and who's calling them back.

## Check whether it's working

It's tempting to count likes, because they're easy to see. For leads, four numbers tell you more, and you can keep them on a sticky note:

- How many buying questions you got this week
- How long the first reply took, on average
- How many of those people took the next step
- How many became customers

Say you had 12 buying questions, replied to all of them within a day, and 5 people booked a call. Next month, try to improve only one of those numbers. If your replies are quick but few people take the next step, your offer may need work more than your AI does.

::tool utm-builder | Free UTM link builder | Label the links in your replies, so you can tell which post or comment brought someone to your site

## Your first three evenings

On the first evening, collect 20 customer questions and run the first prompt. On the second, sort last week's comments and answer anyone who's still waiting, with an honest "sorry for the slow reply". On the third, write down your four numbers. That's a real system already, and the people who asked will be glad you came back to them.

## FAQ

### Can AI find leads on social media by itself?
Some tools offer that, especially for LinkedIn. Check the network's rules before you connect one, because accounts can be limited for using tools the network hasn't approved.

### Should I tell people they're talking to AI?
If a bot is answering without a person, yes. Meta notes that automated chats may have to say so in some places, such as California and Germany, and it's a kind thing to do anywhere.

### Which AI is best for this?
Claude and ChatGPT can both handle the prompts on this page. What helps more is giving it real customer questions and your true prices to work from.

### Is it safe to paste customer messages into an AI chat?
Take out names, emails and phone numbers first. If your company has rules about customer data, check them, since some plans and settings treat your chats differently.
