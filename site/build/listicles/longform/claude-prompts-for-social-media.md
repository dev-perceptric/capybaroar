---
title: 12 Claude Prompts for Social Media (Copy and Paste)
desc: Twelve Claude prompts for social media you can copy today: voice, stories, carousels, launches, tricky comments and planning, set up the way Claude reads best.
keyword: claude prompts for social media
tags: claude, prompts, ai, copywriting
kind: guide
product: arrowsterr
cover: {"type": "template", "bg": "paper"}
publish: 2027-01-25T13:32:00Z
---
Good Claude prompts for social media give Claude the same things you'd give a new colleague: who you're talking to, what's true, and what you like. These 12 have those slots built in, so you can fill the brackets and get a draft that sounds like it came from your business.

They cover the whole life of a post, from getting your voice down on paper to answering the awkward comment afterwards. You can use them on Claude's free plan, in any order you like.

::answer
The best Claude prompts for social media put your material in labeled sections, include a few examples of posts you like and explain why you want the result. The 12 below follow that pattern. Start with the voice card in prompt 1, because you can paste its answer into the other 11.

- Prompts 1 to 3 get Claude ready.
- Prompts 4 to 8 write posts, and 9 to 12 check, answer and plan.
::end

## How to Prompt Claude for Social Media Content

To prompt Claude for social media content, put each kind of material between labels such as `<examples>`, then say what you'd like back. Anthropic, which makes Claude, recommends [this kind of tag](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) to keep your instructions apart from the text you paste. You don't need to know any code. Leave the labels where they are and swap out what's between them.

The same guide suggests three to five examples when you want a certain style, and that's why prompt 1 asks for a small handful of posts.

## Claude Prompts for Brand Voice and Social Media Strategy

These three prompts help Claude learn your voice and your readers, and then find a weekly series you can keep up.

::prompt 1. Brand voice card
<examples>
<example>[Paste a post you're proud of]</example>
<example>[Paste a second one]</example>
<example>[Paste a third one, as different as possible from the others]</example>
</examples>

Study how these posts are written. Make a voice card I can paste into future chats, with:
- How long my sentences tend to be, and how I start and end
- Words and phrases I use, and ones I seem to avoid
- How I use humor, if I do
- One sentence written in my voice about the weather, so I can check you've got it

Keep the card under 150 words.
::end

The weather sentence is a quick test. If it sounds like you, the card is ready. If it doesn't, tell Claude what's off and ask for another go.

::prompt 2. Description of your typical reader
<real_words>
[Paste reviews, questions or messages from customers. Remove names.]
</real_words>

Using only what's in these messages, describe one typical reader: what they want, what worries them, what they've already tried and which words they use.
Where the messages don't tell you something, write "unknown" so I know what to ask people.
::end

::prompt 3. Weekly series ideas
<about>
[What you do, who it's for, and how many hours a week you have for social media]
</about>

Suggest 3 ideas for a weekly series. Each one needs a name, the promise to the reader, and the first 4 episodes.
I'd like to keep this going for months, so choose ideas that get easier with practice. Tell me which one you'd bet on for someone with my hours.
::end

A series takes away the hardest question of the week, which is what to post at all.

## Claude Prompts for Social Media Posts

These five prompts write the post itself, whether you have a story, a tip, some news or a folder of photos.

::prompt 4. Story post from a small moment
<voice>[Paste your voice card]</voice>
<moment>
[What happened, in rough sentences, with one detail people could see or hear]
</moment>

Write a post for [network] that starts in the middle of the moment. Keep the detail. Let readers work out the lesson for themselves, or say it in one short line at most.
If the story needs a fact I haven't given you, ask me.
::end

::prompt 5. Educational post for beginners
<topic>[The thing people get confused about]</topic>
<what_people_think>[The common mix-up]</what_people_think>

Write a post that clears this up for someone who's new and slightly embarrassed to ask.
Use one everyday comparison. Explain any special term in the same sentence. Treat the mix-up as an understandable one.
End with a first step that takes under five minutes.
::end

::prompt 6. Announcement or launch post
<news>[What's new, when it starts, what it costs, who can get it]</news>
<why_now>[The honest reason you made it]</why_now>

Write three versions of this announcement for [network]:
1. One for people who've waited for it
2. One for people who don't know they need it
3. One that's only two sentences long

Say what's new in the first line of each. Leave out words like "excited" and "proud", because we've used them in every launch so far.
::end

::prompt 7. Carousel plan with the text for each slide
<idea>[Your tip, list or how-to]</idea>

Plan a carousel of [6 to 8] slides. For each slide, give me the words on it (15 words at most) and what the picture shows.
Slide 1 should make sense by itself, since some people won't swipe. Each slide should give a reason to see the next one. The last slide should be worth saving.
Then write a caption that adds something the slides don't say.
::end

Claude writes the plan here, and you or a design tool make the slides. If your carousel is going to LinkedIn, you'd save it as a PDF, and we explain that in [scheduling LinkedIn carousels](/blog/how-to-schedule-linkedin-carousels-pdf-posts).

::prompt 8. Photo captions
<photos>
1. [What's in the photo and why you took it]
2. [What's in the photo and why you took it]
3. [Add as many as you have]
</photos>
<voice>[Paste your voice card]</voice>

Write a caption for each photo. Tell people something they couldn't know from looking at it.
Vary the length: some can be a single sentence. If two photos would work better together as one post, say so.
::end

::capy composer | Turn Claude's draft into a post for each channel | Paste a draft into Capybaroar once and adjust it for each channel in the same screen. You'll see the character count and a preview before you book it. | /social-media-scheduler | See the post editor

## Claude Prompts for Editing, Comments and Planning

The last four prompts shorten a draft, check its claims, help with a difficult comment and plan a week of posts.

::prompt 9. Shorten a post without losing facts
<draft>[Paste the post]</draft>

Cut this by a third. Before you do, list the facts, names and examples in it. After you do, confirm that every one of them is still there.
If the post gets worse when it's shorter, tell me and show me which part you'd keep.
::end

::prompt 10. Fact-check a post
<draft>[Paste the post]</draft>
<what_i_know>[Prices, dates, sources and anything you can prove]</what_i_know>

List every claim in the draft in a table with three columns: the claim, whether it's backed by what I know, and what could go wrong if it isn't true.
Then suggest softer wording for any claim I can't back up. Don't add new facts.
::end

Prompt 10 takes about a minute, and it's the one we'd ask you not to skip, especially for posts about health, money or safety. A claim you can't back up is hard to take back once people have shared it.

::prompt 11. Reply to an awkward comment
<our_post>[Paste the post]</our_post>
<comment>[Paste the comment, without the name]</comment>
<facts>[What really happened, as far as you know]</facts>

Help me decide what to do. First, tell me the kindest way to read this comment, then the harshest.
Next, tell me whether to answer in public, answer in private or leave it.
If I should answer, write a reply of two or three sentences that a stranger reading along would find fair.
::end

If you get a lot of these, it's worth agreeing on a plan with your team before the next one lands. Our guide to [handling negative comments](/blog/handling-negative-comments) can help with that.

::prompt 12. Week of posts saved to your calendar
Use Capybaroar. Check my channels, my last two weeks of posts and my next free queue times.

<voice>[Paste your voice card]</voice>
<this_week>[News, dates and anything that has to go out]</this_week>

Plan [5] posts for the coming week. Give each one a different job: teach, tell a story, show how something is made, answer a question, invite people in.
Save them all as drafts. Then tell me which one you're least sure about, and why.
::end

Prompt 12 needs a connection between Claude and your scheduler. With Capybaroar you add one link in Claude's settings, and the [Claude page](/claude) shows where. Asking which draft it's least sure about tells you where to read most closely.

## How to Improve Claude's Answers

A short follow-up message is usually enough to improve Claude's answer, so you rarely have to start again. You could try one of these:

- "That's too smooth. Put back the odd detail from my notes."
- "Would a customer say this sentence out loud? Change the ones they wouldn't."
- "Give me the version you nearly wrote and decided was too plain."

When a draft finally sounds right, add it to your voice card as another example. The card gets better each time, and so do the drafts.

::product arrowsterr | A clear explanation from prompt 5 can also grow into an article that people find through Google or an AI answer long after the post has scrolled away.

## Conclusion

Claude prompts for social media work best when they carry your own voice and real facts, so the voice card is the one to make first. Set aside a quarter of an hour, pick three posts you still like and run prompt 1, because you can use its answer in the other prompts on this page. If you'd like to see these ideas joined into routines, have a look at [7 Claude workflows for social media](/blog/claude-for-social-media-7-workflows-with-prompts-and-examples). We hope your next draft sounds a lot like you.

## FAQ

### Where do I paste these Claude prompts?
Into a normal chat with Claude, on the web, your computer or your phone. Copy the whole box, fill in the brackets and send it.

### Do Claude prompts work in ChatGPT?
Yes, they do. The labels won't confuse ChatGPT, and the plain requests work anywhere.

### How long should a Claude prompt be?
As long as it takes to share what matters. A few lines of real facts help more than a page of rules. If a friend couldn't follow your prompt, Claude will probably struggle with it too.

### Can Claude remember my brand voice between chats?
The safest habit is to keep the voice card in a note and paste it in each time. That way you always know which version Claude is using.
