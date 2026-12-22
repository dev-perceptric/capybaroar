---
title: Turn Video Transcripts Into Social Posts With Capybaroar
desc: Paste a video transcript into Capybaroar's AI agent and get a week of drafts. See the steps, three prompts to copy, what it costs in credits and what to check.
keyword: turn video transcripts into social posts
tags: capybaroar, transcripts, repurposing, ai writing
kind: tutorial
product: claritia
cover: {"type": "repurpose", "bg": "yolk"}
heroAlt: One piece of content turned into four posts for different networks
publish: 2027-01-26T09:04:00Z
---
Every video you've made is a pile of finished sentences. With the transcript, which is the written version of everything you said, you can have a week of LinkedIn, X and Threads posts sitting on your calendar as drafts by the end of your coffee.

We'll go through it step by step with Capybaroar, our own scheduler. Its AI agent writes the drafts, and you stay the editor.

::answer
Get the transcript of your video as text, open **Agents** in Capybaroar, click **New chat**, paste the transcript and ask for a set number of posts for the channels you name. The agent saves them as drafts on your calendar, and nothing goes out until you schedule it.

- Capybaroar doesn't make the transcript itself, so you'll bring that part. Several tools do it for free.
- A week of posts uses about 120 AI credits. Solo comes with 300 a month, and the trial has 200.
::end

## Step 1: Get your transcript

If you wrote a script before filming, you're already done, because that's your transcript. Otherwise a transcription tool can turn the file into text in a few minutes. These have free options at the time of writing:

| Tool | What you get for free | Good to know |
|---|---|---|
| Rev | 45 minutes of AI transcription a month | English only on the free plan |
| Descript | 60 media minutes a month | You can also edit the video by editing the text |
| HappyScribe | 10 minutes for files you upload, one time | Handles more than 150 languages |

Read through the text once before you use it. Automatic transcripts often get names, prices and product words wrong, and a mistake here will travel into every post you make from it.

## Step 2: Trim it down to the good part

You don't have to clean up every "um". It does help to delete the greetings, the bit where you looked for your notes, and anything you wouldn't want quoted.

For a long recording, such as a webinar or a podcast, work on one topic at a time. Five focused minutes usually give you better posts than an hour of everything, and they're easier for you to check.

## Step 3: Ask the agent for posts

1. Click **Agents** in the sidebar, then **New chat**.
2. Paste one of the prompts below, fill in the blanks, and put your transcript at the end.
3. Press Enter. The agent looks up your channels, writes the posts and saves them as drafts.
4. Open the [calendar](/social-media-calendar) and read each one.

If you're not sure what's worth posting, let it suggest ideas before it writes anything:

::prompt Find the posts hiding in a transcript
Read the transcript below. List the 8 strongest ideas in it that could each become one social media post.

For each idea give me:
- The point in one sentence
- The exact words I used that make it interesting
- Which of my channels it suits best, and why

Use only what's in the transcript. Don't save any posts yet.

Transcript:
[paste your transcript]
::end

Once you've picked your favorites, ask for the drafts in the same chat:

::prompt Write the drafts
Turn ideas [numbers, for example 1, 3, 4 and 7] into posts.

- One post per idea for [LinkedIn], and a shorter version for [X] and [Threads]
- Keep my own phrases where they're good. I talk in a [friendly, plain] way
- Start each post with the point, without mentioning the video
- Don't add facts, numbers or examples that aren't in the transcript. If something is missing, leave a blank in [brackets]

Save them as drafts at my next queue times, from [Monday] to [Friday].
::end

::note Give it your voice once
In **Settings**, then **Brands**, open the brand's menu and choose **Brand kit**. You can describe how you write and list words to avoid, and the agent follows that in every chat, so you don't need to explain it each time.
::end

## What the change looks like

Here's an invented example. A bike shop owner says this in a video:

*"So, um, people come in and they say my chain is dead, I need a new one, and nine times out of ten I just, you know, I wipe it down, and it's fine. It's just dirty. They were about to spend money for nothing."*

A LinkedIn draft from it could read:

::copy From the video to LinkedIn | linkedin
"My chain is dead, I need a new one."

I hear that in the shop all the time. Then I wipe the chain down, and most of the time it's fine. It was dirty.

It makes me think about how often we replace things that only needed a clean. Tools, routines, even whole plans.

What did you nearly replace this year that turned out to be fine?
::end

And the shorter one:

::copy From the video to X | x
Before you buy a new bike chain, wipe the old one down.

Most of the "dead" chains people bring us are only dirty. A rag and ten minutes can save you the money.
::end

Look closely and you'll spot something to check. "Nine times out of ten" became "most of the time", which is safer unless he has counted. The "ten minutes" in the X post isn't in the transcript at all, so he'd need to confirm it or take it out. AI does this more than you'd expect, and it's the main reason to read every draft with the transcript open beside it.

## Step 4: Reshape a draft for each network

Open a draft on the calendar, select the text and press **Rewrite**. From there you can shorten it, make it sound more casual, or choose **Fit to this network**. The same menu has bigger changes too: **Write a thread** for X, Threads, Bluesky or Mastodon, and **Make a LinkedIn carousel** or **Make a TikTok slideshow** when your video had steps in it.

Here's what those cost, so there are no surprises:

| Action | AI credits |
|---|---|
| One rewrite or one caption | 4 |
| A thread, a carousel or a slideshow | 10 |
| One message to the agent | About 8 to 32, depending on the work |
| A week of posts from the agent | About 120 |

You can see how many credits come with each plan on the [pricing page](/pricing).

## Step 5: Schedule what you like, delete the rest

When a draft is right, open it and press **Schedule**, or **Add to queue** to give it your next free slot. Delete the ones you wouldn't have written yourself. Three posts you'd happily put your name to will do more for you than eight that are nearly there.

::capy agent | Paste a transcript, get a week of drafts | The agent reads your words, writes for each channel and leaves everything on your calendar for you to approve. | /ai-social-media-agent | Meet the agent

::product claritia | The same transcript can feed your newsletter too, since a good story from a video often makes the opening of a good email.

## A first run with a video you already have

Pick a video from the last few months that people liked, and run only the first prompt on it. You'll have a list of ideas in a minute or two, and you can stop there if none of them feel right. If one does, you've found next Tuesday's post. For doing the same thing without any tools, our guide to [turning videos into text posts](/blog/turn-videos-into-text-posts) shows the thinking behind it.

## FAQ

### Can Capybaroar transcribe my video for me?
It can't at the moment. Bring the text from a transcription tool or your script, and paste it into the agent's chat.

### Can I do this from Claude or ChatGPT instead?
Yes. Capybaroar connects to both, so you can paste the transcript there and ask it to save the drafts to your calendar. Our [MCP page](/mcp) explains how to connect them.

### Can I use a transcript of someone else's video?
It's best to stick to your own recordings, or ask first. If you quote a guest, show them the post before it goes out, because spoken words can read very differently in print.
