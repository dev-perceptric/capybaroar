---
title: Canva MCP: Setup, Features and Alternatives
desc: What the Canva MCP lets ChatGPT and Claude do, which actions need a paid plan, how to connect it, and how to get the finished design onto your calendar.
keyword: canva mcp
tags: mcp, canva, design
kind: guide
product: claritia
cover: {"type": "flow", "from": ["canva.com"], "to": ["instagram", "linkedin", "tiktok"]}
publish: 2027-03-20T11:07:00Z
---
The Canva MCP lets you ask an AI assistant for a design in plain words and get back a real Canva file you can still edit. If you make a lot of social graphics, it can take away the slow start, where you hunt for a template and swap out the words.

This guide covers the setup and shows which actions are free and which need a paid plan. It also covers a step that's easy to get stuck on: moving a finished design from the chat to your posting calendar.

::answer
Canva's MCP, which Canva calls its AI Connector, links your Canva account to ChatGPT, Claude, Gemini, Copilot and other assistants. It can find, create, edit and export designs from a chat. It's available on every Canva plan, though resizing, brand kits and brand templates need a paid one.

- Setup is a sign-in, with nothing to install on your computer.
- Creating designs uses your Canva AI allowance.
::end

## What Is the Canva MCP Server?

The Canva MCP server is Canva's official way to connect an AI assistant to your Canva account, so the assistant can press Canva's buttons for you. MCP is short for Model Context Protocol, [an open standard](https://modelcontextprotocol.io/docs/getting-started/intro) that lets AI apps use other tools.

You may see two names. Developers say "Canva MCP", and Canva's help pages say "AI Connector". For everyday use they're the same thing. Canva also has a separate server for people who build apps on Canva, and you can ignore that one. [Canva's help page](https://canva.com/help/mcp-agent-setup) says the connector is open to every account, Canva Free included.

## Canva MCP Features on Free and Paid Plans

The Canva MCP can find, create, edit and export designs on every Canva plan, while resizing, brand kits and brand templates need a paid one. Canva's [list of tools](https://www.canva.dev/docs/mcp/tools/) had 46 entries when we read it in December 2026. Here are the ones that matter for social posts:

| What you can ask for | Free | Pro and above |
|---|---|---|
| Find one of your designs or folders | Yes | Yes |
| Create a design from a description | Yes | Yes |
| Edit the text or pictures in a design | Yes | Yes |
| Export as PNG, JPG, PDF or MP4 | Yes | Yes |
| Read and add comments | Yes | Yes |
| Resize a design for another network | No | Yes |
| See your brand kits | No | Yes |
| Use and fill in brand templates | No | Yes |

Two small notes on the table. If a free account uses a premium photo or element, the export can fail until you replace it. And brand templates only show up if someone has shared them with you, so ask your designer if the list looks empty.

There are speed limits too, such as 20 new designs a minute. You're very unlikely to notice them.

## How to Connect Canva to ChatGPT

You can connect Canva to ChatGPT from the **Plugins** page in ChatGPT's settings. Before you begin, check which Canva account you're signed in to, because if you have a personal one and a work one, it's easy to connect the wrong one.

1. In ChatGPT, open **Settings** and select **Plugins**.
2. Find Canva, select it and follow the prompts.
3. Sign in to Canva and allow the access.
4. In a new chat, describe the design and say you want it made in Canva.

On a ChatGPT Business or Enterprise account, your admin may need to allow it before you see it.

## How to Connect the Canva MCP to Claude

You can connect the Canva MCP to Claude from the connectors page in Claude's settings, by signing in to Canva.

1. In Claude, open the connectors page in your settings.
2. Look for Canva in the directory and choose to connect it.
3. Sign in to Canva and approve the access.
4. In a chat, press **+**, open **Connectors** and check that Canva is on.

Canva's developer pages have said that this needs a paid Claude plan, though those pages may be out of date. If Canva doesn't show up for you, that's the first thing to check. The same Canva help page links to a guide for each assistant it supports, Gemini and Copilot included.

::note Canva AI Connector settings for teams
Your admin decides whether assistants can connect. The switch is in Canva's **Controls and Permissions**, under third-party integrations. When it's off, nobody on the team can connect, and connections that worked before will stop.
::end

## Canva AI Prompts for Social Media Posts

A good Canva prompt says what the picture is for, gives the exact words you want on it and names the shape. Here are four you can copy into ChatGPT or Claude once Canva is connected.

::prompt Canva prompt for an announcement post
In Canva, make a square Instagram post for [business]. The exact words are: "[headline]" and, smaller, "[date and place]". Style: [calm / bold / playful], with lots of empty space. Give me a few options and don't add any other text.
::end

::prompt Canva prompt to turn an article into a carousel
In Canva, turn the text below into a carousel of [number] slides for LinkedIn. One idea per slide, under 20 words each. The first slide asks the question the article answers. The last slide says: "[what to do next]". Text: [paste]
::end

::prompt Canva prompt to update an old design
Find my Canva design called "[name]" and make a copy. In the copy, change the date to [date] and the price to [price]. Leave everything else as it is, and show me the copy before you export it.
::end

::prompt Canva prompt to resize one design for three networks
Take my Canva design "[name]" and make versions for an Instagram Story, a LinkedIn post and a Pinterest Pin. Keep the headline easy to read on a phone. Tell me if any text had to move or shrink.
::end

The last one resizes a design, so it needs a paid Canva plan. If you're not sure about the shapes, our free [Instagram post size guide](/tools/instagram-post-size) has the numbers.

It helps to open the design in Canva before you use it. Small things, such as a word touching the edge, are quicker to fix by hand than to describe.

## How to Schedule a Canva Design to Social Media

You can schedule a finished design inside Canva, upload it to a social media scheduler, or connect both tools to one chat. Here's when each way fits.

**Schedule inside Canva.** Canva has its own Content Planner, and [its help page](https://www.canva.com/help/content-planner/) says scheduling is available on Pro, Business and some education and nonprofit plans. If you only post designs you made in Canva, that may be all you need.

**Bring it to your scheduler.** Export the design, save the file and upload it to your scheduler's media library. It's one extra step, and it's the reliable one, since file handling between AI apps is still a bit patchy. Claude, for example, [can't transfer files through custom connectors](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp) yet.

**Use both in one chat.** With Canva and Capybaroar connected to the same assistant, you can make the design, then ask for a caption for each network and save it all as drafts. Capybaroar can take a picture from a public link, and if you don't have one, upload the file under [Media](/media-library) and add it to the draft there. We go through the options in [connecting Canva to your social calendar](/blog/connect-canva-to-social-media-calendar).

::capy composer | Add a caption and schedule your Canva design | Add your Canva export to a post, write a version for each network, and see how it will look on a phone before you book it. | /media-library | See the media library

## Canva MCP Alternatives

Four alternatives to the Canva MCP are Capybaroar, PostNitro, Predis.ai and Figma. They're worth a look if Canva isn't your tool, or if you want something narrower.

| Tool | Best for | Price to start |
|---|---|---|
| Capybaroar | Pictures and branded graphics made in the same place you schedule | $29 a month, with AI pictures as pay as you go |
| PostNitro | Carousels, with an MCP server and Claude and ChatGPT connectors | Free plan |
| Predis.ai | Ads and posts from a product link | $32 a month |
| Figma | Teams who already design in Figma | Free Starter plan, with MCP features listed on Professional |

Capybaroar is our own tool, so weigh that as you read. Canva has far more templates and a full editor you can spend an hour in, and it's the better pick when design is the main job. Our [AI Studio](/ai-studio) suits you if you need a decent picture for Thursday's post and would like it to land in the post by itself. It makes pictures, short videos and branded graphics where the words are drawn as real text, so they come out spelled right.

::product claritia | A design that works on Instagram can also head up a newsletter, so it's handy to have email and social campaigns side by side.

## Conclusion

The Canva MCP gives ChatGPT, Claude and other assistants a way to make real Canva designs, and most of the everyday actions work on a free account. To try it, think of a picture you have to make this week and ask for that one. A real task shows you where the assistant helps and where you'd still open the editor yourself. Once you've got it, save the prompt, because next month's version will take you a minute. Have fun making things.

## FAQ

### Is the Canva MCP free?
Yes, Canva says its AI Connector is available on all plans, Free included. Creating designs and images uses your Canva AI allowance, and some actions need a paid plan.

### Can the Canva MCP make videos?
On paid Canva plans, yes, through ChatGPT and Claude only. Canva tells you whether your allowance covers the video before it's made.

### Why can't I find the Canva design ChatGPT made?
Only the option you choose gets saved. Pick one in the chat and open it in Canva, and it'll appear in your projects.

### Can the Canva MCP post to Instagram?
Canva describes the connector as a way to find, make, edit and export designs. For the posting part, use Canva's Content Planner or a scheduler.
