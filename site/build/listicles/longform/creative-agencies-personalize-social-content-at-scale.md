---
title: How Creative Agencies Personalize Social Content at Scale
desc: How to personalize social content at scale: split each post into fixed and changing parts, follow a worked example, and copy a voice card and an AI prompt.
keyword: personalize social content at scale
tags: agency, personalization, content creation, bulk scheduling
kind: guide
product: libertino
cover: {"type": "repurpose", "from": "text", "bg": "yolk"}
publish: 2027-03-09T10:48:00Z
---
You can personalize social content at scale when only a few parts of every post change, and you've decided beforehand which parts those are. That way, a small team can look after many clients, cities or audiences with forty posts that each feel written for their reader, without starting every one from zero.

You'll need about a day to set the system up for your first campaign. After that, your hours go into the idea and the details that matter, and the rest is filling in and checking.

::answer
Write one strong post first. Mark the parts that stay the same (the idea, the offer, the facts) and the two or three parts that change (the opening line, the example, the picture, the call to action). List the changing parts in a table with one row per audience, fill it with real details, then turn the rows into posts and have a person check each one.

Personalize the parts people notice: the first line, the picture and the local detail. The middle can usually stay.
::end

## 3 Ways to Personalize Social Media Content

You can personalize social content by client voice, by network, or by audience and place. What the three have in common is a detail that fits one group of readers. A city name on its own doesn't do that, because "Hello Denver!" could be followed by anything. A line about the hill everyone in that neighborhood hates cycling up could only be for them.

Before you make versions, decide which of these differences your campaign needs. Most campaigns use one or two.

| What changes | A small example | Where the details come from |
|---|---|---|
| The client's voice | A law firm says "please call us", a skate shop says "come say hi" | The client's own emails and old posts |
| The network | A story with line breaks on LinkedIn, one short thought on Threads | How people use each app |
| The audience or place | Opening hours, a local team, the weather that week | The people who work there |

Details about an audience or place take the most effort, because nobody at your desk knows them. They also do the most to make a post feel real, so plan a little time to collect them.

## Which Parts of a Social Media Post to Personalize

The parts to personalize are the first line, the example, the picture and the call to action, while the idea, the facts and the legal line stay the same. Take your best draft and give each part a color, so everyone on the team can see what they may change.

| Part of the post | Fixed or changing | Why |
|---|---|---|
| The idea | Fixed | It's what the client approved |
| Facts, prices, dates | Fixed for each client | A mistake here gets copied into every version |
| First line | Changing | It decides whether people keep reading |
| Example or story | Changing | It's where someone sees themselves |
| Picture | Changing if you can | A familiar street does more than any caption |
| Call to action | Changing | "Book a class" and "Reply with your size" suit different places |
| Legal line | Fixed | Someone checked that wording |

Try to change two or three of these in each version. With five or more, you're writing new posts again, and checking them takes longer than it should.

## Personalized Social Content Example: One Gym, Four Towns

In this example, one approved idea becomes eight posts for four gyms, and only the first line, the person and the local detail change. Say January's idea is "your first class is on us, and nobody will be watching you", and your client wants it on Instagram and Facebook for each gym.

First, ask each gym manager three questions: What do newcomers worry about? Who will they meet at the door? What's nearby that everyone knows? Their answers fill the table.

| Gym | First line | Person at the door | Local detail |
|---|---|---|---|
| Riverside | "I haven't run since school." Good, start here. | Ana, who teaches the 7 AM class | Two minutes from the ferry |
| Old Town | You can come straight from the office. We have hair dryers. | Marcus, at the desk until 10 PM | Above the bakery |
| Hillcrest | Bring the kids. There's a play corner by the mats. | Priya, who has two of her own | Parking behind the library |
| Northgate | Bad knees? Tell Tom. He's heard it all. | Tom, a trained physio | Next to the market |

Now the finished Instagram post for one gym:

::copy Personalized Instagram post for the Hillcrest gym | instagram
Bring the kids. There's a play corner by the mats.

Your first class at Hillcrest is on us in January. Priya will meet you at the door, and she has two of her own, so she won't blink if someone needs a snack halfway through.

Nobody will be watching you. Half the room is new this month.

Parking is behind the library. Book your class through the link in our bio.
::end

The Old Town version would open with hair dryers and send people to Marcus, and it would feel like a different post. The offer and the promise are the same in both, so the client only has to approve those once.

## How to Write a Brand Voice Card for Each Client's Content

A brand voice card is half a page that shows how one client sounds, so posts stay alike when several people (or an AI tool) write them. It helps to fill it from things the client has already written, since people often describe their own voice differently from how they use it.

::copy Brand voice card template
Client: [name]

We sound like: [a person or a job, such as "the friendly vet who's been here for 20 years"]
We never sound like: [such as "a bank" or "a teenager"]

Words we use: [five words or phrases]
Words we avoid: [five words or phrases]

Sentences: [short and plain, or longer with a story]
Emoji: [none, one per post, or freely]
We call our customers: [guests, members, neighbors]

A post that sounds just like us: [paste one]
A post that didn't: [paste one, and say why]
::end

In Capybaroar, our own tool, each client is a brand with its own brand kit. The **Voice** field (up to 1,500 characters) and the list of words to avoid go there, and the AI follows them whenever it rewrites a post or drafts one for that brand. There's more on this in [keeping your brand voice when AI helps](/blog/how-to-keep-your-brand-voice-when-using-ai-for-social-posts).

## How to Personalize Social Content With AI

To personalize social content with AI, give it the approved post and your table of details, and ask it to use only those facts. AI is quick at turning a table into drafts, and poor at knowing what's true in Hillcrest.

::prompt Write personalized posts from a table of details
You're writing social posts for [client]. Here is their voice card:
[paste the voice card]

Here is the approved post:
[paste the post]

Keep these parts word for word: [offer, dates, legal line].
Change only these parts: the first line, the example, and the call to action.

Here is a table with one row for each version:
[paste the table]

Write one post per row for [network], under [number] characters. Use only facts from that row. If a row has too little to make the post feel local, don't fill the gap. Write "needs detail" and tell me what to ask. Make sure no two first lines are built the same way.
::end

The "needs detail" line is there because AI tends to invent a friendly local fact when it has nothing to work with, and the people who live there will spot it at once.

## How to Schedule Personalized Posts in Bulk

To schedule personalized posts in bulk, put one post on each row of a spreadsheet and upload the file to your scheduler. For eight posts, copying by hand is fine. For forty, a spreadsheet saves your evening. Here's how the gym example looks as a file that Capybaroar's [bulk screen](/bulk-scheduling) can read, with up to 500 rows:

::code january-gyms.csv
date,time,channels,text,media url,campaign
2027-01-04,07:30,Hillcrest Instagram,"Bring the kids. There's a play corner by the mats. ...",https://example.com/hillcrest.jpg,First class free
2027-01-04,12:15,Old Town Instagram,"You can come straight from the office. We have hair dryers. ...",https://example.com/oldtown.jpg,First class free
2027-01-05,07:30,Riverside Instagram,"I haven't run since school. Good, start here. ...",https://example.com/riverside.jpg,First class free
::end

The names in the `channels` column match the names of your connected channels, and each row belongs to one client. If you only need versions by network, there's a shorter way: write the post once, then use the **Text for** menu in the editor to give LinkedIn or Threads its own text.

::capy composer | One post, with its own words for each channel | Pick your channels in Capybaroar, write the main text, then change it for the networks that need something different. Each counter shows the right limit. | /social-media-scheduler | See the scheduler

For more detail, we have guides on [AI versions for each network](/blog/ai-social-post-personalization-by-network) and [bulk scheduling personalized posts](/blog/bulk-scheduling-personalized-posts).

## How to Check a Large Batch of Personalized Posts

The easiest way to check a large batch is to look for one thing at a time, because reading forty versions in a row makes anyone's eyes slide. Give this step real time in your plan, since one wrong date in the table can end up in ten posts.

::checklist Checklist for a batch of personalized posts
- Every name, address, price and date matches the table
- Each post is on the right client's channel
- The picture shows the right place
- You've read the first lines alone, one after another, and no two sound alike
- Someone who knows the place has read at least one post for it
- The legal line is there, word for word
::end

If your clients approve posts themselves, show them the master post and two versions, and agree that the rest follow the same rules. It's a kinder request than forty separate approvals.

::product libertino | Collecting local details from four managers is a small project of its own, and it goes better when each request has an owner, a date and one place for the answers.

## Conclusion

Creative agencies personalize social content at scale by keeping the idea and the facts fixed, changing two or three parts that people notice, and having a person check each post. To see how it works for you, take a post that did well last month and choose three groups it could speak to. Change the first line, the example and the picture for each, and leave the rest alone. Once you've seen how far those small changes go, forty posts will look like a much friendlier number.

## FAQ

### How many personalized versions of a post should an agency make?
Make a version only when you have a real detail that sets that audience apart. Three good versions will usually serve a client better than twelve that differ by a place name.

### Is it spam to post similar content on several social media accounts?
Each network has its own spam rules, so it's a good idea to read the ones you use. Different accounts posting versions with their own first line, picture and details look like normal posts, while the very same text on many accounts can come across as spam to people and to filters.

### Do personalized social media posts perform better?
It depends on the campaign, so compare them on your own channels. One clue comes from DSMN8, which sells employee posting software: in [its 2026 report on staff posts on LinkedIn](https://dsmn8.com/resources/employee-advocacy-personalization-report-2026/), the ones people had made their own did much better than unchanged suggested captions.

### Who at the agency should own the table of local details?
Give it to one person per client, usually the account manager. When everyone can edit it and nobody owns it, opening hours tend to go out of date.
