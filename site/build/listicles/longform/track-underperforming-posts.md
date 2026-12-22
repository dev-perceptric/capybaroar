---
title: Why Posts Underperform on Social Media and How to Track It
desc: Find out why posts underperform: set a fair cut-off, see where people stopped, and test one fix at a time. Includes a log to copy and an AI prompt.
keyword: why posts underperform
tags: engagement, analytics, content improvement
kind: guide
product: claritia
cover: {"type": "analytics", "networks": ["linkedin", "x", "facebook", "instagram"], "mix": true, "bg": "yolk"}
publish: 2027-04-01T12:00:00Z
---
When you track why posts underperform, the numbers can usually show you where people lost interest. Once you know that spot, it's much easier to decide what to change in the next post.

It stings a little when something you worked on gets nine likes. Most people who post regularly have plenty of those, so having a few doesn't mean you're bad at this. What helps is looking at them calmly, about a week later.

::answer
A post underperforms when it does clearly worse than your usual result for the same network and the same kind of post. To find out why, check three numbers in order: reach, engagement rate and clicks. The first one that's low tells you what to fix.

- **Low reach:** few people were shown it. Look at format, timing and the network's rules.
- **Low engagement:** people saw it and moved on. Look at the first line, the picture and the topic.
- **Low clicks:** they liked it but had no reason to go further. Look at what you asked for.
::end

## How to Tell If a Post Is Underperforming

A good rule is that a post is underperforming when it gets less than half of your median, which is the middle number when you line up your recent results from low to high. Your average is a poor guide here, because one lucky post can pull it far up. Say your last ten posts reached this many people:

420, 510, 380, 900, 460, 440, 2,900, 490, 470 and 150.

The average is 712, and eight of the ten posts fall below it. That would make nearly everything you do look like a failure. The median tells you more, and here it's 465. (With ten posts there are two in the middle, 460 and 470, so you take the point halfway.)

Half of that median is about 230, so only the post with 150 needs your attention. The other nine were fine, and you can stop worrying about them.

In a spreadsheet, `=MEDIAN(` followed by your range of cells does the work for you. Use posts that are at least a week old, since newer ones are still collecting views.

## Why You Should Compare Posts by Format

Compare each post with others in the same format, because a link post and a photo post don't have the same chances. If you put them in one list, you can end up blaming a post for its format. Facebook is a clear example:

::bars Average engagement rate on Facebook Pages in 2025, by post type | % | Socialinsider, Facebook benchmarks 2026 | https://www.socialinsider.io/social-media-benchmarks/facebook
Text status | 0.20
Album | 0.18
Reel | 0.18
One picture | 0.15
Link | 0.05
::end

These rates count reactions, comments and shares against the number of followers. A link post that gets 0.07% would look weak next to your photos, and it's above average for what it is. So keep a separate median for each kind of post you make often, or at least note the kind beside the number.

## How to Track Why a Post Underperformed

To track why a post underperformed, put its reach, engagement rate and clicks next to your usual numbers and find the first one that's low. Reach is how many people saw it, and the engagement rate is the share of them who reacted, commented or shared. This table covers common patterns:

| Reach | Engagement rate | Clicks | What probably happened | Try this next |
|---|---|---|---|---|
| Low | Normal or high | Any | A good post that few people were shown | Post it again at another time, or in another format |
| Low | Low | Low | The first people who saw it didn't react | Change the topic or the opening |
| Normal | Low | Low | People scrolled past | Rewrite the first line, or swap the picture |
| Normal | Normal | Low | They enjoyed it and stopped there | Make the next step clearer |
| High | Low | Low | It reached people it wasn't meant for | Leave it, and enjoy the extra views |

We say "probably" because numbers show what people did and can't tell you why. Reading the comments, and asking one or two customers what they thought, often fills that gap.

## Why Does My Post Have Low Reach?

A post can have low reach because of when it went out, or because the network had a reason to show it to fewer people. Start with the timing, since it has nothing to do with your writing. It may have been a holiday, or the post may have gone out at 3 a.m. because of a time zone mix-up.

Then check whether one of these network rules applies:

- **On Instagram,** the company said in 2023 that Reels may reach fewer new people if they're [blurry, watermarked, muted, mostly text or already posted there](https://about.instagram.com/blog/announcements/instagram-ranking-explained). A clip saved from TikTok with its logo still on it falls into that group. You can also open Account Status in the app's menu to see whether your posts can be recommended.
- **On Facebook,** Meta said in March 2026 that [unoriginal posts get less reach](https://about.fb.com/news/2026/03/rewarding-original-creators-on-facebook/), so sharing other people's videos all week can hold a Page down.
- **On YouTube,** a Short that does worse than the others in the feed [won't travel much beyond its first views](https://blog.youtube/creator-and-artist-stories/renes-top-five-march-4-2024/), so the opening second counts for a lot.

If all of that looks fine, timing is the easiest thing to test next. Our guides to the best hours, such as [the one for Instagram](/blog/time-to-post-on-instagram), are a sensible place to pick a new slot from. Once ten of your posts have results, [Capybaroar's analytics](/social-media-analytics) also suggest hours based on how your own posts have done.

## Why Does My Post Have Good Reach but Low Engagement?

When a post has good reach and low engagement, the first line is usually the place to look. Read only that line, as if a stranger wrote it. Would you stop?

Say you run a plant shop and the post opened with "We're excited to share some news from our team!" A customer can't tell what's in it for them. "Your monstera is dropping leaves because of the radiator" gives the same person a reason to stay. The rest of the post can be identical.

If the opening is fine, look at the topic. Posts about your company often do worse than posts about your customer's problem, so check how many of your weak ones begin with "we". For videos, open the watch-time numbers and see where people leave. Instagram has a skip rate for Reels, and [YouTube Studio](https://support.google.com/youtube/answer/12220281) shows how many people watched a Short and how many swiped away.

## Why Does My Post Get Likes but No Clicks?

Posts often get likes but no clicks because the link can't be tapped, or because the words around it don't say what people will get. A web address in an Instagram caption usually isn't clickable, and that alone explains many "failed" posts. If the link worked, look at the words around it. "Learn more" promises nothing, while "See the price for a 3-room flat" tells people what they'll get.

A post can also do its job without a click, for example when it answers the whole question by itself. Our tutorial on [tracking clicks and conversions](/blog/track-clicks-and-conversions-from-social-posts) helps you tell the two apart.

## How to Keep a Log of Underperforming Posts

Write down each weak post with its numbers, your best guess at the reason and one thing to change. A log like this is useful because after ten or so entries you'll often find the same reason written down four times. Paste this into a sheet:

::code Weak post log (CSV)
Date,Network,Kind of post,Topic,First line,Reach vs my median,Engagement rate vs my median,Clicks vs my median,Where people stopped,My best guess why,One thing to change,Result of the retry
2027-03-02,Instagram,Photo,Spring opening hours,"We're excited to share...",0.9,0.4,0.3,Scrolled past,First line about us,Start with the customer's question,
::end

Then make the same post again with only that one thing changed. If you change several at once, you won't know which one helped.

It helps to be careful with conclusions, too, because small differences need huge numbers before they mean anything. By a [common rule of thumb](https://www.evanmiller.org/how-not-to-run-an-ab-test.html), telling a 2% click rate from a 2.4% one takes about 19,600 views of each version. Most small accounts will never have that, so look for big changes that repeat, such as reach that doubles twice in a row.

In Capybaroar, our own tool, you can open a published post on the calendar to see its results, press **Post again** to get a fresh draft, and use **Stronger first line** in the Rewrite menu for some other openings to choose from.

Capybaroar's Analytics screen lists your top posts and which kinds do best. It doesn't list your weakest ones, so the log is still worth keeping.

::capy composer | Post it again with one change | Open the old post, press Post again, change one thing, and pick a new time for it. | /social-media-scheduler | See the scheduler

If you'd like a second opinion, copy a few rows of your log into Claude or ChatGPT with this:

::prompt Find out why my posts underperform
Below is a log of my social posts that did badly, plus five that did well.

1. Group the weak posts by where people stopped: not shown, scrolled past, or didn't click.
2. For each group, tell me what the weak posts have in common that the good ones don't.
3. Say how sure you are, and which patterns rest on fewer than four posts.
4. Suggest one change to test on my next three posts.
5. Rewrite the first line of my weakest post in three different ways, without adding facts I didn't give you.

[Paste your log and your five good posts here]
::end

::product claritia | If people click and then leave, the trouble is on the page they land on, and a shorter form with a quick follow-up email often helps more than another post.

## How to Fix Your First Underperforming Post

Choose the post from last month that fell furthest below your median, work out where people stopped, and write down one guess. A new version is usually quicker to make than a new post, since most of the work is done. Some posts will still fall flat after that, and it's fine to let those go and make the next one.

## FAQ

### How long should I wait before I decide a post underperformed?
Give it about a week. Pinterest Pins and YouTube videos can keep finding people for months, so be more patient with those than with a post on X.

### Should I delete posts that did badly?
Usually there's no need. A quiet post does no harm to visitors who never see it, and you'd lose the numbers you could learn from. Deleting makes sense if something in it is wrong or out of date.

### Do underperforming posts mean I've been shadowbanned?
Usually not. A shadowban is when a network shows your posts to fewer people without telling you, and most drops have a plainer cause, such as fewer posts, a holiday or a weaker opening. If every post falls at once and stays there, check Account Status on Instagram, and read our guide on [avoiding a shadowban](/blog/avoid-shadowban).

### Should I pay to boost an underperforming post?
You can, but it's often better to boost one that already did well with your followers. Money buys a post more views, and it won't fix an opening that people skip.
