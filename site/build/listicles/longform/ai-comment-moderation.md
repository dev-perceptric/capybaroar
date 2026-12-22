---
title: AI Comment Moderation: A Guide to Sorting, Tagging and Routing
desc: How to set up AI comment moderation: eight tags, who gets each one, how fast to answer, a prompt to test it, and the mistakes to look for before you trust it.
keyword: ai comment moderation
tags: ai, comments, moderation, inbox
kind: guide
product: magpiereply
cover: {"type": "inbox", "networks": ["instagram", "facebook", "linkedin", "youtube"], "mix": true}
publish: 2027-01-01T19:17:00Z
---
AI comment moderation is easier to set up when your rules fit on one page: a few tags, a name next to each tag, and a time by which someone should have replied. Once you have that page, AI can do the sorting for you. Without it, even a clever tool will only move the mess around.

So that's the order we'll go in. You'll write the page first, which takes about half an hour, then test it on real comments, and only after that decide how much the AI may do by itself.

::answer
AI comment moderation means letting AI read each new comment, give it a tag such as question, complaint or spam, and send it to the right place. It saves the most time on sorting. Keep people in charge of removing real criticism and of answering anyone who's upset.

- **Sorting** decides what kind of comment it is.
- **Tagging** writes that down, so you can count and filter later.
- **Routing** gives it to the person who can help.
::end

## Which Tags to Use for AI Comment Moderation

Eight clear tags are enough for AI comment moderation at most small companies, and you can split one later if it gets crowded. It's tempting to make thirty, but people can't remember that many, and AI mixes them up as well, because "shipping question" and "delivery problem" sound alike.

| Tag | What belongs in it | Example |
|---|---|---|
| Question | Anything with one true answer | "Is this machine washable?" |
| Buying | Price, stock, booking or a demo | "Do you have this in a size 9?" |
| Problem | An order or product that went wrong | "Mine arrived with a broken zip" |
| Criticism | A fair complaint about you or your choices | "Too expensive for what it is" |
| Praise | Thanks, compliments, tagging a friend | "My sister needs this" |
| Sensitive | Safety, health, legal, press, anything about a child | "This gave my son a rash" |
| Abuse | Hate, threats or personal attacks | You'll know it when you see it |
| Spam | Fake offers, repeated links, bots | "Get 10k followers, message me" |

The pair people argue about is Criticism and Abuse. A handy test is to ask whether the comment is about your work or about a person. "Your sizing is a joke" is about your work, so it stays up and gets an answer, even though it stings.

## How to Route Comments and Set Reply Times

To route comments, give each tag a person and a time to answer by, because comments with nobody's name on them are easily forgotten. Here's a routing table for a small clothing shop. Yours will have different names, and one person may well own five of the rows.

| Tag | Goes to | Answer within | May AI reply alone? |
|---|---|---|---|
| Question | Whoever is on social today | The same day | Later, for a few easy ones |
| Buying | Whoever is on social today | 2 hours in opening time | No, but have a draft ready |
| Problem | Customer support | The same day | No |
| Criticism | Social lead | 24 hours | No |
| Praise | Whoever is on social today | When there's time | A like is often enough |
| Sensitive | The owner | As soon as it's seen | Never |
| Abuse | Social lead | As soon as it's seen | Hide, then a person checks |
| Spam | Nobody | No reply | Hide it |

The times are suggestions, so change them to what your team can honestly keep. For a sense of what people expect, Sprout Social's 2025 Index found that [about three quarters of consumers](https://sproutsocial.com/insights/social-media-customer-service-statistics/) want a brand to answer on social within 24 hours or sooner.

If you'd like more on this part, including what to do when someone's away, see our guide to [comment routing](/blog/comment-routing).

## How to Test AI Comment Moderation on Old Comments

Before any AI touches live comments, test it on about 100 that you've already dealt with. Copy about 100 into a chat with Claude or ChatGPT, with names removed, and use this:

::prompt Sort and tag comments with AI
You're sorting comments for [business name], which sells [what you sell].

Use exactly one of these tags for each comment:
- Question: asks something with one true answer
- Buying: price, stock, booking or a demo
- Problem: an order or product went wrong
- Criticism: a fair complaint about our work or prices
- Praise: thanks, compliments, tagging friends
- Sensitive: safety, health, legal, press, or anything about a child
- Abuse: hate, threats or attacks on a person
- Spam: fake offers, repeated links, bots

Rules:
- If two tags fit, choose the one that needs a person soonest. The order is Sensitive, Abuse, Problem, Buying, Criticism, Question, Praise, Spam.
- A joke or sarcasm counts as what the person means.
- If you aren't sure, write "check" next to the tag and say why in five words.

Give me a table with the number of the comment, the tag, and "check" if needed.

Comments:
[paste numbered comments]
::end

Then go through the table yourself and mark each one you'd have tagged differently. It's a slightly boring twenty minutes, and it shows you how well the AI understands your own comments.

You'll find two kinds of mistake, and one is much more serious than the other:

- **It let something through.** A bit of spam stays up for an hour. That's untidy and nothing worse.
- **It hid or missed something it shouldn't have.** A real complaint disappears, or a safety issue gets tagged as a question. This is the one to fix.

So look at Sensitive and Problem first. If even one of those landed in the wrong place, add an example of it to the prompt and run it again. Most of the time a single example clears it up. Anthropic's advice for Claude is to give [three to five varied examples](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices), and tricky comments are the best ones to choose.

## Common AI Comment Moderation Mistakes

AI can misread sarcasm, your own slang, emojis and comments in other languages, so it helps to know what each of those looks like.

**Sarcasm.** "Wow, only three weeks for delivery, amazing" looks like praise. Adding the post's text to the prompt helps, because the AI can see what people are reacting to.

**Your own slang.** In a skate shop, "that's sick" is a compliment. Give it a short list of words your customers use.

**Emojis alone.** A row of skulls can mean "this is hilarious". Tell it to mark those as Praise or "check", and don't let it hide them.

**Other languages.** Many assistants read them well, but tone gets lost more easily. If a tenth of your comments are in Spanish, have a Spanish speaker look at a sample.

## Should You Hide or Delete Negative Comments?

It's best to leave nearly all negative comments up and answer them well, since everyone else can see how you handled it. Our guide to [handling negative comments](/blog/handling-negative-comments) has wording you can borrow.

For spam and abuse, hiding is the gentlest tool you have. The comment disappears for others, and on most networks you can bring it back if you were wrong. YouTube is the exception: a comment you hide from Capybaroar is removed there for good, so it asks you first. Deleting is for things that should never have been there.

What you can do depends on the network. This is what Capybaroar's Inbox can do, as a guide to what's possible from outside the apps:

| Network | Hide | Like |
|---|---|---|
| Instagram | Yes | No |
| Facebook | Yes | Yes |
| YouTube | Yes, and it can't be undone | No |
| Threads | Yes | No |
| LinkedIn Pages | No | Yes |
| Bluesky | No | Yes |
| Mastodon | No | Yes |

::capy inbox | See and answer comments in one inbox | See new comments from your channels together, open the post they're under, answer with a suggested draft, and mark each one done. | /social-media-inbox | See the inbox

## AI Comment Moderation Tools

Statusbrew, NapoleonCat and Hootsuite can apply your moderation rules as comments come in. You can do all of this with a chat window and a spreadsheet at first, so they mostly make sense when the volume grows:

- [Statusbrew](https://statusbrew.com) has a rule engine for hiding, labeling and routing. It starts on the Standard plan at $129 a month, billed yearly.
- [NapoleonCat](https://napoleoncat.com) acts on keywords, sentiment or type of content, and covers comments under ads. Its auto-moderation is on Expert, from $119 a month billed yearly.
- [Hootsuite](https://www.hootsuite.com) uses tags and topics to send conversations to the right teammate. Inbox automation begins on Professional, at $199 per user a month billed yearly.

Capybaroar is our own scheduler, and it does less here. Its Inbox doesn't have tags, assignment or automatic hiding. You can filter by channel and by kind, search, and mark things done. If you connect it to Claude through [MCP](/mcp), you can also ask, "Sort my open comments using these tags and show me Sensitive first", and get the list in a chat. For one or two people that's often plenty. For a team of six with a busy ad account, one of the tools above will suit you better.

::product magpiereply | Comments tagged Problem usually end up as a private chat about an order, and an AI helpdesk can pick those up with your help pages at hand.

## Conclusion

AI comment moderation goes best when you write the rules first, test them on old comments and keep a person on anything sensitive. To begin, write your eight tags and the names next to them on one sheet this week, and agree on it with whoever shares the work. Test it with 100 comments, let the AI sort for a week while you check, and look at the Sensitive pile every day.

After that, you'll open your comments and see a short list with a clear first step, and that's a much nicer way to start a morning.

## FAQ

### Is it OK to hide negative comments?
Hiding fair criticism tends to upset people more once they notice. Keep hiding for spam, abuse and private details such as someone's phone number.

### Can AI moderate comments with no person involved?
For clear spam, some tools do that well. For everything else, keep someone checking, because a wrong guess about a safety complaint costs far more than the minute you'd save.

### How often should I update my comment tags?
Look at them every three months. If one tag holds more than half of your comments, split it, and if one is almost empty, merge it with a neighbor.

### Should people know our rules for comments?
It helps. A short, friendly note about what you remove, linked from your profile or pinned to a post, makes it easier to explain why something was hidden.
