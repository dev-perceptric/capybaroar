---
title: How to Schedule Posts from Claude with the Capybaroar MCP
desc: How to schedule posts from Claude with the Capybaroar MCP. Connect in about five minutes, then draft, queue and schedule from a chat, with prompts to copy.
keyword: schedule posts from claude
tags: claude, mcp, scheduling, capybaroar
kind: tutorial
product: arrowsterr
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"]}
publish: 2027-03-01T08:26:00Z
---
You can schedule posts from Claude by asking for them in a chat, once it's connected to your Capybaroar calendar. Say "save these as drafts for next week", and they turn up on the right days with the right accounts ticked.

The setup takes about five minutes. Most of this page is about what to say afterward, because a small change in your wording decides whether a post waits for you or goes out.

::answer
In Claude, add a custom connector with the address `https://app.capybaroar.com/api/mcp`, sign in to Capybaroar and press **Allow**. Then ask for posts in a new chat. Claude saves them as drafts unless you clearly ask it to schedule, queue or publish them.

- It works on every Capybaroar plan, and with Claude's free plan too.
- MCP (Model Context Protocol) is the standard that lets AI apps use other tools.
::end

## How to Connect Claude to Capybaroar

You connect the two by adding Capybaroar as a custom connector in Claude. Have your social accounts connected in Capybaroar first, since Claude can only use channels that are already there. These are the steps at the time of writing, from [Claude's help page](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp).

1. In Claude, open your settings and go to **Connectors**.
2. Click **+ Add**, then **Add custom connector**.
3. Paste `https://app.capybaroar.com/api/mcp`, click **Continue** and name it Capybaroar.
4. Leave the sign-in choice as it is and click **Add**.
5. Press **Connect** if you see it, sign in to Capybaroar, choose your workspace and press **Allow**.
6. Start a new chat, click **+**, open **Connectors** and switch Capybaroar on.

If you use Claude Code in a terminal, this one line does it, and then `/mcp` lets you sign in:

::code Command to add Capybaroar to Claude Code
claude mcp add --transport http capybaroar https://app.capybaroar.com/api/mcp
::end

On a Team or Enterprise plan, an owner adds the connector first. That setup, along with other calendars, is covered in [connecting Claude to your social media calendar](/blog/how-to-connect-claude-to-your-social-media-calendar-with-mcp).

## What to Say to Claude to Draft, Queue or Schedule Posts

Claude saves, queues, schedules or publishes a post depending on the words you use. It's good to know all four before you're in a hurry.

| If you say | What happens | Good for |
|---|---|---|
| "Save as drafts for Monday to Friday" | They sit on the calendar in gray. Nothing goes out | Almost everything, at first |
| "Add them to my queue" | Each takes your next free posting time and will go out then | Posts without a fixed date |
| "Schedule it for Tuesday at 9, Chicago time" | It's booked and will go out at that time | Launches and events |
| "Post it now" | It goes out right away, after Claude checks with you | Rarely |

The second one is easy to misread. "Queue" sounds like a waiting room, but queued posts are scheduled and will go out. If you want your usual posting times *and* a chance to read everything first, ask for "drafts at my next queue times".

It helps to mention a city whenever you give an hour. Capybaroar tells Claude which time zone your workspace uses, and that may differ from where you're sitting today.

## Example: How to Plan a Week of Posts from Claude

To plan a week of posts, give Claude your facts, your channels and the times you want, and ask for drafts. Say you run a bike repair shop with a LinkedIn Page and a Facebook Page. Spring is coming and you'd like people to book early. You might write:

::prompt Write a week of drafts for two channels
Use Capybaroar. Look at my channels and what I posted in the last 30 days.

Then write four posts for next week about booking a spring service before the rush.
Facts: a full service is $85 and takes two days. Bookings open Monday. Last April the wait was three weeks.
Post on LinkedIn and Facebook. For LinkedIn, speak to people who bike to work.
Save them as drafts at 8:30 AM Denver time, Monday to Thursday.

When you're done, show me a table with the day, channel and first line of each post.
::end

Behind the scenes, Claude works through a few of Capybaroar's tools. It uses `list_channels` to see your accounts and their limits, `list_posts` to read what you've posted, and `create_posts` to save the drafts.

The prompt includes real facts for a reason. Capybaroar tells Claude never to make up numbers, quotes or customer names, but Claude can't know that your price went up last week. The more you tell it, the less you'll have to fix.

Then you can give feedback the way you would with a colleague: "Tuesday's is too salesy, start with the three-week wait" or "swap Wednesday and Thursday". Claude can change the drafts that are already on your calendar, so there's no need to make new ones.

## How to Schedule Drafts from Claude

You can schedule the drafts yourself in Capybaroar, or ask Claude to schedule them after it reads them back to you.

**Do it yourself in Capybaroar.** Open each draft from the calendar, look at the preview, and press **Schedule**. We'd recommend this for the first few weeks, because you see the picture, the line breaks and the profile it's going to, which a chat can't show you as well.

**Let Claude do it.** Once you trust the routine, use a prompt that makes it show you everything first:

::prompt Check four drafts and schedule them
Read back the four drafts for next week in full, with the channel, day and time for each one.
Point out anything that looks wrong: a missing link, a date that doesn't match the day, or text over the limit.
Wait for me to say "go". Then schedule all four at the times they have now.
::end

::capy agent | Write posts in Claude and see them on your calendar | Claude writes and saves, and you see each post with its preview before it goes out. | /claude | See Claude and Capybaroar

## Claude Prompts for Scheduling Social Media Posts

Here are three more prompts worth saving, for empty days, long articles and failed posts.

::prompt Find empty days in the next two weeks
Use Capybaroar. List what's scheduled for the next 14 days and name the days with nothing on them. Suggest one topic for each empty day, based on my best posts from the last 90 days. Don't write anything until I've picked.
::end

::prompt Turn one article into three posts
Turn this article into a LinkedIn post, a Facebook post and a Bluesky thread of 4 parts: [paste the article]
Use a different opening for each. Save all three as drafts for [day] at [time], [city] time.
::end

::prompt Check which posts failed and why
Use Capybaroar. Did any posts fail in the last 7 days? For each one, tell me the channel, the reason in plain words, and what I need to do. Don't resend anything.
::end

If you'd like prompts for the writing itself, try our [Claude prompts for LinkedIn posts](/blog/claude-prompts-linkedin-posts).

## How to Add Pictures to Posts from Claude

To add a picture, upload it to Capybaroar or give Claude a public link, because Claude can't pass a file from your chat to a custom connector. It's still a bit clumsy, and here are both ways:

- Upload the picture to **Media** in Capybaroar, then say "attach the newest picture in my media library to Tuesday's post".
- If the picture is already online, give Claude the public link and it can add it to your library from there.

Instagram, TikTok and Pinterest always need a picture or video, so it helps to have the file ready before you ask to schedule those. YouTube isn't available to AI apps: you upload videos there yourself in Capybaroar, so a person reviews each one before it goes out.

Claude can make pictures through Capybaroar as well, using your AI credits, but only if you connect with a private MCP link. In Capybaroar, open **Settings**, then **API and MCP**, press **New key** and copy the **MCP link**. Anyone who has that link can post as you, so treat it like a password.

## What Can Claude Do in Capybaroar?

Claude can do what your own role allows, because it works as you. If you're an editor and a brand needs approval, the posts you make through Claude wait for approval, the same as in the app. If you can't open a brand, neither can Claude. It asks before it deletes anything.

Claude can't connect a new account, make a brand, or edit a post that's already live. You'd do those in the app.

If you ever want to end the connection, open **Settings**, then **API and MCP**, find Claude under **Connected apps** and remove it. It stops working right away, and your posts stay where they are.

## Common Errors When Scheduling Posts from Claude

Most errors mean something is missing, such as queue times or a picture.

| Message | What to do |
|---|---|
| Add time slots to your queue in Settings first | Your queue is empty. Add a few times in **Settings**, then **Queue** |
| Pick channels from one brand | Ask for one set of posts per brand |
| There aren't enough results yet to know the best times | Give a time yourself. Best times need 10 posts with results |
| Instagram needs a picture or video | Attach a file, or leave Instagram out |

And if Claude says it can't see your calendar at all, the connector is probably switched off in that chat.

::product arrowsterr | Claude can write posts about your business, and your customers may be asking it which business to choose, so it's worth knowing what it tells them.

## Conclusion

Scheduling posts from Claude takes one connector and a request that names the channel, day and time. To begin, try asking for a single draft for tomorrow, then look for the gray card on your calendar. Everything else on this page is a bigger version of that request, and you can take it at whatever pace feels comfortable.

## FAQ

### Do I need a paid Claude plan to schedule posts?
No, Claude's free plan allows one custom connector, and Capybaroar can be that one. You'll need a Capybaroar plan or the 14-day trial.

### Does scheduling from Claude use my Capybaroar AI credits?
Writing and scheduling from Claude doesn't, because Claude does the thinking on your Claude plan. Making pictures or videos through Capybaroar does.

### How many posts can Claude create at once?
Its main tool for this takes up to 25 posts in one go, and you can ask again for more. Working a week at a time makes them easier to check.

### Can I schedule posts from ChatGPT with Capybaroar?
Yes, Capybaroar connects to ChatGPT too. The steps are on our [MCP page](/mcp).
