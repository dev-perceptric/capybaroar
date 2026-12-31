# Long-form blog posts

Guides, tutorials, definitions, templates, reviews, pricing pages and two-tool comparisons ("Capybaroar vs Buffer", kind `guide`). One Markdown file per post in
`site/build/listicles/longform/<slug>.md`, built by `site/build/build_longform.py` into `/blog/<slug>`. Lists
and alternatives posts keep their own format (`docs/blog-listicles.md`).

```bash
CAPY_NOW=2027-12-31T00:00:00Z python3 site/build/build_tools.py   # build with every post out, to look at them
python3 site/build/check_longform.py                             # check every post (or name some slugs)
node site/build/covers.mjs <slug ...>                            # one or more covers; no slug renders them all
```

Running cost: $0 a month at Beta (50 teams) and Growth (500 teams). Posts are static pages.

## Who reads this and what they should feel

A smart beginner who runs social media for a small company, a client or themselves. They searched for one thing. They
should get that answer in the first screen, feel helped, and learn something they can do today.

## Front matter

```
title: How to Schedule LinkedIn Posts (2027 Guide)     at most 65 characters, title case, has the keyword, no hype
desc: ...                                               120 to 160 characters: what the reader gets, with the keyword
keyword: schedule linkedin posts                        the one search this post answers
kind: guide | tutorial | definition | template | review | pricing
tags: linkedin, scheduling                              used for related posts
product: arrowsterr                                     the sister product this post introduces
tool: buffer                                            reviews and pricing only: the tool's id
cover: {"type": "channel", "network": "linkedin"}       set for you
publish: 2027-01-01T14:07:00Z                           set for you
```

## Shape of a post

1. **Opening, 2 or 3 short paragraphs.** The first sentence says what the reader will gain. No scene setting, no "in today's world".
2. **`::answer`** with the direct answer in 40 to 90 words, and 2 to 4 bullets if they help. Search engines and AI answers quote this.
3. **4 to 8 `##` sections** in the order the reader needs them, with headings written for search (see below).
4. **One helpful extra** that fits the topic: a table, steps, a copy block, prompts, a checklist or a small chart. Two or three is fine. Use what the topic earns.
5. **Capybaroar where it truly helps**, in one `::capy` card plus 2 to 5 mentions in the text. **One sister product** in one `::product` card, where the reader would need it.
6. **A last section** with one helpful next step and a warm final line. Call it `## Conclusion`, or give it a search heading when it holds real steps ("How to Get Started With Social Media Listening").
7. **`## FAQ`**: 3 to 5 questions people ask, 1 to 3 sentences each. New questions, not a repeat of the headings.

Length: tutorials 700 to 1,200 words, guides 1,000 to 1,500, definitions 700 to 1,000, templates 900 to 1,800 (the templates
are most of it), reviews 1,000 to 1,500, pricing 700 to 1,100. Stop when the reader has what they need.

## Headings for search

Someone scanning Google, an AI answer or the contents list should know what each section holds without reading the post. So
headings are plain and a little boring, and they use the words people type. Our list posts already do this ("What Is a
LinkedIn Post Scheduler?", "Why Do You Need a LinkedIn Post Scheduler?"). Keep questions to 1 to 4 per post, mostly near the
top, and make the rest plain labels. The full rule is "Article headings are plain labels, with a few natural questions" in the root `CLAUDE.md`.

1. **The title has the keyword**, near the front, in a form people know: "How to X", "X: What It Is and How It Works", "X Pricing in 2027: Plans and Costs", "X Review: Features, Pricing, Pros and Cons", "25 X Templates".
2. **Every `##` names its topic.** Read it alone. "The plans" could be about anything, and "Iconosquare Pricing Plans" can't. "Write for one job" becomes "How to Write LinkedIn Posts for One Job Title".
3. **At least two `##` headings carry the keyword** or a close form of it. Aim for a third to a half of them, and use the other searches people make around the topic for the rest.
4. **Use the shapes people search:** "What Is...", "How to...", "How Much Does...", "Why...", "When to...", "X vs Y", "X Examples", "X for Small Businesses", "Best Time to...", "Common X Mistakes". A step can be "Step 2: Choose Your Channels".
5. **No clever lines.** Leave out metaphors, jokes, teasers, mottos and commands to the reader ("Book Wednesday first", "Let the scheduler hold the post back", "Draw it on one sheet of paper"). Leave out the second half after a comma, too ("The posting limit, explained").
6. **Title Case for the title and `##`**, sentence case for `###`. Under 65 characters. No period at the end.
7. **`###` and FAQ questions name the subject** as well: "Can I add more than 20 profiles to Iconosquare?" beats "Can I add more than 20 profiles?"
8. **The first sentence under a heading answers it.** Google and AI tools quote that sentence, so it should make sense alone.
9. **Card, checklist and prompt titles** follow the same rule: say what's inside.

The keyword also belongs in the first 100 words and in `desc`. After that, write for the reader. If a sentence sounds odd with
the keyword in it, take the keyword out.

## Blocks

| Block | What it draws |
|---|---|
| `::answer` ... `::end` | The short answer, on soft yellow |
| `::note Title` ... `::end` | A side note |
| `::copy Title \| linkedin` ... `::end` | A post to copy, with a Copy button and its length against that network's limit. `[Blanks in brackets]` get a yellow mark. Leave the network off for emails and messages |
| `::prompt Title` ... `::end` | A prompt for Claude or ChatGPT, with a Copy button |
| `::code Title` ... `::end` | Code or a file |
| `::checklist Title` ... `::end` | `- ` lines people can tick |
| `::bars Title \| % \| Source, year \| https://...` ... `::end` | A bar chart: `Label \| 4.2` lines, 3 to 8 of them, only real numbers from one source. Keep the unit to `%`, `$` or one short word, and put longer words in the title so it fits a phone |
| `::capy calendar \| Heading \| Text \| /page \| Link label` | Our product card. Screens: calendar, week, composer, inbox, agent, analytics, approvals |
| `::product arrowsterr \| A full sentence that ties it to this post.` | A sister product card. The product's own description, price and link are added after your sentence, so don't repeat them |
| `::tool character-counter \| Free character counter \| What it helps with` | A link to one of our free tools in `/tools/` |
| `::pricing buffer` | A tool's plans, from `pricing.json` |
| `::facts capybaroar, buffer` | A comparison table for 2 or 3 tools, from `facts.json` |
| `::shot buffer \| home` | A tool's homepage or `pricing` page |

Plain Markdown: `##`, `###`, paragraphs, `- ` lists, `1. ` steps (extra lines indented 3 spaces), tables, `**bold**` for
button names, `*italic*`, `` `code` ``, `[links](/pricing)`. No HTML, no images, no `#` title.

## Facts

- Every number, limit, price, menu name and date comes from a source: the fact packs, `facts.json`, `pricing.json`, `src/lib/networks.ts` or Capybaroar's docs. If you can't find it, leave it out or say plainly that the network doesn't publish it.
- Link the source right where you state a number from outside, for example `[Buffer's 2026 study](https://...)`. Use only URLs from the packs.
- Anything under "Not confirmed" in a pack stays out.
- Bullets marked "search summary", "search extract" or "third-party" need soft wording ("LinkedIn's help page says...", "at the time of writing").
- Menus move. Say "At the time of writing" once in a how-to, and give the reader a way to find it if the button moved.
- We haven't tested other companies' tools by hand for these posts. Reviews say they're based on each tool's own site and pricing page. Never write "we tested", "in our tests", "our clients saw" or a made-up quote, customer or result.
- An example can be invented when it's clearly an example: "Say you run a bakery".
- Prices of other tools go in through `::pricing` or `::facts`. In the text you can repeat a price that's in `pricing.json`, with "a month" or "a year" and the billing.
- Capybaroar has no free plan. It has a 14-day free trial with no card. Plans: Creator $29 (15 accounts), Pro $49 (40), Agency $99 (200) a month. X is limited, because it charges us for every post: 1, 3 or 10 X accounts and 100, 300 or 1,000 X posts a month, and a link in an X post takes 20 credits (`docs/x-limits.md`). AI made in Capybaroar is pay as you go, with no monthly credits. Numbers: `src/lib/plans.ts`.

## Our own products

Say they're ours, kindly and plainly. In a review of another tool, say it early: "Capybaroar is our own tool, so weigh that as you read."

Be fair. Say what the other tool does well, and who should pick it over ours. A reader who trusts that will trust the rest.

| Product | Brings it up when the reader wants to |
|---|---|
| `arrowsterr` | rank on Google, show up in ChatGPT answers, plan or write articles |
| `claritia` | send email or newsletters, build forms, run campaigns |
| `omniscient` | track leads and deals, do outreach, run a sales team |
| `magpiereply` | answer customers in chat, email, WhatsApp, Instagram or Messenger |
| `riselocale` | stop missing phone calls at a local business |
| `libertino` | make pictures, videos, voices or songs with AI |
| `xcalibruh` | plan and schedule posts and threads for X only |
| `punchymango` | run paid ads, or pay to show a good post to more people |
| `ocelot` | hire someone, find a job, or see which companies are hiring |
| `perceptric` | have a team do LinkedIn, X, AI search or ads for them |

## Voice

Write like a friendly expert sitting next to a smart beginner. Make it interesting too: follow one example person or shop through the guide, ask the reader's next question for them, and show real posts and messages. The full list is "Make articles interesting to read" in the root `CLAUDE.md`.

- "You", and contractions. 9th grade words. Explain a new term the first time, in the same sentence.
- Mix short and longer sentences. Most paragraphs need one sentence that says why.
- Give each tip its reason: "Put easy questions first, so people build momentum before the harder ones."
- Offer advice gently: "try", "it helps to", "a good rule is". Keep firm wording for steps that must happen.
- Keep linking words such as "so", "that way", "for example", "here's why". Skip "Furthermore" and "Moreover".
- Keep honest hedges when they're true: "usually", "often", "in most cases".
- Say kindly when a step is tricky or slow. Describe mistakes with care: "It's easy to...", "A common slip is...".

Leave out:

- "Not X, Y", "X, not Y", "isn't about X, it's about Y", "X rather than Y" for effect. Say the thing itself.
- Groups of three for rhythm. Use two, four, or a sentence.
- Long dashes (— or –). Use a comma, a period or brackets.
- quietly, delve, unlock, leverage, seamless, robust, game-changer, supercharge, elevate, boost (as hype), master, ultimate, landscape, crucial, vital, key takeaway, harness, streamline, empower, foster, effortless.
- "Great question", "Let's dive in", "I hope this helps", "Here's the thing", "The truth is", "In today's", "In conclusion", "Ultimately", "At the end of the day", "it's worth noting", "when it comes to", "whether you're a... or a...".
- "obviously", "simply", "just" when it makes a task sound easy, sarcasm, scolding, ALL CAPS, any exclamation point (also in templates and headings).
- One-line closers that repeat the paragraph, and rows of short commands.
- Headings that tease or show off. See "Headings for search".

## Before you finish

Read the post as a new reader. Would any line make you feel rushed or silly? Is every number sourced? Could a paragraph sit
in any other article? If so, make it specific to this topic or cut it. Then run the checker.
