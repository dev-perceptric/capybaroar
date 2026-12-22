---
title: How to Design an AI Social Media Strategy (With Prompts)
desc: Build a one-page social media strategy with AI. What to gather first, four prompts to copy, which jobs to keep for yourself, and how to check it monthly.
keyword: ai social media strategy
tags: ai, strategy, content planning
kind: guide
product: arrowsterr
cover: {"type": "agent", "ai": "claude", "networks": ["tiktok", "linkedin", "facebook"], "mix": true, "bg": "yolk"}
heroAlt: A chat with Claude filling a calendar with posts
publish: 2027-01-30T19:39:00Z
---
A good AI social media strategy fits on one page, and you can write yours with a chat assistant and a few things you already know about your customers. You'll leave with four prompts to copy, a one-page plan to fill in, and a clear split between the jobs AI can take and the ones that need you.

People mean two things by this phrase. Some want AI to help them write a strategy, and others want a plan for how their team uses AI day to day. You'll need both, so we'll do them in that order.

::answer
Start with one goal, one audience and your own past results. Ask AI to find patterns and suggest content themes, then choose the final plan yourself. Write down which jobs AI does, who checks its work, and how you label AI pictures and video. Review the page once a month.

- AI is a strong sorter and a fast first drafter.
- Goals, claims about your product and the final "yes" stay with a person.
::end

## Gather your material before you open a chat

If you ask an assistant for "a social media strategy for a gym", you'll get a plan that would suit any gym in the world. That's nobody's fault, because it only knows what you tell it. Half an hour spent collecting the list below usually improves the answers more than a clever prompt does.

::checklist What to have ready
- One business goal for the next three months, such as filling a beginner course
- Ten real questions customers asked you, in their own words
- Your last 20 to 30 posts with their numbers
- Two or three posts that sound exactly like you
- The hours you can honestly give to social each week
- Anything you must not say, such as health claims or prices that change
::end

The hours line is easy to skip, and it's the one that saves plans. A strategy built for ten hours a week falls apart fast when you have three.

## Four prompts that build the plan with you

Use these in one chat, in this order, so each answer builds on the last. They work in Claude, ChatGPT and similar assistants. Both [Anthropic](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) and [OpenAI](https://help.openai.com/en/articles/10032626-prompt-engineering-best-practices-for-chatgpt) advise being clear and giving enough context, which is why the first prompt is mostly your material.

::prompt 1. Find the patterns
You are helping me plan social media for [business], which sells [offer] to [audience].

My goal for the next three months: [goal].
My weekly time for social: [hours].

Below are my last [number] posts with their numbers, and ten questions customers asked me.

[paste posts and numbers]
[paste questions]

Tell me:
1. Which topics and formats did best, with the posts that show it.
2. Which customer questions I have never answered in a post.
3. What you can't tell from this data.

Don't suggest a plan yet.
::end

::prompt 2. Suggest content themes
Based on what you found, suggest five content themes for my goal.

For each theme give me: the customer question behind it, three post ideas, the format that suits it, and why it helps with [goal].

Mark any idea that needs a fact, photo or permission I'd have to get first.
::end

::prompt 3. Pick channels and a pace
I can use these channels: [list]. I have [hours] a week.

Suggest one main channel and at most one second channel. Say why, using my results. Then propose a weekly rhythm I could keep up during a busy month, and say what I should stop doing.
::end

::prompt 4. Look for the weak spots
Now read the plan as a doubtful colleague would. What is most likely to fail in the first six weeks? Which parts are guesses? What is the smallest test that would show whether the main theme works?
::end

The fourth prompt often gives the most useful answer. Assistants tend to agree with you, so it helps to ask for the doubts out loud.

## Decide which jobs AI does

This is the second meaning of the phrase, and it deserves a few lines on your page. When nobody has agreed on it, one person ends up fixing drafts that another person thought were finished.

| Job | Let AI do | Keep for a person |
|---|---|---|
| Ideas | Turn questions and notes into a long list | Choose the ones worth making |
| Drafts | First version, plus one for each network | Facts, prices, names and jokes |
| Pictures and video | Simple graphics and backgrounds | Anything that shows real people or real work |
| Timing | Suggest hours from your past results | Move posts when the news is sad or busy |
| Replies | Suggest an answer | Complaints, refunds and anything personal |
| Reports | Summarize what changed | Decide what to do about it |

A good rule is to let AI handle work you could undo. OpenAI's [guide to building agents](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf) gives similar advice, and suggests a person stays involved for high-risk actions or ones you can't take back. A public post sits somewhere in between, so we'd keep a read-through on every one.

## Add your rules for AI pictures and video

Networks have started to care about this, and a missing label can cost you reach. Since December 2026, realistic AI content on Instagram that could be mistaken for a real photo needs a label, and [unlabeled posts can stop being recommended to new people](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/). YouTube also asks you to [disclose realistic AI-made or altered scenes](https://support.google.com/youtube/answer/14328491), though it doesn't ask for that when AI only helped with a script or a title.

One sentence on your page is enough: "If a stranger could think it's a real photo or a real event, we label it." If you'd like your drafts to keep your own sound as well, our guide to [keeping your brand voice when you use AI](/blog/how-to-keep-your-brand-voice-when-using-ai-for-social-posts) covers that part in detail.

## Put it all on one page

Here's the page itself. Fill in the brackets with the answers you chose, and keep it somewhere the whole team can see.

::copy Your one-page AI social strategy
Goal until [date]: [one result, with a number]
Who we're talking to: [one group, in their own words]
Main channel: [channel]. Second channel: [channel or none]
Themes: [theme 1], [theme 2], [theme 3], [theme 4]
Weekly rhythm: [number] posts, made on [day]
AI does: [jobs]
A person does: [jobs]
Who says yes before a post goes out: [name]
We label AI pictures and video when: [rule]
We never post about: [list]
We check results on: [first Monday of the month]
We'll know it works when: [number to watch]
::end

As an example, say you run a climbing gym and want 40 people in the beginner course by April. Your themes might be first-visit nerves, simple technique, member stories and what a class looks like. Your number to watch would be course bookings from social, because likes won't fill the course on their own.

## Move the plan onto a calendar

A plan in a document is easy to forget by week two. Turning it into dated drafts keeps it alive, because you can see the gaps.

::capy agent | Turn the page into a week of drafts | Paste your one-page plan to the agent and ask for next week. It reads your channels and recent posts, writes the drafts and leaves them on your calendar for you to check. | /ai-social-media-agent | See the agent

Capybaroar is our own tool, and this is the job we built it for. You can store your voice and the words you avoid in a brand kit, so every draft starts closer to how you talk. On the Pro and Agency plans you can also [ask for an approval](/post-approval) before a teammate's post goes out, which puts the "who says yes" line of your page into practice. If you'd like to see the planning steps up close, we wrote about [how agents plan a week of posts](/blog/how-ai-social-media-agents-plan-posts).

## Check the plan once a month

Give a theme about four to six weeks before you judge it, since a single post can do well or badly by luck. Then look at two numbers: the one tied to your goal, and your engagement rate, which is the share of people who reacted, commented or clicked after seeing a post.

It helps to know what's normal on each network before you compare them. These are the middle values from a study of more than 52 million posts, and they're rounded:

::bars Median engagement rate in 2025 | % | Buffer, 2026 | https://buffer.com/resources/state-of-social-media-engagement-2026/
LinkedIn | 6.1
Facebook | 5.6
Instagram | 5.4
TikTok | 4.5
Pinterest | 3.9
Threads | 3.6
X | 2.8
::end

Buffer counts engagement a little differently on each network, so treat the chart as a rough guide. Your own last three months are a better yardstick. When you change something, try to change one thing at a time, or you won't know what made the difference.

::product arrowsterr | The customer questions you collected for this plan are also what people type into Google and ChatGPT, so they can become articles as well as posts.

## Fill in the first three lines today

Write your goal, your audience and your main channel on the page before you close this tab. Those three lines do most of the work, and the prompts can help you with the rest tomorrow. If you want help seeing the result on a calendar, the [14-day trial](/pricing) of Capybaroar doesn't ask for a card. Good luck with it, and be patient with your first month.

## FAQ

### Can AI write my whole social media strategy?
It can write something that looks complete, but it will have to guess your goal, your limits and what your customers care about. You'll get a far better plan when you bring those yourself and let AI do the sorting and drafting.

### Which AI tool is best for planning social media?
Any capable chat assistant can handle the four prompts above. Once you want the plan to turn into posts, it helps to use one that connects to your calendar. Capybaroar works with Claude and ChatGPT for that, and it also has its own agent.

### How often should an AI social media strategy change?
Look at it monthly and rewrite it about every quarter. Small tweaks are fine in between, but a new direction every week makes it hard to learn anything.

### Is it safe to paste customer comments into an AI chat?
Take out names, email addresses and anything private first. The question itself is what you need for planning, so you lose nothing by removing the person.
