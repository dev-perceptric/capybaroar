---
title: AI Comment Summary: How to Summarize Comments with AI
desc: How to make an AI comment summary that fits on half a page: four prompts to copy, a sample summary, and a quick way to check that the AI got it right.
keyword: ai comment summary
tags: ai, comments, prompts, analytics
kind: guide
product: arrowsterr
cover: {"type": "inbox", "networks": ["instagram", "facebook", "linkedin", "youtube"], "mix": true}
publish: 2027-03-06T15:09:00Z
---
Three hundred comments can fit on half a page, and that half page can change what you post next week. An AI comment summary can do that for you, as long as you ask for the right things and check the answer before you show it to anyone.

Below you'll find how to collect the comments, four prompts, an example, and a five-minute check that catches most mistakes.

::answer
An AI comment summary is a short report, written by an assistant such as Claude or ChatGPT, that tells you what people said under your posts. To make a useful one, paste the comments with the post they belong to, ask for themes with a count and a real quote for each, and ask what needs an answer today.

The counts and the quotes matter most, because they let you check the work.
::end

## When to Use an AI Comment Summary

An AI comment summary is worth making when there are more comments than you can easily read and remember. If a post gets twelve comments, read them yourself. It takes two minutes, and you'll enjoy most of them. A summary starts to pay off in situations like these:

- One post took off, and the comments keep coming.
- You launched something and want to know what confused people.
- You report to a client or a boss who asks, "So what are people saying?"
- You've had a rough day online and need to see how much of it is one loud thread.

Say you run a small museum and post about a new ticket price. You see angry comments first and assume everyone hates it. A summary might show that most of them are parents asking whether under-fives still get in free. That's a different problem, with a much easier fix.

## How to Collect Comments for an AI Summary

To get comments ready for an AI summary, copy them together with the post they belong to, because "I'd never pay that" means nothing without it.

1. Choose your window, such as one post or the last 7 days.
2. Gather the comments. For one post, copying from the app works. For several networks at once, an inbox tool (one list of comments from all your channels) saves a lot of scrolling.
3. Number them, so you can find any comment the AI mentions.
4. Take out names, handles, emails and phone numbers. You don't need them for a summary, and it's kinder to the people who wrote them.
5. Keep replies under the comment they answer, or the summary may count an argument as many separate opinions.

If you use Capybaroar with Claude, you can skip steps 2 and 3. Its [MCP server](/mcp) (the part that lets AI apps work with your account) lets the assistant list the comments in your Inbox, open or done, on Instagram, Facebook, LinkedIn Pages, Threads, Bluesky and Mastodon. YouTube comments stay in Capybaroar's own Inbox, so for those you'd copy and paste. It looks at recent posts and keeps finished items for 180 days, so it works well for this month's comments and won't reach back to your first post. On LinkedIn you can also [export comments and reactions](/blog/export-linkedin-post-comments-and-reactions).

## AI Comment Summary Prompts for Claude or ChatGPT

These four prompts cover one busy post, a weekly round-up, a launch day and a wave of negative comments. They all ask for counts, and the first two ask for exact quotes as well. Please keep those parts in, because they let you check the answer.

::prompt Summarize the comments on one post
Here's a post and its comments.

Post: [paste the post]
Comments: [paste numbered comments]

Write a summary I can read in one minute:
1. One sentence on the overall mood, with a rough split of positive, neutral and negative.
2. The three to five things people talked about most. For each, give the number of comments and one exact quote with its comment number.
3. Questions nobody has answered yet, with their numbers.
4. Anything urgent, such as a safety issue or an upset customer.

Only use what's in the comments. If fewer than three people mention something, don't call it a theme.
::end

::prompt Weekly comment summary across channels
Here are this week's comments from [networks], each marked with its network and post.

Tell me:
- What people asked most often, across all channels
- What people on one network said that nobody said on the others
- Two things people liked, with an exact quote each
- Two things that bothered them, with an exact quote each
- One post idea for next week that answers the most common question

Keep it under 250 words. Put the number of comments behind each point.
::end

::prompt Comment summary for a launch day
We launched [product] today. Here are the new comments since [time].

List only what I need to act on:
- Problems people report, grouped, with how many mention each
- Anything we said that seems unclear or wrong
- Questions we should add to our FAQ

Mark each item "now", "today" or "later". Skip the praise, I'll read that tonight.
::end

::prompt Summary of negative comments
These comments came in after [what happened]. I want to understand the criticism fairly.

1. Separate comments about what we did from comments about something else.
2. For each complaint, describe it the way the person would, without softening it.
3. Tell me how many different people are writing, and whether a few of them wrote many of the comments.
4. Say which points are correct, based on these facts: [paste the facts].

Don't write a reply yet.
::end

A summary of negative comments can be uncomfortable to read. It helps to have a colleague next to you, and to wait an hour before you answer anyone.

## AI Comment Summary Example

A good AI comment summary gives the overall mood, the main themes with a count and a quote for each, and the questions still waiting for an answer. Here's a made-up example for the museum.

::copy Example AI comment summary for one post
Post: New ticket prices from April. 214 comments, read on Tuesday.

Mood: mixed. Roughly 35% positive, 40% neutral questions, 25% negative.

What people talked about
- Are under-fives still free? 61 comments. "Do I have to pay for my 3 year old now?" (#18)
- Price compared with the zoo. 34 comments. "Still half of what the zoo costs" (#92)
- Members' tickets. 22 comments. "Does my yearly pass go up too?" (#140)

Still waiting for an answer: 17 questions, mostly about under-fives.

Urgent: one visitor says the lift was broken on Sunday (#77).

Suggested next step: add "Under-fives are still free" to the post and pin a comment with it.
::end

Notice how small the next step is. A summary that ends in one clear action tends to get used, while one that ends in "engagement was strong" gives nobody anything to do.

## How to Check an AI Comment Summary for Mistakes

To check an AI comment summary, look up each quote in the original comments and count one theme yourself. AI is good at sounding certain, and it can merge two different complaints, round a number in a flattering direction, or tidy up a quote until it says something new.

::checklist AI comment summary checklist
- Search for each quote in the original comments, and make sure it's word for word
- Pick one theme and count it yourself, since you'll quickly see if the numbers are far off
- Read ten comments at random and ask whether the summary would surprise the people who wrote them
- Look at the negative ones again, in case something serious was called "minor feedback"
- Add the date and how many comments you included
::end

If the count is off, ask the assistant to list the comment numbers behind each theme. That usually makes it count properly, and it gives you a way to look for yourself.

For very long lists, it's better to work in parts, because a smaller batch is easier to check. Try 100 comments at a time, then ask for a summary of the summaries. Anthropic also suggests putting [long material at the top and your question at the end](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), so paste the comments above your instructions when there are many.

## How to Use a Comment Summary to Plan Posts and Fix Problems

To use a comment summary well, send each part to the person who needs it. Your support team wants the problems, whoever writes the posts wants the questions, and your boss wants one sentence with a number in it. You can ask for all three versions from the same comments.

Questions are the most useful part for your calendar. If 61 people ask about under-fives, that's a post, a line in your bio and probably a sign at the door. In Capybaroar you can hand the list to the [AI agent](/ai-social-media-agent) and ask it to draft a post for each question, then place them over the next few weeks.

Problems need a faster route. If you'd like each one to reach the right person as it comes in, [sorting and tagging comments with AI](/blog/ai-comment-moderation) is a good next step.

::capy agent | Turn questions from comments into draft posts | Give the agent the questions from your summary, and it writes a post for each one and saves them as drafts for you to read. | /ai-social-media-agent | Meet the agent

::product arrowsterr | The questions that fill your comments are often the ones people type into Google and ChatGPT, so your summary doubles as a list of articles to write.

## Conclusion

An AI comment summary is most useful when you give it numbered comments, ask for counts and quotes, and check a few of them before you share it. For your first one, try the first prompt on the last post that got more comments than you expected. Check two quotes, answer the questions still waiting, and send the half page to one colleague. Late replies are fine, by the way. Most people are happy to hear from you at all.

## FAQ

### Can AI summarize comments on YouTube or Instagram?
Yes, once it has the text. You can paste the comments in, or connect a tool that reads them, such as Capybaroar for the posts on your own channels. On its own, an assistant usually can't open your comment section.

### How many comments do I need for an AI summary?
Around 50 is where a summary begins to save time. Below that, reading them yourself is quicker and you'll remember more.

### How accurate is the positive and negative split in an AI comment summary?
It's best treated as a rough guide. Sarcasm, jokes and emojis are hard to score, so rely more on the themes and quotes.

### Can I share an AI comment summary with a client?
Yes, and clients tend to like them. Remove people's names, say how many comments you read, and mention that AI helped with the first draft.
