---
title: How to Connect Claude to Instagram with MCP (2027)
desc: How to connect Claude to Instagram with MCP in a few minutes, so it can plan posts, save drafts and read results. With clear steps, limits and two prompts.
keyword: connect claude to instagram
tags: claude, instagram, mcp, how to
kind: tutorial
product: magpiereply
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"]}
publish: 2027-01-18T16:35:00Z
---
When you connect Claude to Instagram, you can type "plan next week's posts" and find the drafts waiting on your calendar. The setup is mostly signing in and pasting one link, so you don't need to know any code.

One part often surprises people, so it helps to know it early: the connection goes through a scheduling tool that sits between Claude and Instagram. We'll use Capybaroar for the steps, since it's ours and we know it best, and you'll find other tools that do this further down.

::answer
Connect your Instagram professional account to a scheduler that has an MCP server, then add that scheduler to Claude under **Connectors** with **Add custom connector**. After you sign in and approve it, Claude can write, schedule and review your Instagram posts from a chat.

- MCP (Model Context Protocol) is a shared standard that lets AI apps use other tools.
- You need a Business or Creator account on Instagram. Claude's free plan is enough to try it.
::end

## Can You Connect Claude to Instagram Directly?

You can't connect Claude straight to Instagram to publish ordinary posts, so you need a tool in between that's already allowed to post for you. Meta, which owns Instagram, does have MCP servers of its own. [Its list](https://developers.facebook.com/documentation/mcp) covers ads, developer tools and WhatsApp Business, and none of the three publishes ordinary Instagram posts.

A scheduler can be that tool. It has permission from Instagram to publish to your account, and its MCP server lets Claude ask it to do things. Claude never sees your Instagram password.

### What about Instagram MCP servers on GitHub?

You may come across free, unofficial Instagram servers on GitHub. They aren't from Instagram, and some work by collecting data from the site, so it's safer for your account to choose a tool that uses Instagram's official connection.

## What You Need to Connect Claude to Instagram

To connect Claude to Instagram, you need these four things:

::checklist Accounts and files to have ready
- An Instagram Business or Creator account, linked to a Facebook Page
- A Claude account, free or paid
- A scheduler with an MCP server (Capybaroar's trial lasts 14 days and doesn't ask for a card)
- Two or three photos or a video for your first posts
::end

If you still have a personal Instagram account, you can switch for free in the app. [Instagram's help page](https://help.instagram.com/502981923235522) describes it as **Settings and activity**, then **Account type and tools**, then **Switch to professional account**. A private account becomes public when you switch, so check that you're happy with that first.

## Step 1: Connect Instagram to Your Scheduler

You connect Instagram by signing in with Meta inside the scheduler. In Capybaroar it goes like this:

1. Sign in to Capybaroar and open **Channels** in the sidebar.
2. Click **Add channel**, find Instagram and press **Connect**.
3. Sign in with Meta and choose the account you want to use.
4. Look for Instagram in your list of channels. If it's there, Claude will be able to see it too.

## Step 2: Add the Scheduler to Claude as a Connector

You add the scheduler as a custom connector, using its MCP link. These steps are for Claude on the web at the time of writing, and they follow [Claude's own help page](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp). If a button has moved, look for "Connectors" in the settings.

1. Open Claude's settings and go to **Connectors**.
2. Click **+ Add**, then **Add custom connector**.
3. Paste `https://app.capybaroar.com/api/mcp` and click **Continue**.
4. Name it Capybaroar, keep the sign-in method Claude suggests, and click **Add**.
5. Sign in to Capybaroar when the window opens, pick your workspace and click **Allow**.

If your company uses Claude's Team or Enterprise plan, an owner adds the connector for everyone, and you press **Connect** next to it afterwards.

## Step 3: Check That Claude Can See Your Instagram Account

To check the connection, start a new chat, click **+**, choose **Connectors** and switch Capybaroar on. Then ask for something small, so you know it works before you hand over a bigger job.

::prompt Prompt to test Claude's Instagram connection
Use Capybaroar. List the channels you can see, and tell me which one is my Instagram account.
Then show me the last 5 posts on it. Don't create or change anything yet.
::end

Claude may ask your permission before it uses a tool. That's a good sign, because it means you get to see what it's about to do.

## Step 4: Ask Claude to Draft Instagram Posts

Ask for a few drafts first, so you can judge Claude's captions before anything is scheduled.

::prompt Prompt for three Instagram post drafts
Use Capybaroar to plan 3 Instagram posts for next week about [topic or news].
For each one, write a caption under 100 words, and tell me what photo or video would suit it. Use at most 5 hashtags.
Save them as drafts at my best times. Don't schedule anything.
::end

Instagram posts need a picture or a video, and [Claude can't send files](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) through a custom connector. So open each draft in Capybaroar, add your photo, read the caption once more and press **Schedule**. If a file already has a public web link, Claude can add it to the draft for you.

::capy week | See Claude's Instagram drafts on your calendar | Your Instagram drafts sit on the same calendar as your other channels. Add the photo, change a word, and drag a post to another day if the week looks crowded. | /instagram-post-scheduler | See Instagram scheduling

## What Can Claude Do on Instagram?

Through Capybaroar, Claude can write and schedule Instagram posts, read your results and answer comments, though it can't answer direct messages yet. Here's the full list:

| You'd like to... | Can Claude do it? |
|---|---|
| Write and schedule posts, Reels and Stories | Yes, once the photo or video is added |
| Add a first comment | Yes, on posts and Reels |
| See reach, views, likes, comments, shares and saves | Yes |
| Read and answer comments | Yes, on your 15 newest posts |
| Answer Instagram direct messages | Not yet |
| Edit a caption after it's published | No, you'd do that in the Instagram app |

If direct messages are what fill your evenings, one of our sister tools is made for them.

::product magpiereply | Comments are covered here, but when your Instagram messages pile up with the same few questions, you may want an assistant that answers those too.

## Free and Paid Tools That Connect Claude to Instagram

You can connect Claude to Instagram for free with Buffer or Metricool, because both include MCP on their free plans. All three tools below publish to Instagram and have an official MCP server, so the steps feel much the same.

| Tool | Good to know |
|---|---|
| [Buffer](https://buffer.com/mcp) | Works on every plan, and the free plan covers 3 channels |
| [Metricool](https://help.metricool.com/en/article/mcp-limits-and-plan-requirements-h72jg/) | Works on the free plan, with up to 20 scheduled posts a month. It can't read comments or messages |
| [SocialPilot](https://www.socialpilot.co/plans) | Included on all four plans, from $30 a month |

Buffer is a lovely choice if you have one or two accounts and want to pay nothing. For more names, see [social media integrations for Claude](/blog/social-media-integrations-for-claude-ai).

## Is It Safe to Connect Claude to Instagram?

When you connect through a tool that uses Instagram's official connection, Claude never sees your Instagram password. These habits help you stay in control of what gets posted:

- Ask for drafts until you trust the results. Capybaroar saves drafts by default, and Claude only schedules when you say so.
- If you use the key link from **API and MCP** in Capybaroar's settings, treat it like a password, because anyone who has it can post as you.
- To disconnect, remove the connector in Claude, or remove Claude under **Connected apps** in Capybaroar.

If several people share the account, you can turn on [post approval](/post-approval) on the Pro and Agency plans. An editor's post then waits for a yes, even when Claude wrote it.

## Conclusion

To connect Claude to Instagram, you link your professional account to a scheduler with an MCP server, then add that scheduler to Claude as a connector. For your first week, ask for three drafts and publish the one you like most. The week after, ask Claude how it did and what to try next.

Going slowly at first can feel a little cautious, and it means you'll know exactly what your new helper is good at. When you're ready to bring in your other channels, here's how to [connect Claude to your whole calendar](/blog/how-to-connect-claude-to-your-social-media-calendar-with-mcp).

## FAQ

### Can I connect Claude to a personal Instagram account?
No. Instagram only lets [Business and Creator accounts](https://developers.facebook.com/docs/instagram-platform/overview) connect to outside tools for posting. Switching is free, and you can switch back.

### Do I need a paid Claude plan to connect Instagram?
The free plan allows one custom connector, which is all you need here. You may run into its usage limits if you work in long chats every day.

### Can I connect ChatGPT to Instagram the same way?
Yes, the idea is the same. ChatGPT has its own rules about which plans can add a custom connection, so check that first. The steps are in our guide to [scheduling posts from ChatGPT](/blog/how-to-schedule-social-posts-from-chatgpt).

### Will Instagram know that Claude wrote my caption?
Instagram's label rules are about [realistic AI pictures and video](https://techcrunch.com/2026/12/02/instagram-cracks-down-on-undisclosed-realistic-ai-generated-content/), so a caption doesn't need one. If you add an AI picture that could pass for a real photo, give it a label.
