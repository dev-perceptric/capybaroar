---
title: Claude for Marketing Agencies: 7 Workflows with Prompts
desc: How to use Claude for marketing agencies: seven jobs, from learning a client's voice to checking next week's posts, each with a prompt and an example answer.
keyword: claude for marketing agencies
tags: claude, agencies, ai, prompts, workflows
kind: guide
product: libertino
cover: {"type": "agent", "ai": "claude", "networks": ["instagram", "facebook", "linkedin"], "bg": "yolk", "mix": true}
publish: 2027-03-10T16:36:00Z
---
Marketing agencies can hand Claude a lot of the small translations that fill the week, such as turning what a client said into what the writer needs, or what the numbers show into what the client can use. Below are seven of those jobs, each with a prompt to copy and an example of what comes back.

The first four need only a chat window. The last three connect Claude to your calendar, so it can look at real posts and results. If you work for a single brand, our guide to [Claude for social media](/blog/claude-for-social-media-7-workflows-with-prompts-and-examples) will probably fit you better.

::answer
Marketing agencies can use Claude to write a voice guide from a client's old posts, read a proposal the way the client will, turn vague feedback into clear edits and write handover notes. Connected to a scheduler, it can also plan a client's month as drafts, check the week for every client and explain the results.

Claude has a free plan. Pro is $20 a month, or $17 a month when you pay for a year.
::end

## How to Protect Client Information When You Use Claude

Before you use Claude for client work, check what the contract says about AI tools and take out anything private. It only needs a couple of minutes, and it matters because client work comes with other people's information in it.

- Look in your contract for a line about AI tools. If there isn't one, ask. Most clients appreciate the question, and some have a policy.
- Take out names of customers, phone numbers, prices that aren't public and anything marked confidential.
- Tell your team the same rules, because a shared habit is easier to keep than a private one.

It also helps to start a new chat for each client. That way one client's tone of voice or plans won't end up in another client's posts.

## Claude Workflows for Marketing Agencies

These four workflows need only a Claude chat, and they cover voice guides, proposals, client feedback and handovers. The examples come from an invented agency with a physiotherapy clinic, a cheese shop and a language school as clients.

### 1. Write a client voice guide from old posts

New writers usually learn a client's voice by getting it wrong for a month. This prompt gives them a head start.

::prompt Claude prompt for a client voice guide
<posts>
[Paste 10 to 15 posts the client liked, in their own words where possible]
</posts>

<disliked>
[Paste 2 or 3 posts the client asked you to change, with their comments]
</disliked>

Write a voice guide for a new writer on this account. It has to fit in 1,500 characters.
Describe how they talk, with a short quote from the posts for each point. Include sentence length, how they greet people, what they joke about, and what they never do.
Then list up to 10 words to avoid, based on the posts they disliked.
Only describe what you can see in these posts.
::end

::note What Claude might answer for the cheese shop
**How they talk:** Like someone leaning over a counter. "Try this one first, then argue with me." They address one person at a time and never say "customers".

**Words to avoid:** artisan, indulge, foodie, curated
::end

The 1,500-character limit is there because that's the size of the voice note in Capybaroar's brand kit, so you can paste it in there too, and the AI inside Capybaroar will follow it when it drafts for that client.

### 2. Check a client proposal before you send it

After you've read your own proposal ten times, it's hard to see what's missing. Claude can read it for the first time, the way your client will.

::prompt Claude prompt to check a proposal
<proposal>
[Paste your draft proposal]
</proposal>

<call_notes>
[Paste what the client told you: goal, worry, budget, who decides]
</call_notes>

Read this as [the client's role], who has 10 minutes and two other proposals on the desk.
1. What would you still not know after reading it?
2. Which sentences could appear in any agency's proposal?
3. Where could the two of us understand "included" differently?
4. Which worry from the call have I not answered?
Quote the exact line for each point. Don't rewrite anything yet.
::end

::note What Claude might answer for the language school
**Could mean two things:** "Community management included." She may expect replies on Saturdays, when the school runs its classes. Your notes say weekdays only.
::end

Question 3 is the one to read twice, because different ideas of "included" can cost you hours later. If you'd like a structure to start from, we have a guide to [writing the proposal](/blog/how-to-write-a-social-media-proposal-that-wins-clients).

### 3. Turn vague client feedback into edits

Clients can usually tell when something feels off, even when all they can say is "I don't love it". Claude can suggest what they might mean, and you can check with one question.

::prompt Claude prompt to understand client feedback
<post>
[Paste the post]
</post>

<feedback>
[Paste the client's comment exactly as they wrote it]
</feedback>

<voice>
[Paste the voice guide]
</voice>

Give me the three likeliest things the client means, most likely first. For each, show the smallest edit that would fix it.
Then write one friendly question I can send that would tell me which of the three it is.
::end

::note What Claude might answer for the clinic
**Feedback:** "It feels a bit salesy?"

**Most likely:** the post asks people to book in the first line. **Smallest edit:** move the booking link to the end and open with the stretch.

**Question to send:** "Is it the 'book now' at the start that bothers you, or the tone all the way through?"
::end

### 4. Write a client handover before a vacation

A lot of what an agency knows about a client can sit in one person's head. This prompt gets it onto a page while that person is still at their desk.

::prompt Claude prompt for a one-page client handover
I look after [client] and I'll be away from [date] to [date]. A colleague who has never worked on this account will cover for me.

Interview me with up to 8 short questions, one at a time. Cover: what's already scheduled, what's waiting for approval, who to contact and how they like to be contacted, what could go wrong while I'm gone, and what my colleague should leave alone until I'm back.

Then write a handover that fits on one page, with the most urgent things first. Mark anything I was unsure about.
::end

::note Example line from a finished handover
"Marta approves posts from her phone, usually after 8 p.m. If she hasn't answered by the next morning, call. She won't mind."
::end

## How to Connect Claude to Your Clients' Social Media Calendar

To connect Claude to your clients' calendar, add your scheduler as a connector in Claude's settings and sign in. The last three workflows need this, because Claude has to see your clients' posts. The connection runs on MCP, short for Model Context Protocol, [an open standard](https://modelcontextprotocol.io/docs/getting-started/intro) for connecting AI apps to other tools. Several schedulers support it. These steps are for Capybaroar, which is ours, and they're correct at the time of writing.

1. Open the [connectors page](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) in Claude's settings, click **+ Add**, then **Add custom connector**.
   - On Claude's Team plan, an owner adds it first under **Organization settings**, and then everybody clicks **Connect** for themselves.
2. Paste `https://app.capybaroar.com/api/mcp` and name it Capybaroar.
3. Sign in to Capybaroar, choose your workspace and click **Allow**.
4. In a chat, click **+**, choose **Connectors** and turn it on.

::note Which login to use when you connect Claude
Claude can do what the person who signed in can do. Posts from an editor wait for approval in every client brand that asks for it. Posts from owners and admins don't, so agencies may want writers to connect with an editor login.
::end

::capy agent | Work on every client's calendar from Claude | Claude can look up a client's channels, save drafts and read results. It keeps posts as drafts until you ask it to schedule them. | /claude | See Claude and Capybaroar

## How to Use Claude for Agency Social Media Management

Once it's connected, Claude can plan a client's month as drafts, check the coming week for every client and explain the results.

### 5. Plan a client's month of posts as drafts

::prompt Claude prompt for a month of client drafts
Use Capybaroar. Work only on the brand [client], and tell me the channels you find there before you write anything.

Look at the last 30 days of posts and results. Then plan [number] posts for [month]:
- [Dates that matter: events, offers, holidays]
- Topics we agreed on: [list]
- Don't repeat a topic from the past two weeks

Show me the plan as a table with date, channel, topic and the first line. Wait for my okay, then save the posts as drafts.
::end

::note What Claude might answer for the language school
| Date | Channel | First line |
|---|---|---|
| Mon, Jan 11 | Instagram | You don't have to be good at languages. You have to be here on Tuesdays. |
| Thu, Jan 14 | LinkedIn Page | Three of last year's students moved abroad for work. |

"I found no facts about those three students. Can you confirm them, or shall I swap the post?"
::end

It helps to ask for the table first, because fixing a plan takes minutes and fixing 20 finished posts takes an afternoon.

### 6. Check next week's posts for every client

Going through every client's calendar on a Friday is slow, careful work. Claude can do the first pass and leave you the short list.

::prompt Claude prompt for a Friday check of all clients
Use Capybaroar. Go through all my brands and look at the next 7 days.

For each brand, tell me:
- Days with nothing planned
- Posts that are still drafts or waiting for approval, with their dates
- Posts that failed and why, if the reason is shown
- Two posts on the same topic within three days

Put the brands with problems first, and list the ones that are fine in a single line at the end. Don't change anything.
::end

::note What Claude might answer for the Friday check
**Cheese shop:** Saturday's post is still waiting for approval. It's about the Saturday tasting, so it needs a yes by Friday evening.

**Fine:** clinic, language school
::end

### 7. Explain monthly results to a client

::prompt Claude prompt for monthly report notes
Use Capybaroar. Get the results for the brand [client] for the last 30 days and the 30 days before.

Write the notes for their report in under 150 words. The reader is [name], who [runs the shop and doesn't use marketing words].
Start with what changed and what it means for [goal]. Name the best post and suggest why it worked. End with one thing we'd do next month.
Use only numbers you got from Capybaroar. If there's no data for a channel, say so.
::end

::note What Claude might answer for the clinic
"More people saw you in January, mostly because of the desk-stretch video. It was shared more than anything else we've posted, probably since people sent it to coworkers. We'd film two more in the same spot next month. There are no results for TikTok in here, so I've left it out."
::end

You can paste those notes into the **Notes** section of a [client report](/client-reports). Please check the numbers against the screen before you send them, because a confident sentence with a wrong figure in it is the kind of thing clients remember.

::product libertino | Claude can write the brief for a client's next campaign, and you can stay in the same chat to make the pictures and clips that go with it.

## Conclusion

Claude can help a marketing agency with voice guides, client feedback, handovers and a weekly look at every calendar, and a person still checks what it writes. To see if it suits your team, try the Friday check with your own calendar, or the feedback prompt with the last comment that made you sigh.

It helps to keep the prompts that work in a shared document, each with a good answer next to it, so the whole team starts from the same point. In a month you'll have a small collection that sounds like your agency, and new people will be glad to find it.

## FAQ

### Can everyone at my agency share one Claude account?
It's better for each person to have their own. Connections act as the person who signed in, so a shared login makes it hard to see who did what. Claude's [pricing page](https://claude.com/pricing) shows the options for teams.

### Will Claude mix up my clients?
It works with what's in the chat, so one chat per client lowers the risk a lot. Naming the brand in the prompt, and asking which channels it found, catches most of what's left.

### Can Claude post to a client's social media by itself?
No, it needs a connected tool to reach your channels. With Capybaroar it saves drafts unless you ask it to schedule or publish.

### Should a marketing agency tell clients it uses Claude?
We'd say yes. Explain what it does, such as drafts and checks, and who reads everything before it goes out. That's usually what they want to know.
