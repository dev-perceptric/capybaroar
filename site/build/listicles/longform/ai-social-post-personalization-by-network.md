---
title: How to Personalize Social Media Posts with AI by Network
desc: How to personalize social media posts with AI for LinkedIn, Instagram, X, Threads and Pinterest: a network cheat sheet, two prompts and a full example.
keyword: personalize social media posts with ai
tags: ai, cross-posting, copywriting
kind: guide
product: arrowsterr
cover: {"type": "repurpose", "from": "text"}
publish: 2027-03-07T10:07:00Z
---
The same announcement can feel right at home on five networks when you change its length, its first line and what it asks people to do. You can personalize social media posts with AI this way, as long as you tell it what each network expects.

What it can't do is guess which facts must stay the same. So the method below fixes the facts first, then lets the wording move.

::answer
To personalize posts with AI, write one plain version with every fact in it, give the AI a short sheet describing each network and your voice, and ask for one version per network. Then check that the facts match across all of them before you schedule.

- Change the length, opening line, tone, tags and call to action.
- Keep dates, prices, names and claims the same.
- Start with the two networks where most of your readers are.
::end

## What to Change in a Post for Each Social Network

For each social network, you'll usually change the length, the first line, the tone, the tags and what you ask people to do. These limits come from the networks' documentation and published guides, read in December 2026. The last column is our advice, and you'll adjust it once you know your own followers.

| Network | Text limit | What to change |
|---|---|---|
| LinkedIn | 3,000 characters | Say what you learned or decided, and give the reasoning. Leave a line of space between ideas |
| Instagram | 2,200 characters | The picture carries the message, so let the caption add to it. Put the main point in the first line |
| X | 280 characters | One thought. A link counts as 23 characters however long it is, and an emoji counts as 2 |
| Threads | 500 characters | Sound like you're starting a chat. One topic tag per post |
| Bluesky | 300 characters | Close to X in length, and links and hashtags count toward the limit |
| Pinterest | 100 for the title, 500 to be safe for the description | Use the words someone would search for |

Hashtags need extra care, because old advice is everywhere. In December 2025, Instagram [began limiting posts to 5 hashtags](https://betanews.com/2025/12/19/instagram-puts-a-limit-on-hashtag-usage/), down from 30. An AI trained on older guides may still hand you a block of thirty, so put the number in your instructions. (If you're wondering whether they still help at all, see [our hashtag guide](/blog/hashtag-strategy-do-hashtags-still-matter).)

LinkedIn has its own thing to watch. In March 2026 it said it's [showing less engagement bait](https://news.linkedin.com/2026/ImprovingTheFeed), such as "comment to agree" lines. If the AI ends your post with one of those, a real question about the topic will serve you better.

## How to Prepare a Post for AI to Personalize

Before you personalize a post with AI, write a plain version that lists every fact once. It's tempting to write a finished LinkedIn post and ask the AI to cut it down for the rest, but that tends to produce four shorter LinkedIn posts. A plain list of facts works better, because no network's habits are baked in yet.

Say you teach Spanish online and you're opening an evening class. Your plain version might be:

::copy Plain version of a post
New beginner class, Tuesdays 7 to 8 p.m. (Madrid time), starts May 4, runs 8 weeks.
Max 6 people, on video. Price: 120 euros.
Why: beginners told me big classes make them too shy to speak.
What's different: you talk in every single lesson, from the first one.
Sign up: [link]. Closes April 27.
::end

It isn't pretty, and it doesn't need to be. Having every fact in one place makes checking easy later.

## AI Prompt to Personalize Social Media Posts

This AI prompt turns your plain version into one post for each network and tells the AI to leave the facts alone.

::prompt Rewrite one post for each social network
Rewrite the plain version below for these networks: [LinkedIn, Instagram, X, Threads].

Our voice: [three words, plus one post you're proud of]

Rules for each network:
- LinkedIn: 80 to 150 words. Start with the reason behind the news. Short paragraphs. End with a real question or the link. No "agree?" endings.
- Instagram: 60 to 120 words. First line makes sense on its own. Say what the picture should show. 5 hashtags at most. Send people to the link in our bio.
- X: under 250 characters including the link. One idea.
- Threads: under 400 characters. Sound like a person starting a conversation. One topic tag.

For every network:
- Use only the facts in the plain version. Dates, times and prices must be identical.
- Don't reuse the same opening line twice.
- After each version, tell me in one line what you changed and why.

Plain version:
[paste it here]
::end

Asking what it changed may look like extra reading, but it's how you improve your rules. After a few rounds you'll notice that you agree with most of the reasons, and you'll know which ones to correct in your rules.

## Examples of Social Media Posts Personalized with AI

These example posts for LinkedIn, Instagram and X all come from the same plain version, and each one opens with a different part of the story. Here's the Spanish class after a light edit.

::copy LinkedIn post example | linkedin
A beginner told me last year that she'd taken Spanish classes for months and had barely spoken a word of it. There were too many people in the room, and she felt shy.

So I'm trying something smaller. My new beginner class has 6 seats, and everyone talks in every lesson, starting with the first one.

It runs on Tuesday evenings, 7 to 8 p.m. Madrid time, for 8 weeks from May 4. The price is 120 euros, and sign-up closes on April 27.

If you've learned a language as an adult, what got you to start speaking?

[link]
::end

::copy Instagram caption example | instagram
Too shy to speak in a big class? You're exactly who this one is for.

I'm opening a beginner Spanish class with only 6 seats. We meet on Tuesdays from 7 to 8 p.m. (Madrid time), starting May 4, and you'll be talking from the first lesson. Mistakes are very welcome.

8 weeks, 120 euros. Sign-up closes April 27, and the link is in my bio.

#learnspanish #spanishforbeginners #spanishclass
::end

::copy X post example | x
6 seats. 8 Tuesdays. And you'll speak Spanish from the first lesson, because nobody can hide in a class that small.

Beginners start May 4, 7 p.m. Madrid time. Sign up by April 27: [link]
::end

The price is missing from the X version. That was a choice, since the link covers it, and it's fine to leave a fact out. What you want to avoid is a fact that differs.

## Common Cross-Posting Mistakes to Avoid

Common cross-posting mistakes are words, tags and greetings that only make sense on one network. They're easy to make when you're moving fast:

- "Link in bio" on LinkedIn, where the link could sit right in the post
- "Swipe to see more" on a network that got only the first picture
- Tags for people whose handle is different there, so the tag points to nobody or to a stranger
- The same hashtags on every network
- "Good morning" on a post that goes out at 4 p.m. somewhere else

A second, very short prompt catches most of them.

::prompt Check the facts in each version
Here are my posts for several networks and the plain version they came from. List every place where a fact, date, price or time differs from the plain version. Then list any phrase that doesn't make sense on its network, such as "link in bio" on LinkedIn. Don't rewrite anything, only list the problems.

[paste everything]
::end

## How to Create Social Media Posts with AI in Capybaroar

In Capybaroar, our own scheduler, you can keep one post with a separate text per network and let AI rewrite each one. Many schedulers offer something similar, and it saves you from copying between a chat window and five apps. Here's how it goes:

1. Open **New post**, choose your channels and write the plain version in the shared text box.
2. Open the **Text for** menu and pick a channel. It now has its own text, and the others stay as they were.
3. Press **Rewrite** and choose **Fit to this network**. Capybaroar follows the brand voice you've saved, and each rewrite uses 4 AI credits.
4. Look at the counter and the preview, fix what you'd say differently, and move on to the next channel.
5. Press **Schedule** once, and every version goes out from the same post.

You can also skip the menu and ask Capybaroar's [AI agent](/ai-social-media-agent) for a version per channel. It saves them as drafts for you to read.

::capy composer | One post, with its own words on every channel | Write it once, give each network its own version, and see how each will look before it goes out. The counter follows each network's limit. | /social-media-scheduler | See the post editor

If you want to check the length of something you wrote elsewhere, this free tool counts the way each network does.

::tool character-counter | Free character counter | Paste a post and see how it fits each network's limit

::product arrowsterr | People search for your topic on Google and in ChatGPT as well, and those readers want a full page, so it helps to give your best idea a longer version of its own.

## Conclusion

To personalize social media posts with AI, begin with one plain list of facts, give the AI a few rules for each network, and check that the facts still match at the end.

For a first try, take a post you've already written, turn it back into a plain list of facts, and run the first prompt for two networks only. Read both versions aloud. If they don't sound like you yet, our guide to [keeping your brand voice when using AI](/blog/how-to-keep-your-brand-voice-when-using-ai-for-social-posts) will help with that part. Once a friend can guess which network each one is for, you've got it, and adding a third network will feel like a small step.

## FAQ

### Is it bad to post the same thing on every social network?
It's allowed, and it's better than not posting. The originality rules we read, such as [Instagram's](https://creators.instagram.com/original-content-guidelines), are about copying other people's work. A tailored version usually reads better, though, because people use each app in a different mood.

### Should I post on every social network at the same time?
You don't have to. Your followers may be active at different hours on each network, and spreading the versions over a day or two gives people who follow you twice something fresh.

### How many social networks can AI write for in one request?
Several, but the quality often drops when you ask for many at once. Three or four per request is a comfortable number, and it keeps the reading manageable for you.

### Is ChatGPT or Claude better for social media posts?
Both can do it, and in most cases the instructions matter more than the choice. Try the same prompt in each with one of your own posts, and keep the one whose drafts you edit less.
