---
title: How to Schedule Posts From Claude With the Capybaroar MCP
desc: Connect Claude to Capybaroar in five minutes, then draft, queue and schedule posts from a chat. See which words do what, with prompts and a worked example.
keyword: schedule posts from claude
tags: claude, mcp, scheduling, capybaroar
kind: tutorial
product: arrowsterr
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"]}
heroAlt: Claude connected through Capybaroar to Instagram, LinkedIn and TikTok
publish: 2027-03-01T08:26:00Z
---
"Save these as drafts for next week" is all it takes, once Claude is connected to your Capybaroar calendar. You write together in the chat, and the posts turn up on the right days with the right accounts ticked.

The setup takes about five minutes. Most of this page is about what to say afterward, because a small change in your wording decides whether a post waits for you or goes out.

::answer
In Claude, add a custom connector with the address `https://app.capybaroar.com/api/mcp`, sign in to Capybaroar and press **Allow**. Then ask for posts in a new chat. Claude saves them as drafts unless you clearly ask it to schedule, queue or publish them.

- It works on every Capybaroar plan, and with Claude's free plan too.
- MCP (Model Context Protocol) is the standard that lets AI apps use other tools.
::end

## Connect Claude to Capybaroar

Have your social accounts connected in Capybaroar first, since Claude can only use channels that are already there. These are the steps at the time of writing, from [Claude's help page](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

1. In Claude, open your settings and go to **Connectors**.
2. Click **+ Add**, then **Add custom connector**.
3. Paste `https://app.capybaroar.com/api/mcp`, click **Continue** and name it Capybaroar.
4. Leave the sign-in choice as it is and click **Add**.
5. Press **Connect** if you see it, sign in to Capybaroar, choose your workspace and press **Allow**.
6. Start a new chat, click **+**, open **Connectors** and switch Capybaroar on.

If you use Claude Code in a terminal, this one line does it, and then `/mcp` lets you sign in:

::code Claude Code
claude mcp add --transport http capybaroar https://app.capybaroar.com/api/mcp
::end

On a Team or Enterprise plan, an owner adds the connector first. That setup, along with other calendars, is covered in [connecting Claude to your social media calendar](/blog/how-to-connect-claude-to-your-social-media-calendar-with-mcp).

## Which words do what

Claude chooses between four actions based on how you ask. It's good to know all four before you're in a hurry.

| If you say | What happens | Good for |
|---|---|---|
| "Save as drafts for Monday to Friday" | They sit on the calendar in gray. Nothing goes out | Almost everything, at first |
| "Add them to my queue" | Each takes your next free posting time and will go out then | Posts without a fixed date |
| "Schedule it for Tuesday at 9, Chicago time" | It's booked and will go out at that time | Launches and events |
| "Post it now" | It goes out right away, after Claude checks with you | Rarely |

The second one is easy to misread. "Queue" sounds like a waiting room, but queued posts are scheduled. If you want your calendar's rhythm *and* a chance to read everything first, ask for "drafts at my next queue times".

Mention a city whenever you give an hour. Capybaroar tells Claude which time zone your workspace uses, and that may differ from where you're sitting today.

## Your first request, start to finish

Say you run a bike repair shop with a LinkedIn Page and a Facebook Page. Spring is coming and you'd like people to book early. You might write:

::prompt A week of drafts
Use Capybaroar. Look at my channels and what I posted in the last 30 days.

Then write four posts for next week about booking a spring service before the rush.
Facts: a full service is $85 and takes two days. Bookings open Monday. Last April the wait was three weeks.
Post on LinkedIn and Facebook. For LinkedIn, speak to people who bike to work.
Save them as drafts at 8:30 AM Denver time, Monday to Thursday.

When you're done, show me a table with the day, channel and first line of each post.
::end

Behind the scenes, Claude works through a few of Capybaroar's tools. It uses `list_channels` to see your accounts and their limits, `list_posts` to read what you've posted, and `create_posts` to save the drafts. The prompt gives real facts for a reason. Capybaroar tells Claude never to make up numbers, quotes or customer names, but it can't know that your price went up last week. The more you give it, the less you'll fix.

Now you react the way you would with a colleague: "Tuesday's is too salesy, start with the three-week wait" or "swap Wednesday and Thursday". Claude can change the drafts that are already on your calendar, so there's no need to make new ones.

## Go from draft to scheduled

There are two good ways to finish.

**Do it yourself in Capybaroar.** Open each draft from the calendar, look at the preview, and press **Schedule**. We'd recommend this for the first few weeks. You see the picture, the line breaks and the profile it's going to, which a chat can't show you as well.

**Let Claude do it.** Once you trust the routine, use a prompt that makes it show you everything first:

::prompt Check, then schedule
Read back the four drafts for next week in full, with the channel, day and time for each one.
Point out anything that looks wrong: a missing link, a date that doesn't match the day, or text over the limit.
Wait for me to say "go". Then schedule all four at the times they have now.
::end

::capy agent | Drafts in the chat, posts on your calendar | Claude writes and saves, and you see each post with its preview before it goes out. | /claude | See Claude and Capybaroar

## Three more prompts worth saving

::prompt Fill the gaps
Use Capybaroar. List what's scheduled for the next 14 days and name the days with nothing on them. Suggest one topic for each empty day, based on my best posts from the last 90 days. Don't write anything until I've picked.
::end

::prompt One article, three posts
Turn this article into a LinkedIn post, a Facebook post and a Bluesky thread of 4 parts: [paste the article]
Use a different opening for each. Save all three as drafts for [day] at [time], [city] time.
::end

::prompt See what failed
Use Capybaroar. Did any posts fail in the last 7 days? For each one, tell me the channel, the reason in plain words, and what I need to do. Don't resend anything.
::end

If you'd like prompts for the writing itself, try our [Claude prompts for LinkedIn posts](/blog/claude-prompts-linkedin-posts).

## Adding pictures

This part is still a bit clumsy. Claude can't pass a file from your chat to a custom connector. You have two easy ways around it:

- Upload the picture to **Media** in Capybaroar, then say "attach the newest picture in my media library to Tuesday's post".
- If the picture is already online, give Claude the public link and it can add it to your library from there.

Instagram, TikTok, YouTube and Pinterest always need a picture or video, so sort that out before you ask to schedule those.

Claude can make pictures through Capybaroar as well, using your AI credits, but only if you connect with a private MCP link. In Capybaroar, open **Settings**, then **API and MCP**, press **New key** and copy the **MCP link**. Anyone who has that link can post as you, so treat it like a password.

## What Claude can and can't do here

It works as you. If you're an editor and a brand needs approval, the posts you make through Claude wait for approval, the same as in the app. If you can't open a brand, neither can Claude. It asks before it deletes anything.

It can't connect a new account, make a brand, or edit a post that's already live. Those stay in the app.

If you ever want to end the connection, open **Settings**, then **API and MCP**, find Claude under **Connected apps** and remove it. It stops working right away, and your posts stay where they are.

## If you get an error

Most messages have a quick fix.

| Message | What to do |
|---|---|
| Add time slots to your queue in Settings first | Your queue is empty. Add a few times in **Settings**, then **Queue** |
| Pick channels from one brand | Ask for one set of posts per brand |
| There aren't enough results yet to know the best times | Give a time yourself. Best times need 10 posts with results |
| Instagram needs a picture or video | Attach a file, or leave Instagram out |

And if Claude says it can't see your calendar at all, the connector is probably switched off in that chat.

::product arrowsterr | Claude can write posts about your business, and your customers may be asking it which business to choose, so it's worth knowing what it tells them.

## Ask for one draft

Connect the two, then ask for a single draft for tomorrow. Open your calendar and look for the gray card. Once you've seen it land in the right place, the rest of this page is only bigger versions of the same request, and you can take them at whatever pace feels comfortable.

## FAQ

### Do I need a paid Claude plan?
No, Claude's free plan allows one custom connector, and Capybaroar can be that one. You'll need a Capybaroar plan or the 14-day trial.

### Does this use my Capybaroar AI credits?
Writing and scheduling from Claude doesn't, because Claude does the thinking on your Claude plan. Making pictures or videos through Capybaroar does.

### How many posts can Claude create at once?
Its main tool for this takes up to 25 posts in one go, and you can ask again for more. Working a week at a time makes them easier to check.

### Can I do the same with ChatGPT?
Yes, Capybaroar connects to ChatGPT too. The steps are on our [MCP page](/mcp).
