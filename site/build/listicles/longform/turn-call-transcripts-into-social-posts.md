---
title: How to Turn Call Transcripts into Social Posts
desc: How to turn call transcripts into social posts in six steps, with a consent message, two AI prompts, an example post and a privacy check to run first.
keyword: turn call transcripts into social posts
tags: transcripts, repurposing, ai
kind: tutorial
product: omniscient
cover: {"type": "repurpose", "from": "text"}
publish: 2027-01-26T10:57:00Z
---
Your best post this month may already exist, somewhere around minute 23 of a call you had last week. People explain things more clearly when they're talking to one person, and a transcript lets you keep that explanation and share it.

You can turn call transcripts into social posts from sales calls, onboarding calls, interviews and even a voice memo to yourself. Other people's privacy needs the most care, so we'll begin there.

::answer
Record the call with permission, turn it into text, take out anything private, then ask an AI assistant to find the moments worth sharing. Pick two or three, write each as a short post in your own words, and check them against the transcript before you publish.

- Share the lesson from the call, and leave out who it was with.
- One hour of talk usually holds a few good posts, so don't force ten.
::end

## Step 1: Ask for Permission to Record the Call

Ask everyone on the call for permission before you record it. The rules differ between countries, and in some places everyone has to agree, so asking every time keeps you on the safe side. It's also polite. Try putting a line in the calendar invite, then saying it once more at the start.

::copy Call recording notice for the calendar invite
A quick note: I'd like to record this call so I can listen properly instead of typing. The recording stays inside [company]. I sometimes write short posts about questions that come up, and I never mention names or details. If you'd prefer no recording, tell me and I'll take notes by hand.
::end

If you'd like to quote someone by name later, that's a separate question. Send them the exact words and ask for a yes in writing.

## Step 2: Get a Transcript of the Call

To get a call transcript, check your meeting tool first, because it may already make them. If it doesn't, these tools can help. Prices are from each company's site, read in December 2026.

| Tool | What it does | Free plan | Paid from |
|---|---|---|---|
| Happy Scribe | Transcribes in 150+ languages and has an AI notetaker | 10 one-time minutes for uploaded files | $8.50 a month, billed yearly |
| Descript | Transcribes, and lets you cut the recording by editing the text | 60 media minutes a month | $16 per person a month, billed yearly |
| Rev | AI transcripts, plus human-checked captions by the minute | 45 AI minutes a month | $25.49 per seat a month, billed yearly |
| Notion | A notetaker beside your other documents | A trial of its AI | $20 per seat a month, billed yearly, for the notetaker |

If you'd also like short clips of yourself talking, Descript is the handiest of these, because deleting a sentence in the text cuts it from the video too.

## Step 3: Remove Private Details from the Transcript

Remove names and other private details before you paste a transcript into an AI tool. Search the text for names, companies, prices, email addresses and phone numbers, and swap each for a plain word: "the customer", "their supplier", "a mid-sized firm".

Then read it once for the details that search won't catch. "The only vegan bakery in Leiden" is as good as a name. If a story can't survive without that kind of detail, it needs the person's permission, or it stays private.

## Step 4: Find Social Post Ideas in the Call Transcript

Good post ideas in a transcript often start with a question you've heard before or a tricky idea you explained well. A moment where somebody disagreed and you both learned something can work too. This prompt looks for all of these.

::prompt Find post ideas in a call transcript
<transcript>
[paste the cleaned transcript]
</transcript>

I run [what you do] and I post for [who you want to reach]. Read the transcript and find up to 6 moments that could become a social post. Look for:
- a question that other people in this field probably have too
- a comparison or simple explanation I used
- a mistake someone made and what they did about it
- a point where someone changed their mind
- a sentence of mine that says something clearly

For each moment, give the exact words from the transcript, who said it (me or the customer), and one line on why it's interesting. If you find fewer than 6, give me fewer. Don't write the posts yet.
::end

Asking for the exact words matters, because without it an AI will sometimes give you a lovely quote that nobody said.

## Step 5: Write a Social Post from One Call Moment

Write each social post around one moment from the call, and give the AI only that part of the transcript. The rest of the call would pull the post in too many directions.

::prompt Turn one call moment into a social post
Turn this moment from a call into a post for [network].

What was said: [paste the exact words]
The point I want to make: [one sentence, in your words]
Our voice: [three words, plus a post I've written]

Open with the question or the surprise. Keep my own phrasing wherever it's clear, even if it's a bit informal. Say "a customer" and nothing that would identify them. Don't add facts, numbers or a happy ending that isn't in the text. Under [120] words.
::end

Here's an example with an invented call. Imagine you're a bookkeeper, and the transcript has this:

*Customer: "I keep all my receipts, so I should be fine, right?" You: "Keeping them is half of it. A receipt with no note is like a photo with no names on the back. In three years you won't know who that is."*

Most of the post is already there:

::copy Example post from a call transcript | linkedin
"I keep all my receipts, so I should be fine, right?"

A customer asked me that last week, and I hear it a lot.

Keeping them is half the work. A receipt with no note on it is like an old photo with no names on the back. In three years, you won't know who that is.

So when you put a receipt in the box, write four words on it: who, what, which project. It takes a few seconds today, and it saves a long evening in spring.

What's the oddest thing in your receipt box right now?
::end

The comparison came straight from the call. An AI wouldn't have come up with it, and it's the part people are likely to remember.

## Step 6: Check and Schedule Your Call Post

Before you schedule the post, check it against the transcript and make sure nobody can be recognized.

::checklist Checks before you schedule a post from a call
- The customer couldn't recognize themselves, or they've said yes in writing
- Every quote is in the transcript, word for word
- The advice still holds for people in a different situation from this customer
- Your company is happy for this to be public
- A colleague who wasn't on the call understands it
::end

It's also kind to wait a couple of weeks before posting. If the post goes out the same afternoon, the customer may well guess it's about them, even with every name gone.

A backlog helps with that. In Capybaroar you can save each finished moment as a draft, then press **Add to queue** when you're ready, and it takes the next free slot from [your posting times](/posting-queue). If you like working in Claude or ChatGPT, you can [connect them to Capybaroar](/mcp) and have the drafts saved to your calendar from the same chat where you wrote them. The steps are in [scheduling posts from Claude](/blog/how-to-schedule-posts-from-claude-with-the-capybaroar-mcp).

::capy week | Spread your posts from calls over the week | Save each post as a draft in Capybaroar, then give it a day when your readers are around. You'll see at a glance if two similar stories sit too close together. | /social-media-calendar | See the calendar

::product omniscient | If most of your calls are sales calls, a CRM that keeps the meeting, the contact and the deal together makes it much easier to find that good moment again.

## Conclusion

To turn call transcripts into social posts, you need permission to record, a cleaned transcript and one good moment at a time.

It's easier to keep up as a small habit, so try blocking 20 minutes at the end of the week, pick the one call you enjoyed most, and pull a single moment out of it. After a month you'll have four posts that no competitor could have written, since they weren't in the room. If you record video as well, [turning video transcripts into posts](/blog/turn-video-transcripts-into-social-posts) picks up where this leaves off. Enjoy listening back, because you probably explain things better than you think.

## FAQ

### Can I post about a customer call without asking?
You can share a general lesson if nobody could work out who it was. For a name, a quote that points to them, or any detail that gives them away, ask first and keep their written yes.

### Is it safe to paste a call transcript into ChatGPT or Claude?
Clean it first, and check your account's privacy settings and your company's rules. If the call covered health, legal or financial details, ask whoever is responsible for privacy before you use an AI tool.

### Does it matter if a call transcript has mistakes?
A little. AI copes well with missing commas, but names, numbers and technical words are often wrong, so check those against the recording before you use them.

### What if I don't have any calls to transcribe?
Record yourself answering a common question out loud for five minutes, as if a friend had asked. The transcript works the same way, and there's nobody's privacy to worry about.
