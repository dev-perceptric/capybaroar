---
title: What Is an MCP Client? Claude, ChatGPT and Cursor Explained
desc: An MCP client is the part of an AI app that connects to one outside service. See how it works in Claude, ChatGPT and Cursor, and which one to start with.
keyword: mcp client
tags: mcp, claude, chatgpt, definition
kind: definition
product: arrowsterr
cover: {"type": "flow", "from": ["claude", "chatgpt"], "to": ["instagram", "linkedin", "tiktok"], "bg": "yolk", "take": 5}
publish: 2027-01-06T21:08:00Z
---
Once you know what an MCP client is, the setup page of almost any AI tool gets easier to read. You'll see which part of Claude, ChatGPT or Cursor does this job, what happens when you ask it for something, and which app makes sense for social media work.

MCP is short for Model Context Protocol. It's an open standard that lets AI apps use other software, and [the official docs compare it to a USB-C port](https://modelcontextprotocol.io/docs/getting-started/intro): one shape of plug that fits many devices.

::answer
An MCP client is the part of an AI app that keeps a connection to one outside service, such as your calendar or your scheduler, and carries requests back and forth. The app around it, for example Claude, is called the host. The service at the other end is the MCP server.

- Many people call the whole app the client, so "Claude is an MCP client" is a normal thing to hear.
- You don't install a client separately, because it comes inside the AI app.
::end

## MCP Client vs Server vs Host

The host is the AI app you type in, the MCP client is the connection inside it, and the server is the service at the other end. Say you use Claude, and you've connected it to your post scheduler and to Notion.

| Part | What it is | In this example |
|---|---|---|
| Host | The AI app you open and type in | Claude |
| Client | The connection inside the app, one for each server | Two: one for the scheduler, one for Notion |
| Server | The program that offers actions and information | The scheduler's server and Notion's server |

A host [creates one client for each server it connects to](https://modelcontextprotocol.io/docs/learn/architecture). That's why you can switch Notion off for a chat and the scheduler carries on as before.

## How Does an MCP Client Work?

An MCP client asks a server what it can do, passes your requests along and brings the answers back. Imagine you type: "Save a post for Friday at 9 about our new opening hours."

1. When the connection starts, the client asks the server what it can do. This request is called `tools/list`, and a tool is one action, such as "save a draft".
2. The server sends back its tools, each with a name, a description and the details it needs.
3. The AI reads your sentence and picks the tool that fits.
4. The client sends the request, called `tools/call`, with your text and time filled in.
5. The server does the work and reports back, and the AI tells you how it went.

The AI chooses from the names and descriptions in step 2. So when several services are connected, it helps to say which one you mean: "Use Capybaroar to save a post for Friday."

## MCP Client Examples and How to Add a Server

Examples of MCP clients are Claude, ChatGPT, Claude Code, Cursor and n8n. You may already have one of them, and each has its own way of adding a server.

| App | Good for | How you add a server |
|---|---|---|
| Claude | Planning and writing in a chat | Pick one from the directory, or use **Add custom connector** |
| ChatGPT | The same, if your team works there | Install a plugin from its directory |
| Claude Code | People who like a terminal | One command: `claude mcp add` |
| Cursor | People who write code | A few lines in its settings |
| n8n | Jobs that run on a schedule | An MCP Client Tool node in your workflow |

Two details are useful to know before you choose. [Claude allows custom connectors on every plan](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp), and free users can add one. ChatGPT has a plugin directory across its plans, but [its help page lists custom MCP servers for Business, Enterprise and Edu](https://help.openai.com/en/articles/12584461), on the web.

## How to Connect an MCP Server in Cursor and Claude

To connect an MCP server, you give your AI app the server's web address, then sign in or use a private key. Here's Cursor connected to Capybaroar, our own scheduler. In Cursor you open **Cursor Settings**, then **MCP**, choose **Add new MCP server** and paste this:

::code Cursor settings for one MCP server
{
  "mcpServers": {
    "capybaroar": {
      "url": "https://app.capybaroar.com/api/mcp/cbr_your_key"
    }
  }
}
::end

The name on the third line is a label you choose. The `url` is where the server lives. This one has a private key inside it, so please treat it like a password, because anyone who has it can post as you.

Claude is easier to set up. You paste `https://app.capybaroar.com/api/mcp`, sign in, choose your workspace and press **Allow**, so there's no key to look after. The [MCP page](/mcp) has the steps for each app.

::capy calendar | Connect Claude or Cursor to your social media calendar | Ask for a week of posts and find them on your Capybaroar calendar as drafts, ready for you to read. | /mcp | See the MCP setup

## Local vs Remote MCP Servers

Local MCP servers run on your own computer, and remote ones run on the internet. You can usually tell from what the setup page gives you: a web address means it's remote, and a command to run means it's local.

This matters when you pick a client. ChatGPT connects only to remote servers, and so does Claude on the web. Claude Desktop and Claude Code can use local ones too. If a server you like comes with a command, plan to use one of those two.

## Best MCP Client for Social Media

The best MCP client for social media is usually the AI app you already open every day, because you've learned how it answers and your habits are there. If you haven't settled on one, Claude is an easy place to try a connection, since its free plan includes one custom connector.

Teams that want the same job done every Monday may prefer n8n, which runs on a schedule without anyone typing. Our guide to [n8n workflows for social media](/blog/n8n-social-media-automation-best-workflows-to-build) has ideas for that.

::product arrowsterr | People now ask these same AI apps which brands to buy from, so it's useful to know whether yours comes up in the answers.

## How to Test Your First MCP Connection

An MCP client links your AI app to one outside service, and you can test that link safely with a question. Add one service and ask it something that only reads, for example "Which channels are connected?" or "What's planned for next week?" Nothing changes, and you'll see the whole chain working. After that, asking it to save a draft feels like a small step. When you're curious about the other end of the line, [what MCP is](/blog/what-is-mcp-a-guide-for-social-media-teams) covers the bigger picture for social teams.

## FAQ

### Is ChatGPT an MCP client?
Yes, in the everyday sense. ChatGPT is the host, and it opens a client for each MCP server you connect. OpenAI calls these connections plugins in the app.

### Do I pay extra for an MCP client?
The standard itself is free and open. You pay for the AI app and for the service you connect, on whatever plan each one asks for.

### Can one AI app connect to several MCP servers at once?
Yes. Each server gets its own client inside the app. It helps to switch on only the ones you need for a chat, so the AI has fewer tools to choose between.

### Can an MCP client post without asking me?
That depends on the app and the server. ChatGPT asks you to confirm actions that change something by default, and Capybaroar saves drafts unless you ask it to schedule.
