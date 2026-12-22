---
title: How to Connect Claude to Your Social Media Calendar With MCP
desc: How to connect Claude to your social media calendar in about five minutes, with steps for personal and team plans, server addresses, safe prompts and fixes.
keyword: connect claude to social media calendar
tags: claude, mcp, content calendar
kind: guide
product: magpiereply
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"], "bg": "yolk", "take": 5}
publish: 2027-04-06T10:12:00Z
---
When you connect Claude to your social media calendar, you can ask "what's going out on Thursday?" or say "move the launch post to Friday", and Claude does it for you. The setup takes a sign-in and a short web address, and you won't need any code.

It's normal to feel a little careful about letting an AI near your posts, and that's a good instinct. So we'll set it up in a way that keeps you in charge, and begin with requests that don't change anything.

::answer
Use a calendar or scheduler that has an MCP server, which is a door that lets AI apps in. In Claude, open your connectors page, click **Add**, then **Add custom connector**, paste the server address, and sign in. Then turn the connector on in a chat and ask what's on your calendar this week.

- Many schedulers are in Claude's directory already, so you may only need to click **Connect**.
- Ask for drafts at first, so nothing goes out by accident.
::end

## MCP Server Addresses for Social Media Calendars

A social media calendar that supports MCP has its own server address, and that's what you paste into Claude. MCP (Model Context Protocol) is [an open standard](https://modelcontextprotocol.io/docs/getting-started/intro) for linking AI apps to other tools, so the steps are much the same for every calendar and mostly the address changes. Here are five official ones:

| Where your calendar lives | Address to paste | Note |
|---|---|---|
| Capybaroar | `https://app.capybaroar.com/api/mcp` | On every plan |
| Buffer | `https://mcp.buffer.com/mcp` | On every plan, Free too |
| Metricool | `https://ai.metricool.com/mcp` | On every plan, and in Claude's directory |
| Hootsuite | `https://mcp.hootsuite.com/perch` | Perch is its planning and publishing part |
| Notion | `https://mcp.notion.com/mcp` | For planning, since Notion doesn't publish posts |

You can search your own tool's help pages for "MCP" if you don't see it in the table. It's worth being choosy about addresses from forums or lists, because a connector acts on your behalf and should come from the company that makes your tool.

If your plan lives in a spreadsheet or on paper, you can still paste the week into Claude and ask for ideas. Claude won't be able to book posts from there, so you'd move to a connected calendar when you're ready.

## How to Connect Claude to Your Calendar on a Personal Plan

On a Free, Pro or Max plan, you connect a calendar from Claude's connectors page, and Free allows one custom connector. These steps follow [Claude's help page](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) at the time of writing.

1. Go to the connectors page in Claude's settings, at claude.ai/customize/connectors.
2. Look for your tool in the directory first. If it's there, press **Connect** and jump to step 6.
3. If it isn't, click **+ Add**, then **Add custom connector**.
4. Paste the address, click **Continue** and check the name. Something clear such as "Capybaroar" helps, because you'll use that name in your requests.
5. Leave the sign-in choice as Claude suggests, then click **Add**.
6. Sign in to your calendar tool when it asks, and approve the access.
   - In Capybaroar you also choose which workspace Claude may use, then press **Allow**.
7. Open a new chat, click **+**, choose **Connectors**, and switch it on.

It's easy to miss step 7. A connector can be added and still be off in the chat you're in, and then Claude will tell you it can't see any calendar.

## How to Connect Claude to a Calendar on a Team Plan

On Team and Enterprise plans, an owner adds the calendar once, and then each person signs in to it. The owner opens **Organization settings**, then **Connectors**, clicks **Add**, chooses **Custom** and then **Web**, and pastes the address. After that, each person goes to their own connectors page and clicks **Connect**.

Because everyone signs in with their own account, Claude can only do what that person is allowed to do in the calendar. In Capybaroar, for example, if an editor's posts need approval, posts they make through Claude wait for approval too.

## How to Connect Claude Code to Your Social Media Calendar

In Claude Code, the version of Claude that runs in a terminal, one line adds the calendar. Then you type `/mcp` inside Claude Code to sign in.

::code Add your calendar to Claude Code
claude mcp add --transport http capybaroar https://app.capybaroar.com/api/mcp
::end

For another tool, change the name and the address. To see what you've added, run `claude mcp list`.

## 5 Claude Prompts for Your Social Media Calendar

Good first prompts ask Claude to look at your calendar, and later ones let it change something. These five go in that order, so you can build trust as you go.

::prompt Prompt 1: List the next seven days
Use [calendar tool]. List everything planned for the next seven days: day, time, channel and the first line of each post. Don't change anything.
::end

::prompt Prompt 2: Find gaps and repeats in the calendar
Look at that same week. Are there days with nothing, or two posts about the same thing close together? Which channel looks neglected? Just tell me, and don't change anything.
::end

::prompt Prompt 3: Write drafts for the empty days
Use [calendar tool]. Write three posts to fill those gaps, about [topic]. Save them as drafts only. Then give me a list of any fact you weren't sure about.
::end

::prompt Prompt 4: Move a draft to another day
Move the draft that starts with "[first words]" to [day] at [time], [city] time. Tell me the old time and the new time when it's done.
::end

::prompt Prompt 5: Schedule one post after a check
Schedule the draft that starts with "[first words]" for [day] at [time], [city] time. Before you do it, show me the full text, the channel and the time, and wait for me to say "go".
::end

After the fifth one, open your calendar and check the post yourself. Seeing it there at the right time can help you feel comfortable with the setup.

## Is It Safe to Connect Claude to Your Calendar?

Connecting Claude to your calendar is safest when you ask for drafts, read each confirmation box and know where to disconnect it. You're giving Claude access to something public, so these habits are worth having from day one.

::checklist Safety habits for a calendar connected to Claude
- Say "as a draft" in every request until it feels boring
- Name the city when you give a time, so the time zone is never a guess
- Read any confirmation box before you approve it, especially one that deletes
- Turn the connector off in chats that have nothing to do with social
- If a link contains a private key, store it like a password and never share it in a chat
- Know where to disconnect: in Claude's connectors page, and in your calendar tool's settings
::end

A post that's already live is harder to fix than a draft, because several networks don't allow edits after publishing. So the draft stage is where a careful read helps most.

## How to Plan Weekly Social Media Posts With Claude

To plan a week with Claude, tell it what happened in your business, let it find the empty days, and ask for drafts to fill them. It's tempting to ask for a whole month at once, but a small weekly routine tends to give better posts, because you bring something real to it each time.

Say you run a small bookshop. On Monday you tell Claude three things that happened: a new arrival you loved, an author who's visiting and a question someone asked at the counter. Claude checks the calendar, sees that Wednesday and Friday are empty, and writes three drafts. You fix the names, add your photos and schedule them. On Friday you ask how last week's posts did and which one to repeat.

::capy calendar | A social media calendar Claude can use | Ask Claude to plan, move and check posts while you watch them appear. Drafts wait for you, and your results are there when you ask how it went. | /claude | See Claude with Capybaroar

Capybaroar is our own tool, so please weigh that as you read. We built the connection to cover the calendar, results, media and Inbox comments together, so one connector handles the whole routine above. You can try it in the [14-day trial](/pricing), which doesn't ask for a card.

For a closer look at the posting part, see [scheduling posts from Claude](/blog/how-to-schedule-posts-from-claude-with-the-capybaroar-mcp). If you'd like more ideas on what to ask, try [seven Claude workflows for social media](/blog/claude-for-social-media-7-workflows-with-prompts-and-examples).

## Claude Calendar Connector Problems and Fixes

If the connector doesn't work, first check that it's switched on in the chat and signed in to the right account. Here's what to try for each problem:

- **Claude says it has no access.** Check that the connector is on in this chat, then start a new one.
- **It connects, but shows the wrong brand.** You probably signed in to a different account or workspace. Disconnect it and sign in again.
- **You need to change the address.** Claude can't edit a connector, so remove it and add it again.
- **It worked last week and doesn't now.** Your sign-in may have expired, or an admin may have switched it off.
- **It can't use your picture.** File transfers don't work with custom connectors yet. Upload the picture in your calendar tool and tell Claude which draft it belongs to.

::product magpiereply | Claude can help you with comments on your posts, and if customers also write to you by chat, email or WhatsApp, those conversations need a home of their own.

## Conclusion

To connect Claude to your social media calendar, you paste the calendar's MCP address into Claude, sign in, and switch the connector on in a chat. When that's done, try typing "what's going out on Thursday?" If the answer matches your calendar, the hard part is behind you, and you can move on to drafts. Enjoy having the company.

## FAQ

### Do I need a paid Claude plan to connect a calendar?
No. Claude's Free plan allows one custom connector, which is enough for a single calendar. If you'll use it every day, a paid plan gives you more room to work.

### Can Claude publish social media posts without asking me?
It depends on what you ask and what your tool allows. If you ask for drafts, it saves drafts. If you say "post it now", some tools will publish at once, so choose those words with care.

### Can I connect more than one calendar to Claude?
Yes, on plans that allow several connectors. Say which one you mean in each request, or Claude may look in the wrong place.

### Does a connected calendar work in the Claude phone app?
Yes. Set it up in a browser first, since that's where the steps above apply. Once it's connected, you can use it in the Claude app too.

### Is MCP the same as a social media API?
They're related. An API is made for developers who write code, while MCP is a common way for AI apps to find and use tools. We compare them in [API vs MCP for social media](/blog/api-vs-mcp-for-social-media-what-is-the-difference).
