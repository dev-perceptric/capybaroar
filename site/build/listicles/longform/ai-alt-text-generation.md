---
title: AI Alt Text Generator: Prompts for Claude and ChatGPT
desc: Use Claude or ChatGPT as an AI alt text generator for social posts. Get two prompts to copy, an edited example, and the steps for LinkedIn and Facebook.
keyword: ai alt text generator
tags: alt text, accessibility, ai
kind: guide
product: arrowsterr
cover: {"type": "agent", "ai": "claude", "networks": ["tiktok", "linkedin", "facebook"], "mix": true}
publish: 2027-02-10T11:25:00Z
---
You can use Claude or ChatGPT as an AI alt text generator and get a decent first version in seconds. Good alt text lets someone who can't see your picture still get what it's about. You'll find the prompts below, along with what to fix before you use the result and where to paste it.

If you've been skipping alt text because it feels like one more job at the end of a long list, you're in good company. A small routine makes it much lighter, so that's what we'll build here.

::answer
Upload your picture to an AI assistant that can read images, such as Claude or ChatGPT, tell it what the post is about, and ask for one or two sentences of alt text. Then check names, text and mood yourself, and paste it into the alt text box when you post.

- Say why the picture is there. The AI can see a loaf of bread, but it can't know the loaf is the news.
- If the picture has words on it, those words belong in the alt text.
::end

## What Is Alt Text?

Alt text (short for alternative text) is a written description attached to a picture. A screen reader, which is software that reads a screen out loud, speaks it to people who are blind or have low vision. Some people also see it when a picture fails to load.

Networks sometimes write their own. [Facebook's help page](https://www.facebook.com/help/214124458607871) says it adds automatic alt text to photos, and that you can replace it with yours. An automatic description can only name what's visible, so it might say "bread on a table" on the day you announce a new shop. Yours can say what matters.

## How to Write Alt Text: Examples for Social Media

Good alt text says what the picture adds to the post, usually in one or two sentences. The web's standards group, W3C, has a [short decision guide](https://www.w3.org/WAI/tutorials/images/decision-tree/) that works well for social posts too, and this is how it looks for common kinds of pictures:

| Your picture | What the alt text should do | Example |
|---|---|---|
| A photo that adds meaning | Describe the meaning briefly | "Maya holds the first rye loaf from our new oven, smiling" |
| A quote card or sale banner | Repeat the words on it | "Text on a yellow background: Free coffee with any loaf, Friday 7 to 10 AM" |
| A chart | Give the main finding, and put the full numbers in your post | "Bar chart: Saturday sells twice as many loaves as any weekday" |
| Pure decoration | Leave it empty when the network lets you | A plain pattern behind a caption that says it all |

You can skip "image of" at the start, because the screen reader already announces that it's an image.

## AI Alt Text Prompt for One Picture

An AI writes much better alt text when it knows the post as well as the picture. So paste your caption along with the image and use this prompt, and the description will point at the same thing your post does.

::prompt Alt text for one picture
Write alt text for the attached picture. It will go on a social media post.

The caption of the post is: [paste your caption]
The picture is there to show: [the one thing people should notice]
People or places I can confirm: [names, or "none"]

Rules:
- One or two sentences, under 250 characters.
- Start with the most important thing in the picture.
- If there are words in the picture, include them exactly.
- Describe only what is visible or what I confirmed above. Don't guess names, ages, places or feelings.
- Don't start with "image of" or "picture of".

After the alt text, list anything you weren't sure about.
::end

That last line is worth keeping. It turns a hidden guess into a question you can answer in two seconds.

## AI Alt Text Prompt for Several Images at Once

You can ask for alt text for several images in one prompt, which helps when you plan a week or a month at once. Number your files first, so nothing gets mixed up on the way back.

::prompt Alt text for a batch of pictures
I'm attaching [number] pictures for upcoming social media posts. Write alt text for each one.

Here is what each post is about:
1. [file name]: [topic of the post]
2. [file name]: [topic of the post]
3. [file name]: [topic of the post]

Give me a table with these columns: file name, alt text, words found in the picture, and things to check.
Keep each alt text under 250 characters. If a picture is only decoration, write "decorative" and tell me why.
Use the file names exactly as I wrote them.
::end

## How to Check AI-Generated Alt Text

Read AI-generated alt text with the picture open beside it, because AI writes smooth sentences even when it's wrong. Here's the kind of edit you'll make. Say the photo shows your colleague Maya with a loaf, for a post about your new oven.

| | Alt text |
|---|---|
| First version from AI | "A happy young woman holds a rustic sourdough loaf in a cozy artisan kitchen." |
| After your edit | "Maya holds the first rye loaf from our new oven, still dusted with flour." |

The first one guessed her age, her mood and even the bread. The second is about the same length and carries the news. These are the slips that come up most:

- Words in the picture that were read wrong, especially prices, dates and handwriting
- A guess about who somebody is, how old they are or how they feel
- Pretty adjectives that take up room and say very little
- Hashtags or sales lines, which are tiring to hear read aloud

::note Before you upload photos of people
Check how your AI tool handles uploads, and leave out pictures of children, patients or private events unless you have clear permission. When you're unsure, describe the photo in words and let the AI tidy your sentence.
::end

## How to Add Alt Text on LinkedIn and Facebook

You add alt text while you create the post, right after you choose the picture.

### How to add alt text on LinkedIn

On LinkedIn, [the help page](https://www.linkedin.com/help/linkedin/answer/a519856) gives these steps at the time of writing:

1. Upload your picture to the post.
2. On a computer, click **Alt text** below the picture. On a phone, tap **ALT**.
3. Paste your text, then click **Save** (or tap **Done** on a phone).

### How to add alt text on Facebook

On Facebook, from a computer:

1. Click **Photo/Video** and pick your photo.
2. Hold the pointer over the photo, click **Edit**, then choose **Alternative text**.
3. Click **Custom alt text**, paste yours, and click **Save**.

You can also fix an old Facebook photo. Open it, click the three dots and choose **Change Alt Text**.

### How long can alt text be on X and Instagram?

Limits differ from place to place. X's posting system [accepts up to 1,000 characters](https://docs.x.com/x-api/media/create-media-metadata) of alt text, and so does [Instagram's](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media), where it works for pictures and isn't available for Reels or Stories. You'll rarely need that much room.

### How to add alt text in Capybaroar

If you plan posts in Capybaroar, our own scheduler, each picture in the editor has an **Add alt** button. The text is saved with the file in your [media library](/media-library), so when you use the same photo again next month, the description is still there. Capybaroar's AI can also draw a brand graphic for you, and since you know which words are on it, that alt text is quick to write.

::capy composer | Add alt text while you write the post | Your picture, caption and description sit on one screen, and the alt text stays with the file for next time. | /media-library | See the media library

## When to Write Alt Text in Your Workflow

The easiest time to write alt text is right after you choose the picture, while you still remember why you picked it. If a teammate approves your posts, ask them to read the alt text too, since a fresh pair of eyes spots a wrong name quickly. If you're still deciding who does what, our [content workflow guide](/blog/social-media-content-workflow) can help you find a place for this step.

::checklist Alt text checklist for each picture
- It says what the picture adds to the post
- Any words in the picture are included and spelled right
- Names are ones you confirmed
- It makes sense when you read it aloud with your eyes closed
::end

::product arrowsterr | Clear image descriptions help on your own website too, and if you'd like more of your pages to be found on Google and in AI answers, this is the place to begin.

## Conclusion

An AI alt text generator gives you a quick first version, and your own check of the names, words and mood makes it ready to use. Try it on your next three posts and see how it feels. After that, you might enjoy our wider guide to [accessible social posts](/blog/social-media-accessibility-alt-text-captions-and-contrast), which covers captions and color contrast. Somebody scrolling with a screen reader will notice the care you took.

## FAQ

### Can AI add alt text to my posts automatically?
Some tools offer it. Metricool, for example, lists AI alt text among its features, and Facebook writes its own when you don't. In Capybaroar you add it yourself with **Add alt**. Whichever way it's written, it's wise to read each one, because only you know what the post is meant to say.

### How long should alt text be?
Long enough to give the point, which is usually one or two sentences. If a picture needs more, such as a detailed chart, put the numbers in the post itself where everybody can read them.

### Should I put keywords in alt text?
Use the words that naturally describe the picture. A list of keywords is unpleasant to listen to, and it doesn't help the person the text is there for.

### Do videos need alt text?
Videos need captions first, so people can follow the sound. Alt text options for video vary by network, so describe anything important that happens on screen in your caption or in the voiceover.
