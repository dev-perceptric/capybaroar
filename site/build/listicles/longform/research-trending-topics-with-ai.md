---
title: How to Research Trending Topics with AI for Social Media
desc: How to research trending topics with AI in six steps: find trends with Claude or ChatGPT, check the sources, score each topic and turn the best into drafts.
keyword: research trending topics with ai
tags: ai, trends, capybaroar
kind: tutorial
product: arrowsterr
cover: {"type": "search", "network": "x"}
publish: 2027-01-16T20:57:00Z
---
This tutorial shows you how to research trending topics with AI, test whether they're real, and have drafts on your social media calendar the same day. Speed helps here, because a trend is only useful if you can say something about it while people still care.

You'll use two tools together. An assistant with web search, such as Claude or ChatGPT, does the looking. Capybaroar holds your channels, your past results and your drafts. Its built-in agent works with what's in your account and what you tell it, and it doesn't browse the web for trends, so you'll need both. (Capybaroar is our own tool.)

::answer
Connect Capybaroar to Claude or another assistant that can search the web. Ask it for topics your audience is talking about this month, with a link and a date for each. Score the list for fit, timing and what you can add, then ask it to write drafts for the winner and save them to your calendar.

- Skip any topic without a source you can open.
- One trend a week is plenty for most brands.
::end

## What You Need to Research Trending Topics with AI

To research trending topics this way, you need two tools, a short list and about twenty minutes.

- A Capybaroar account. The [14-day trial](/pricing) works, and it doesn't ask for a card.
- An assistant that can search the web. Claude's free plan includes web search and connectors at the time of writing.
- A short list of topics you never want to touch.

## Step 1: Connect Capybaroar to Your AI Assistant

To connect Capybaroar to Claude, open the connectors page in Claude's settings and add a custom connector with this address. Then sign in to Capybaroar and choose your workspace.

::code Capybaroar MCP server address
https://app.capybaroar.com/api/mcp
::end

There's no key to copy this way. If you use another assistant, our [MCP page](/mcp) has the steps for each one, and [this guide to connecting Claude](/blog/how-to-connect-claude-to-your-social-media-calendar-with-mcp) explains every screen.

## Step 2: Collect Topic Ideas from Comments and Search Data

AI finds better trending topics when you give it a few clues first, such as questions from your comments or your own search data. Try spending five minutes on two or three of these:

- **Questions in your own comments.** Open your [Inbox](/social-media-inbox) and look for anything asked twice this week.
- **Google Search Console.** If you've set up your social channels there, it shows [which query themes are trending up](https://developers.google.com/search/blog/2026/07/platform-properties-social-video-guide) for your Instagram, TikTok, X and YouTube posts.
- **Two or three trade sites.** In Capybaroar you can add their RSS feed under **Channels**, **Feeds**. Choose **Drafts** for new items, so each article waits for you as a draft and nothing goes out by itself. Treat these as reading, and delete the ones you don't use.
- **Posts you scroll past.** If you've seen the same idea from four different people, write it down.

## Step 3: Ask AI for Trending Topics with Sources

Ask the AI for a list of trending topics with a link and a date for each one, because old news can easily look like a trend. This prompt does that:

::prompt Find eight trending topics with sources
Use Capybaroar to look at my channels and my posts from the last 30 days, so you know what we cover.

Then search the web for topics that [audience] is talking about right now, in the area of [subject]. Today is [date].

Give me eight topics in a table: the topic, what happened, a link, the date of the source, and why my audience would care. Use at least two different sources for each. If you can only find one, mark it "weak".

Leave out: [topics to avoid]. Leave out anything older than [number] days unless interest is growing. Don't write any posts yet.
::end

Then open the links for the topics you like. It takes a minute, and it helps you avoid posting about something that never happened.

## Step 4: Score Each Trending Topic

To choose a trending topic, give each one 0, 1 or 2 points for the four questions below. A score of 6 or more is worth a post this week.

| Question | 0 points | 1 point | 2 points |
|---|---|---|---|
| Does it touch what you do? | Barely | It's nearby | It's your daily work |
| Is there still time? | It has peaked | A few days | It's just starting |
| Can you add something? | You'd repeat others | An opinion | Your own photos, numbers or story |
| Is it safe for you? | Sad, divisive or legal | A little tricky | No worries |

Say you run a small bike repair shop. A viral clip of a famous rider scores 0 for "can you add something", because you'd only be passing it on. A sudden wave of people asking about winter tire pressure scores 2 everywhere. Fewer people may care about tire pressure overall, and it's still far better for you, because they're people you can help.

The fourth row can overrule the total. If a topic scores 0 for safety, it's kinder to everyone to let it go.

## Step 5: Turn the Best Trending Topic into Drafts

To turn your best topic into posts, stay in the same chat, so the assistant remembers the sources, and ask for one draft for each channel.

::prompt Write one draft for each channel about the topic
Take topic [number]. Write one post for each of these channels in Capybaroar: [channels].

Our angle: [what we know or have seen that others haven't].
Lead with the part that helps the reader. Use only facts from the links you found, and don't state a number without its source.
Put a list of every claim and its link under the posts, so I can check them.

Save them as drafts at my next free queue times. Don't schedule anything.
::end

If you'd prefer to stay inside Capybaroar, paste the topic, your angle and the links into the agent under **Agents**, **New chat** and ask for the same thing. It writes from what you give it, follows your brand kit, and can make a picture for each post. A message usually uses about 8 to 32 AI credits.

::capy week | See trend posts next to your planned posts | Drafts land on your calendar next to everything else you've planned, so you can see whether a timely post fits or whether something should move. | /social-media-calendar | See the calendar

## Step 6: Check and Schedule Your Trending Topic Posts

Before you schedule a post about a trending topic, read it a little more slowly than usual, because the facts may have changed since the morning.

::checklist What to check before a trend post goes out
- You opened the source, and it says what your post says
- The date still makes sense to someone reading tomorrow
- Your own angle is in the first two lines
- Realistic AI pictures are labeled where the network asks for it
- Nothing else on your calendar that day clashes with it
::end

If the topic is moving fast, drag another post to later in the week and give this one the good slot. Then open **Analytics** after a week and see how it did against your normal posts. That tells you whether your audience wants more of this from you.

::product arrowsterr | When a trend turns into a question people keep asking for months, it deserves an article as well, and that's where search data helps you choose.

## How Often Should You Research Trending Topics?

Once a week is usually enough to research trending topics with AI, and a fixed time makes it less stressful. Try running steps 3 and 4 every Monday morning, and feel free to skip a week when nothing scores a 6. Your regular topics will carry you through, and [other ways to find content ideas with AI](/blog/find-content-ideas-with-ai) can fill the gaps. Happy trend hunting.

## FAQ

### Does Capybaroar have a list of trending topics?
No, it doesn't track trends across the networks. It gives your assistant your channels, results and drafts, and the assistant's web search finds the topics.

### Can AI find trending sounds or hashtags?
It can guess, but the answer is often out of date. The network's own app is the best place to check a sound or a hashtag, because that's where it's happening.

### How quickly should I post about a trend?
Within a day or two for news, and within a week or so for a question that's growing. If you need longer than that to say something good, it's fine to skip it.

### Does posting about trending topics help me grow?
It can bring new people in, though they may not stay if the rest of your feed is about something else. Topics close to your daily work tend to bring the right people.
