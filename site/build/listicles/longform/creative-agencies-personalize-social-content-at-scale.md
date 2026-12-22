---
title: How Creative Agencies Personalize Social Content at Scale
desc: How to make forty posts that each feel written for their reader: a system of fixed and changing parts, a worked example, a voice card, and a prompt to copy.
keyword: personalize social content at scale
tags: agency, personalization, content creation, bulk scheduling
kind: guide
product: libertino
cover: {"type": "repurpose", "from": "text", "bg": "yolk"}
heroAlt: One piece of content turned into four posts for different networks
publish: 2027-03-09T10:48:00Z
---
Forty posts can each feel written for their reader when only a few parts of every post change, and you've decided beforehand which parts those are. That's how a small team can look after many clients, cities or audiences without writing everything from zero and without sending the same bland line to all of them.

You'll need a day to set the system up for your first campaign. After that, the hours go into the idea and the details that matter, and the rest is filling in and checking.

::answer
Write one strong post first. Mark the parts that stay the same (the idea, the offer, the facts) and the two or three parts that change (the opening line, the example, the picture, the call to action). List the changing parts in a table with one row per audience, fill it with real details, then turn the rows into posts and have a person check each one.

Personalize the parts people notice: the first line, the picture and the local detail. The middle can usually stay.
::end

## What people notice, and what they don't

Putting a city name in a caption doesn't make it personal. "Hello Denver!" could be followed by anything. A line about the hill everyone in that neighborhood hates cycling up could only be for them.

So before you make versions, decide what kind of difference each one needs. There are three kinds, and most campaigns use one or two of them.

| What changes | A small example | Where the details come from |
|---|---|---|
| The client's voice | A law firm says "please call us", a skate shop says "come say hi" | The client's own emails and old posts |
| The network | A story with line breaks on LinkedIn, one short thought on Threads | How people use each app |
| The audience or place | Opening hours, a local team, the weather that week | The people who work there |

The third kind takes the most effort, because nobody at your desk knows these things. It's also the one that makes a post feel real, so plan a little time to collect it.

## Split the post into fixed and changing parts

Take your best draft and color each part. The fixed parts protect the message, and the changing parts carry the personal touch.

| Part of the post | Fixed or changing | Why |
|---|---|---|
| The idea | Fixed | It's what the client approved |
| Facts, prices, dates | Fixed for each client | A mistake here gets copied into every version |
| First line | Changing | It decides whether people keep reading |
| Example or story | Changing | It's where someone sees themselves |
| Picture | Changing if you can | A familiar street does more than any caption |
| Call to action | Changing | "Book a class" and "Reply with your size" suit different places |
| Legal line | Fixed | Someone checked that wording |

Two or three changing parts is a good number. With five or more, you're writing new posts again, and checking them takes longer than it should.

## A worked example: one gym, four towns

Say your client has four gyms, and January's idea is "your first class is on us, and nobody will be watching you". You want it on Instagram and Facebook for each gym, so that's eight posts.

First, ask each gym manager three questions: What do newcomers worry about? Who will they meet at the door? What's nearby that everyone knows? The answers become the table.

| Gym | First line | Person at the door | Local detail |
|---|---|---|---|
| Riverside | "I haven't run since school." Good, start here. | Ana, who teaches the 7 AM class | Two minutes from the ferry |
| Old Town | You can come straight from the office. We have hair dryers. | Marcus, at the desk until 10 PM | Above the bakery |
| Hillcrest | Bring the kids. There's a play corner by the mats. | Priya, who has two of her own | Parking behind the library |
| Northgate | Bad knees? Tell Tom. He's heard it all. | Tom, a trained physio | Next to the market |

Now the finished Instagram post for one gym:

::copy Hillcrest, ready to post | instagram
Bring the kids. There's a play corner by the mats.

Your first class at Hillcrest is on us in January. Priya will meet you at the door, and she has two of her own, so she won't blink if someone needs a snack halfway through.

Nobody will be watching you. Half the room is new this month.

Parking is behind the library. Book your class through the link in our bio.
::end

The Old Town version would open with hair dryers and send people to Marcus, and it would feel like a different post. The offer and the promise are the same in both, so the client only has to approve those once.

## Write a voice card for each client

When several people (or an AI tool) write for the same client, a short voice card keeps the posts sounding alike. Half a page is plenty. Fill it from things the client has already written, since people describe their own voice differently from how they use it.

::copy A voice card to fill in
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

## Let AI write versions from your facts

AI is quick at turning a table into drafts, and poor at knowing what's true in Hillcrest. Give it the facts and ask it to stay inside them.

::prompt Turn a table into personal versions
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

The "needs detail" line is there for a reason. Without it, AI tends to invent a friendly local fact, and the people who live there will spot it at once.

## Get the versions onto the calendar

Copying eight posts by hand is fine. For forty, a spreadsheet saves your evening. Here's how the gym example looks as a file that Capybaroar's [bulk screen](/bulk-scheduling) can read, with up to 500 rows:

::code january-gyms.csv
date,time,channels,text,media url,campaign
2027-01-04,07:30,Hillcrest Instagram,"Bring the kids. There's a play corner by the mats. ...",https://example.com/hillcrest.jpg,First class free
2027-01-04,12:15,Old Town Instagram,"You can come straight from the office. We have hair dryers. ...",https://example.com/oldtown.jpg,First class free
2027-01-05,07:30,Riverside Instagram,"I haven't run since school. Good, start here. ...",https://example.com/riverside.jpg,First class free
::end

The names in the `channels` column match the names of your connected channels, and each row belongs to one client. For versions by network, there's a shorter way: write the post once, then use the **Text for** menu in the editor to give LinkedIn or Threads its own text.

::capy composer | One post, with its own words for each channel | Pick your channels in Capybaroar, write the main text, then change it for the networks that need something different. Each counter shows the right limit. | /social-media-scheduler | See the scheduler

If you'd like to go further with this part, we have guides on [AI versions for each network](/blog/ai-social-post-personalization-by-network) and [bulk scheduling personalized posts](/blog/bulk-scheduling-personalized-posts).

## Check a big batch without missing things

One wrong date in the table can end up in ten posts, so the check deserves real time in your plan. Reading forty versions in a row makes anyone's eyes slide, so it helps to look for one thing at a time.

::checklist Before a batch goes out
- Every name, address, price and date matches the table
- Each post is on the right client's channel
- The picture shows the right place
- You've read the first lines alone, one after another, and no two sound alike
- Someone who knows the place has read at least one post for it
- The legal line is there, word for word
::end

If your clients approve posts themselves, show them the master post and two versions, and agree that the rest follow the same rules. It's a kinder request than forty separate approvals.

::product libertino | Collecting local details from four managers is a small project of its own, and it goes better when each request has an owner, a date and one place for the answers.

## Run it with one post and three audiences

Take a post that did well last month and choose three groups it could speak to. Change the first line, the example and the picture for each, and leave the rest alone. Once you've seen how far those small changes go, forty posts will look like a much friendlier number.

## FAQ

### How many versions of a post should an agency make?
Make a version only when you have a real detail that sets that audience apart. Three good versions will usually serve a client better than twelve that differ by a place name.

### Will networks punish me for posting similar content on several accounts?
Each network has its own spam rules, so it's a good idea to read the ones you use. Different accounts posting versions with their own first line, picture and details look like normal posts, while the very same text on many accounts can come across as spam to people and to filters.

### Do personalized posts really do better?
It depends on the campaign, so compare them on your own channels. One clue comes from DSMN8, which sells employee posting software: in [its 2026 report on staff posts on LinkedIn](https://dsmn8.com/resources/employee-advocacy-personalization-report-2026/), the ones people had made their own did much better than unchanged suggested captions.

### Who should own the table of details?
Give it to one person per client, usually the account manager. When everyone can edit it and nobody owns it, opening hours tend to go out of date.
