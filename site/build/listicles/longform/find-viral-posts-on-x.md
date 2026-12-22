---
title: How to Find Viral Posts on X in 2027
desc: How to find viral posts on X in your field with its free search: ten search lines to copy, and a simple way to work out why each post took off.
keyword: find viral posts on x
tags: x, search, content ideas
kind: tutorial
product: arrowsterr
cover: {"type": "search", "network": "x"}
publish: 2027-03-03T10:27:00Z
---
You can find viral posts on X with one short line in the search box, which shows you the posts in your field that hundreds or thousands of people liked. It's free, it takes about ten minutes, and it's a much better source of ideas than staring at an empty screen.

Searching is the easier half. The other half is working out why a post did well, so you can make something of your own. We'll do both.

::answer
Type your topic into X's search, followed by `min_faves:500` to see only posts with at least 500 likes, and `since:` with a date to keep them recent. For example: `sourdough min_faves:500 since:2027-01-01`.

- Change 500 to a number that's unusual for your topic. In a small field, 50 likes can be a hit.
- Add `-filter:links` to hide posts that contain links, which removes many ads.
::end

## How to Find Viral Posts on X Step by Step

To find viral posts on X, search for your topic with a minimum number of likes and a recent start date. These steps will give you your first ten:

1. Open X on a computer and click the search box.
2. Type your topic in the words people really use. Put phrases in quotation marks, such as `"home coffee"`.
3. Add a space and `min_faves:500`.
4. Add another space and `since:` with a date about three months back, written year first, such as `since:2026-12-01`.
5. Read down the results. If there are hundreds, raise the number. If there are none, halve it until posts appear.
6. Save the ten that make you stop, with a link to each.

There's no official number of likes that makes a post "viral". What you're after is a post that did far better than usual for its topic or its author, and we'll check for that further down.

::note Old and new names for X's search filters
X's search on the web uses `min_faves` and `min_retweets`, which are the old names. X's [guide for developers](https://docs.x.com/x-api/posts/search/integrate/operators) uses `min_likes` and `min_reposts`. If a line you found online gives you nothing, try the other name.
::end

## 10 X Search Operators to Find Viral Posts

X search operators are short filters you add to a search, and these ten examples find viral posts by likes, reposts, replies or date. You can swap in your own topic, names and dates.

| What you'll find | Search line |
|---|---|
| Popular posts on a topic | `"home coffee" min_faves:500` |
| Only recent ones | `"home coffee" min_faves:200 since:2026-12-01` |
| Posts people passed on | `"home coffee" min_retweets:100` |
| Posts that started a discussion | `"home coffee" min_replies:50` |
| One account's biggest hits | `from:username min_faves:300` |
| Hits from a competitor in one month | `from:competitor min_faves:50 since:2026-11-01 until:2026-12-01` |
| Two topics at once | `(espresso OR grinder) min_faves:300` |
| Text posts without links | `espresso min_faves:300 -filter:links` |
| Only posts in English | `espresso min_faves:300 lang:en` |
| Questions people loved answering | `"what's the best" espresso min_replies:40` |

The date and like filters for the web are described in [Sendible's guide](https://www.sendible.com/insights/how-to-use-twitter-advanced-search). `since:` includes the day you give, while `until:` stops the day before, and both use UTC, the world's standard clock.

Of the three counts, replies and reposts often tell you more than likes. A like takes a second, while a repost means someone was happy to put the post in front of their own followers.

## How to Tell If a Post on X Really Went Viral

To tell if a post really went viral, compare its likes with the author's other recent posts. An account with a million followers may get 2,000 likes for saying good morning. A small account that gets 2,000 likes has written something remarkable, and that second post will teach you far more.

So for each post you saved, open the author's page and look at their last ten posts. If this one has about the same likes as the rest, you're looking at a big audience. If it has five or ten times as many, the post itself probably did the work, and it earns a place in your collection.

## Why Do Posts Go Viral?

People seem more likely to pass on something that's useful, interesting or stirs up a strong feeling such as awe or anger, going by a study of news articles. Jonah Berger and Katherine Milkman studied [nearly 7,000 New York Times articles](https://faculty.wharton.upenn.edu/wp-content/uploads/2011/11/Virality.pdf) to see what made people email them to a friend. The articles were from 2008 and people sent them by email, so it won't match X exactly. As a list of reasons people pass things on, it's still a helpful place to begin.

::bars How much each quality raised an article's odds of being widely emailed | % | Berger and Milkman, 2012 | https://faculty.wharton.upenn.edu/wp-content/uploads/2011/11/Virality.pdf
Anger | 34
Awe | 30
Practical value | 30
Interest | 25
Anxiety | 21
Surprise | 14
::end

Sadness went the other way and made sharing less likely. For a business, awe, usefulness and surprise are the comfortable ones to aim for. Anger works, but the crowd it brings may not be the one you want.

Go through your ten posts and answer these for each:

::checklist Questions to ask about each viral post
- What does the first line promise, or what question does it open?
- What would a person feel right after reading it?
- Who would they send it to, and why?
- Is there one detail, such as a number, a name or a photo, that makes it believable?
- Would it still work with my topic in place of theirs?
::end

## How to Turn Viral Posts into Your Own Post Ideas

You can turn a viral post into your own idea by borrowing its shape (how it opens and how it's built) and filling it with your own story. Copying someone's words is unfair to them, and readers notice. A shape such as "A mistake I made, what it cost, what I do now" belongs to nobody, and it works for a baker as well as a software founder.

An AI app is good at pulling out the shape if you give it the text and your own facts.

::prompt Prompt to turn viral X posts into your own ideas
Here are three X posts that did well in my field:
[paste the text of each post]

First, tell me what the three have in common: how they open, how they're built, and what a reader would feel.

Then use one of those structures to help me write my own post about this: [your true story, tip or result in a few sentences].

Rules: don't reuse any sentence or image from the examples. Use only facts I gave you, and leave [blanks] where you need more. Keep it under 280 characters. Give me three versions with different first lines.
::end

Once a draft feels right, don't let it get lost in a note. Save it straight to a day on your [calendar](/social-media-calendar). In Capybaroar, our scheduler, the AI agent can do this step too: paste the shape and your facts into the chat, and it saves the drafts for you to read. Later, Capybaroar's analytics show which of your own posts did best, and those are well worth studying too.

::capy agent | Turn a post idea into a scheduled draft | Tell the agent what you noticed and what you know. It writes the posts as drafts in Capybaroar, so you can change a word or two and pick a time. | /ai-social-media-agent | See the agent

## Tools to Find Viral Posts on X

A paid tool can save you some of the searching, though you can do everything above for free. If you want ready-made collections, Tweet Hunter says its library holds more than 12 million viral posts, and its plans start at $29 a month with a 7-day trial. X's own Premium+ tier includes something called Radar Search, listed on [its Premium page](https://help.x.com/en/using-x/x-premium). We cover more in our list of [X growth tools](/blog/x-twitter-growth-tools).

::product arrowsterr | A topic that keeps taking off on X is often one people also search for, so it may deserve a full article that Google and ChatGPT can point to.

## Conclusion

You can find viral posts on X for free with a topic, a minimum number of likes and a date. Try picking your two favorite lines from the table and running them at the end of each week. Save what stands out, and write down one shape to try on Monday. After a month or so you'll have a small collection made for your field, and coming up with ideas will feel a good deal lighter.

## FAQ

### How many likes count as viral on X?
There's no fixed number. Compare a post with what's normal for that account and topic. Five to ten times the usual is a good sign that something special happened.

### Why does my X search show no viral posts?
Usually the like count is too high or the phrase is too exact. Lower the number first, then take out the quotation marks, then widen the dates.

### Can I repost someone else's viral post on X?
You can use X's repost or quote buttons, since those keep the author's name on it. Copying the text into your own post takes away their credit.

### Does copying the format of a viral post work?
Sometimes, and it's best seen as practice. The structure helps people read to the end, while your own facts are what make them care.
