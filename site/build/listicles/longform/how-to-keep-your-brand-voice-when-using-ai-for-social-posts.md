---
title: How to Keep Your Brand Voice When Using AI for Social Posts
desc: Keep your brand voice when AI writes your social posts. Fill in a one-page voice sheet, copy two prompts, and see a bland draft turned into one with character.
keyword: brand voice ai social posts
tags: brand voice, ai, writing
kind: guide
product: arrowsterr
cover: {"type": "agent", "ai": "chatgpt", "networks": ["tiktok", "linkedin", "facebook"], "mix": true}
heroAlt: A chat with ChatGPT filling a calendar with posts
publish: 2027-03-28T12:17:00Z
---
If you've ever read an AI draft and thought "that's fine, but nobody here talks like that", you already have the ear you need. What's missing is a way to pass that ear on to the AI, and it takes about one page.

We'll build that page together, then use it in a prompt, and finish with the small edits that bring a flat draft to life.

::answer
Give the AI a short voice sheet and three to five of your own best posts with every request. The sheet says who's talking, how you sound, and which words you use or avoid. Then edit the first line and add one real detail by hand before you schedule.

- Examples teach a voice faster than adjectives do. "Friendly" means something different to everyone.
- Save the sheet where your whole team, and your AI tools, can reach it.
::end

## Why AI drafts sound alike

An AI model has read an enormous amount of text, and when you don't tell it otherwise, it writes something close to the average of it. The average is polite, upbeat and a little bit empty. It loves three adjectives in a row, a question as an opener, and an ending that tells people to stay tuned.

So a bland draft is usually a sign of a thin request. That's good news, because a request is easy to improve.

## Collect a few posts that sound like you

Before you describe your voice, find it. Look for three to five posts, emails or replies that made you think "yes, that's us". Comments you wrote in a hurry are often the best source, since you weren't trying to sound like a brand.

Pick ones that differ from each other, such as one that's funny, one that explains something and one that handles bad news. [Anthropic's prompt guide](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) recommends the same number, three to five, and suggests they be relevant and varied. If they're all jokes, the AI will joke about everything.

If you're new and don't have posts yet, record yourself explaining your business to a friend for two minutes. Type up a few of those sentences and use them as your samples.

## Let the AI describe your voice, then correct it

It's hard to see your own habits. An AI is good at spotting them, and you're good at telling it where it's wrong, so this works nicely as a pair job.

::prompt Find the voice in my posts
Below are some posts we wrote ourselves and like.

<example>[paste post 1]</example>
<example>[paste post 2]</example>
<example>[paste post 3]</example>

Describe how we write, so that someone who has never met us could copy it. Cover:
- Who seems to be talking, and to whom
- Sentence length and rhythm
- Words and phrases we use often
- How we handle humor, and how we handle serious news
- Things we never seem to do

Quote a line from our posts as proof for each point. Keep it under 250 words.
Then ask me three questions about anything the posts don't show.
::end

Read the answer with a pen in your hand. If it calls you "playful" and you wince, cross that out. The quotes keep it honest, because it has to point at something you really wrote.

## Fill in your voice sheet

Now turn the notes into one page. Here's a filled-in example for an invented dental clinic, followed by a blank one for you.

| Part | Example: a family dental clinic |
|---|---|
| Who's talking | Our front desk, two people who know most patients by name |
| Who we're talking to | Parents, and adults who are nervous about the dentist |
| How we sound | Calm and plain, with a dry joke now and then |
| We say | "sore", "check-up", "pop in", "no lectures" |
| We avoid | "oral health journey", "state of the art", "smile makeover" |
| When it's serious | No jokes. Say what happened, what we're doing and who to call |
| One line that's very us | "Haven't been in five years? You're our favorite kind of patient." |

::copy Your brand voice sheet
Who's talking: [a real person or role]
Who we're talking to: [the reader, and what's on their mind]
How we sound: [two or three plain descriptions, each with an example line]
Words we use: [list]
Words we avoid: [list]
Emoji and hashtags: [how many, which ones, or none]
When the news is serious: [what changes]
A line that's very us: "[paste it]"
A line that's nothing like us: "[paste it]"
::end

The last line helps more than you'd expect. Seeing one clear miss shows the AI where the edge is.

## Use the sheet every time you ask for a post

A voice sheet only works if the AI can see it. In a chat app, paste it at the start. In a tool with a brand kit, such as Capybaroar, you save it once and the AI reads it for you. Then make the request itself specific.

::prompt Write a post in our voice
Here is our voice sheet:
[paste the sheet]

Here are posts that sound like us:
<example>[paste post 1]</example>
<example>[paste post 2]</example>
<example>[paste post 3]</example>

Write a [network] post about: [topic]
Facts to use: [the details]
One true detail that only we would know: [the detail]
What the reader should do next: [the action, or "nothing"]

Give me two versions that open differently. Copy the feel of the examples, and don't reuse their sentences.
If something is missing, write [CHECK] so I can fill it in.
::end

It also helps to say what you'd like in place of what you don't want. "Start with the news" is easier to follow than "don't write a boring intro".

## Edit the draft in four small moves

Even with a good sheet, plan on a short edit. Let's take that dental clinic and a post about Saturday openings.

The first draft: "Exciting news! We're thrilled to announce that we're now open on Saturdays, making it easier than ever to prioritize your oral health. Book your appointment today!"

After editing: "We're opening on Saturdays from next month. Sam at the front desk asked for it, because he's tired of telling parents our only free slot is during math class. Call us and he'll find you a spot."

Here's what changed, and you can use the same moves on almost any draft:

1. Open with the news itself, so people know in one second why they should read on.
2. Swap a general claim for something that happened. Sam and the math class do more work than "easier than ever".
3. Cut the words you'd never say out loud. Reading it aloud is the quickest test.
4. End the way you'd end a chat at the counter, which is usually an offer to help.

Do keep that detail true. If there's no Sam, use the real reason, even when it's a duller one.

If you're writing in the Capybaroar editor, the **Rewrite** menu has a **Stronger first line** option for the first move, and a box where you can tell it what to change in your own words.

## Keep it steady across networks and teammates

Your voice should stay the same person everywhere, though that person speaks a bit differently at a business lunch and at a barbecue. Add a line per network to your sheet, for example "LinkedIn: same tone, fewer jokes, more detail".

When several people write, they all need the same page. In Capybaroar, which is our own scheduler, the sheet lives in the brand kit, under **Settings, Brands**. There's a voice box with room for 1,500 characters, a list of words to avoid, and hashtags you'd like added. The AI follows it when it writes captions, rewrites or suggested replies for that brand, and if a word to avoid slips into a post, you'll see a warning. If you look after several clients, each [brand](/brands-and-teams) has its own kit, so the dentist never ends up sounding like the skate shop.

::capy composer | Your voice, saved once for every post | Write your voice notes in the brand kit, and each rewrite, caption and suggested reply starts from them. | /ai-studio | See the AI studio

::product arrowsterr | Once your voice is on paper, you can use the same page for longer articles, so your blog and your posts sound like they come from one person.

## Read last month's posts in one go

If you'd like something to practice on, our [Claude prompts for social media](/blog/claude-prompts-for-social-media) work well with a voice sheet pasted on top, and [using AI to fit each network](/blog/ai-social-post-personalization-by-network) goes further into the differences between them.

Then, once a month, read your last ten posts one after another. A single draft can fool you, but ten in a row will show whether you've drifted toward that polite average. When you find one you love, swap it into your examples and take the weakest one out. That way your sheet grows with you, and your followers keep hearing the people they signed up for.

## FAQ

### How long should a voice sheet be?
One page is plenty. The examples do most of the teaching, and a shorter sheet is one people will really open and update.

### Can AI copy the voice of a specific person?
It can get close if you give it several samples of their writing. Do ask that person first, and have them approve posts that go out under their name.

### Should I tell followers that AI helped write a post?
Networks' label rules mostly cover realistic pictures, video and audio. For text it's your choice, and being open about it if someone asks is a good policy.

### What if our brand voice isn't clear yet?
Start with how your best customer-facing person talks and write that down. You can change it later, and a rough page still beats an empty one.
