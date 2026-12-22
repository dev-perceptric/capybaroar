---
title: How to Schedule Social Posts From ChatGPT (2027)
desc: ChatGPT can't post by itself, but you can schedule from it in three ways. Steps for plugins, custom connections and a simple CSV file that works on any plan.
keyword: schedule social posts from chatgpt
tags: chatgpt, scheduling, mcp
kind: guide
product: arrowsterr
cover: {"type": "agent", "ai": "chatgpt", "networks": ["x", "linkedin", "facebook"], "mix": true, "bg": "yolk"}
heroAlt: A chat with ChatGPT filling a calendar with posts
publish: 2027-01-24T12:46:00Z
---
You've got ChatGPT writing decent posts, and now you're copying them into other apps one at a time. There are three ways to skip that part, and one of them works even on the free plan with nothing to connect.

Which one suits you depends mostly on your ChatGPT plan and which scheduler you use. We'll start with the easiest and give you the exact steps for each.

::answer
ChatGPT can't publish to your social accounts by itself, so you pair it with a scheduler. Install your scheduler's plugin from the ChatGPT directory, or add the scheduler as a custom MCP server if your plan allows it, or ask ChatGPT for a CSV file and upload that to your scheduler.

- **Plugin:** the quickest, if your scheduler has one.
- **Custom connection:** for schedulers outside the directory, on supported workspaces.
- **CSV file:** works on any plan, and it's great for a whole month at once.
::end

## Which way is right for you?

| | Plugin | Custom MCP server | CSV file |
|---|---|---|---|
| Works on | Depends on the plugin, your plan and region | Business and Enterprise or Edu, per OpenAI's help page | Any plan |
| Setup | A few clicks and a sign-in | A few more steps, and often an admin | None |
| ChatGPT sees your calendar | Yes | Yes | No |
| Works on your phone | Depends on the plugin | No, web only | Yes, if you can save the file |
| Best for | Everyday planning | Teams with their own tools | Big batches |

## Way 1: Install your scheduler's plugin

ChatGPT used to call these apps, and connectors before that. The current name is plugins. Buffer, Metricool and Hootsuite are among the schedulers with an official one.

These are [OpenAI's steps](https://help.openai.com/en/articles/20001256-plugins-in-chatgpt-and-codex) at the time of writing:

1. Open **Plugins** in the ChatGPT sidebar.
2. Search for your scheduler, open it and read what it's allowed to do.
3. Select **Install plugin** if you see it.
4. Select **Connect**, sign in to your scheduler and approve the access.
5. In a new chat, type **@** and the scheduler's name, or press **+** and pick it.

If your scheduler isn't in the list, it may not have a plugin yet, or your workspace admin may have limited which ones you can add. Both are common, and the next two ways cover them.

## Way 2: Add your scheduler as a custom connection

Some schedulers give you a server address instead. It uses MCP, a shared standard that lets AI apps use other tools. [OpenAI's help page](https://help.openai.com/en/articles/12584461) describes custom servers for Business and Enterprise or Edu workspaces, on the web version. On Business, an admin or owner has to add it.

Here's how it goes, with Capybaroar as the example since that's the one we make:

1. In Capybaroar, open **Settings**, then **API and MCP**. Press **New key**, then **Make key**, and copy the **MCP link**.
   - Only owners and admins of the workspace can make a key.
   - You'll see the link once. Anyone who has it can post as you, so treat it like a password.
2. In ChatGPT on the web, go to **Plugins**, select the plus button, then **Add custom MCP server**.
3. Give it a name and paste the link.
4. Set up the sign-in if it asks, and read the warning about custom servers before you accept it.
5. Select **Create as a plugin**, install it, then start a new chat and mention it with **@**.

::note If your screen says something else
Older guides, and our own setup page, describe a switch called **Developer mode** in ChatGPT's settings. OpenAI has moved these menus more than once. If you can't find either version, your plan may not include custom connections, and the CSV way below will still get the job done.
::end

Our [ChatGPT page](/chatgpt) shows the Capybaroar side of the setup, along with a few things to ask for first.

## Way 3: Ask ChatGPT for a CSV file

A CSV is a plain spreadsheet file, and many schedulers can read one. ChatGPT writes the posts into the right columns, you save the file and upload it. It's a bit old-fashioned and it works wonderfully well for a full month.

This prompt uses Capybaroar's columns. For another tool, download its template first and paste the column names in.

::prompt Write my month as a CSV
Write [number] social posts for [business] for [month]. Our audience is [audience]. This month we want to talk about: [three or four topics].

Give me a CSV file with exactly these columns:
date,time,channels,text,media url,first comment,title,campaign

Rules:
- date looks like 2027-02-03 and time looks like 09:30.
- channels are network names. Put a | between them if a post goes to several.
- Put each text in double quotes, because it may contain commas.
- Keep X posts under 280 characters and Threads posts under 500.
- Leave media url, first comment and title empty.
- campaign is "[campaign name]" on every row.
- Use only these facts: [facts]. Put [CHECK] where you need a detail from me.
::end

If ChatGPT answers with plain text and no file, paste it into a text editor and save it with a name that ends in .csv. Then, in Capybaroar:

1. Open the calendar and press **Bulk**, then choose **CSV file**.
2. Press **Choose file** and pick what ChatGPT made.
3. Read the rows. Each one says **Ready**, **Draft only** or what needs fixing.
4. Save them as drafts first. You can add pictures and press **Schedule** once you've read them.

You can upload up to 500 rows at once, and times follow your workspace's time zone. Posts for Instagram, TikTok, YouTube and Pinterest need a picture or a video, so expect to finish those by hand. More on the file is in [bulk scheduling](/bulk-scheduling).

::capy calendar | Everything ChatGPT wrote, on one calendar | See the whole month before anything goes out. Drag a post to a better day, fix a line, or leave it as a draft until you're happy. | /social-media-calendar | See the calendar

## What to say once you're connected

Clear requests matter more here than in normal chat, because the words turn into real posts. A good rule is to name the channel, the day and the word "draft" every time.

::prompt Plan a week as drafts
Use [scheduler]. Look at my channels and what I posted in the last 30 days. Write five posts for next week about [topic], one a day, each for the channel it suits best. Save them as drafts at my next free times. Show me the list with days and times when you're done.
::end

::prompt Schedule one post
Use [scheduler]. Schedule this on LinkedIn for Tuesday [date] at 9:10 in the [city] time zone, exactly as written: [post]. Repeat the date, time and channel back to me before you do it.
::end

::prompt Tidy up next week
Use [scheduler]. Show me next week's posts by day. Tell me where two similar posts sit next to each other, and suggest a new day for one of them. Wait for my yes before you move anything.
::end

ChatGPT asks for a confirmation before actions that change something, by default. It can feel like a speed bump, but it's worth reading each one. That's your chance to spot a wrong date.

## If something goes wrong

- **ChatGPT writes the post but nothing appears in the calendar.** The plugin probably wasn't switched on in that chat. Start a new one and mention it with **@**.
- **The time is off by a few hours.** It guessed your time zone. Name your city in the request, then check the first post in the calendar.
- **It says a post was scheduled and you can't find it.** Ask it to list your posts for that day. If the list is empty, it didn't happen.
- **A post failed.** The usual causes are a missing picture, text over the limit or an account that needs signing in again. Your scheduler will show which.

::product arrowsterr | While ChatGPT is helping with your posts, you may also wonder what it says about your business when a stranger asks, and that's something you can check.

## Send one post through it first

Choose a post that isn't urgent, save it as a draft from ChatGPT, and look at it in your calendar. When you've seen that work, a full week will feel easy. Prefer Claude? The same idea works there, and we wrote [a guide for that too](/blog/how-to-connect-claude-to-your-social-media-calendar-with-mcp). Enjoy the extra half hour.

## FAQ

### Can ChatGPT post to Instagram directly?
No, it needs a scheduler or another connected tool to do that. Instagram also needs a business or creator account before most tools can publish to it, and every post needs a picture or a video.

### Can I schedule posts from ChatGPT for free?
Yes, with some limits. Buffer and Metricool both have a free plan that includes their AI connection, and the CSV way works with a free ChatGPT account and any scheduler that reads files.

### Can ChatGPT's own scheduled tasks publish my posts?
A scheduled task runs a prompt at a set time, so it can remind you or write a draft. Publishing still needs a connected tool, and for posts it's safer to let the scheduler handle the timing.

### Is it safe to give ChatGPT access to my social accounts?
You're giving it access to your scheduler, and the scheduler holds the connection to your accounts. You can remove the plugin at any time, and saving as drafts keeps the last word with you.
