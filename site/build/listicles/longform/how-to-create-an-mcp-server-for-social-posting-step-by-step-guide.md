---
title: How to Create an MCP Server for Social Posting: Step-by-Step Guide
desc: Build a small MCP server in Python that lets Claude list your channels and save post drafts. Full code, setup for Claude, testing and safety tips included.
keyword: create an mcp server
tags: mcp, api, developers, claude
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"]}
heroAlt: Claude connected through Capybaroar to Instagram, LinkedIn and TikTok
publish: 2027-01-19T18:23:00Z
---
About 50 lines of Python are enough to let Claude look up your social channels and save a post as a draft on your calendar. You'll have the whole file in front of you in a minute, along with what each part does.

You should be comfortable opening a terminal and editing a file. You don't need to have built a server before, and this one runs on your own computer, so there's nothing to host.

::answer
To create an MCP server for social posting, install the official MCP package for Python, write one function for each action you want to allow (such as "list channels" or "save a draft"), and have each function call your scheduler's API. Then add the server to Claude with one command.

- Give it only the actions you'd be happy for an AI to use. Drafts are a safe place to begin.
- Keep your API key out of the code.
- If your scheduler already has an MCP server, connecting to that is quicker than building one.
::end

## Decide whether you need your own

MCP (Model Context Protocol) is the standard that lets AI apps use outside services. Many schedulers, including Buffer, Metricool and our own Capybaroar, already offer a server you can connect in a few minutes. If you only want to plan and schedule posts from a chat, start there.

Building your own makes sense when you want something theirs doesn't do. You may want fewer actions, so an intern's AI can save drafts and nothing else. Or you may want to join two systems, for example your product list and your post calendar.

It also helps to decide what the server will talk to. Posting straight to the networks takes patience: LinkedIn [asks you to apply for access](https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access), and TikTok [keeps direct posts private](https://developers.tiktok.com/doc/content-posting-api-get-started) until your app passes its audit. A scheduler's API already has those approvals, so we'll use one here. The examples call Capybaroar's, and you can swap in another by changing the addresses.

## What you need before you start

- Python 3.10 or newer, which is what [the official tutorial](https://modelcontextprotocol.io/docs/develop/build-server) asks for
- `uv`, a tool that sets up Python projects for you
- An API key from your scheduler
- Claude Code or Claude Desktop to try it in

In Capybaroar, an owner or admin makes the key: open **Settings**, then **API and MCP**, press **New key**, then **Make key**. It's shown once, so save it somewhere safe right away. The 14-day trial is enough to follow along.

## Step 1: Set up the project

This makes a folder called `social` and adds the MCP package to it.

::code In your terminal
uv init social
cd social
uv add "mcp[cli]"
::end

## Step 2: Write the server

Create a file named `social.py` in that folder and paste this in.

::code social.py
import json
import os
import urllib.error
import urllib.request

from mcp.server import MCPServer
from mcp.server.mcpserver.exceptions import ToolError

API = "https://app.capybaroar.com/api/v1"
KEY = os.environ["CAPYBAROAR_KEY"]

mcp = MCPServer("social")


def call(method: str, path: str, body: dict | None = None) -> dict:
    request = urllib.request.Request(
        API + path,
        method=method,
        data=json.dumps(body).encode() if body else None,
        headers={
            "Authorization": f"Bearer {KEY}",
            "Content-Type": "application/json",
        },
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        raise ToolError(f"The API said no ({error.code}): {error.read().decode()}")


@mcp.tool()
def list_channels() -> dict:
    """List the connected social channels with their ids and character limits.
    Call this first, before writing a post."""
    return call("GET", "/channels")


@mcp.tool()
def save_draft(channel_ids: list[str], text: str, publish_at: str) -> dict:
    """Save one post as a draft on the calendar. It never publishes.
    publish_at is a time with an offset, like 2027-02-01T09:00:00-05:00."""
    return call("POST", "/posts", {
        "channel_ids": channel_ids,
        "text": text,
        "publish_at": publish_at,
        "mode": "draft",
    })


if __name__ == "__main__":
    mcp.run(transport="stdio")
::end

If you've seen older tutorials, you may expect the name `FastMCP` here. The current official tutorial uses `MCPServer`.

## How the code works

**`KEY`** is read from a setting outside the file, called an environment variable. That way you can share the code or save it online without giving your key away.

**`call`** is a small helper that sends a request to the scheduler with your key attached. When the API refuses something, for example a post that's too long, it raises a `ToolError`. That passes the reason to Claude, which can then shorten the post and try again.

**`@mcp.tool()`** turns an ordinary function into an action the AI can use. The function's name, its type hints and the text in triple quotes become the description the AI reads. Write that text as if you were briefing a new colleague, because it's all the AI has to go on when it chooses.

**`mode: "draft"`** is fixed inside the code. Claude can't change it, so even a badly misread request ends up as a draft you can delete.

**`transport="stdio"`** means the server runs on your computer and talks to the app directly.

## Step 3: Connect it to Claude

For Claude Code, run this with your own key and the full path to the folder:

::code Add it to Claude Code
claude mcp add social -e CAPYBAROAR_KEY=cbr_your_key -- uv --directory /full/path/to/social run social.py
::end

Type `claude mcp list` to check that it's connected. By default the server is only there for the project folder you're in, and adding `--scope user` makes it available everywhere.

For Claude Desktop, open its settings file. On a Mac it's `~/Library/Application Support/Claude/claude_desktop_config.json`, and on Windows it's `%AppData%\Claude\claude_desktop_config.json`. Add this, save, and restart the app:

::code claude_desktop_config.json
{
  "mcpServers": {
    "social": {
      "command": "uv",
      "args": ["--directory", "/full/path/to/social", "run", "social.py"],
      "env": { "CAPYBAROAR_KEY": "cbr_your_key" }
    }
  }
}
::end

## Step 4: Try it with a draft

Begin with a request that only reads: "Which social channels can you see?" Then ask for something small.

::prompt Your first test
Use the social server. List my channels, then write a short post about [your topic] for [one channel]. Stay under its character limit. Save it as a draft for [day] at [time] in my time zone, and show me the final text.
::end

Open your calendar and look for the draft. Seeing it there for the first time is a nice moment.

::capy week | See your server's drafts on the calendar | Every draft your code saves lands on a day you can see, where you can edit it, move it or press Schedule yourself. | /api | See the Capybaroar API

## When something goes wrong

Most first tries stumble on one of these, and each has a quick fix.

| What you see | Likely reason | What to do |
|---|---|---|
| The server won't connect | The path is wrong, or `uv` isn't found | Use the full path to the folder, and the full path to `uv` if needed |
| It connects, then breaks | Something was printed with `print()` | Send messages to stderr instead, because printed text mixes with MCP's own messages |
| "The API said no (401)" | The key is missing or mistyped | Copy the key again, or make a new one |
| "The API said no (429)" | Too many requests in a minute | Wait a moment. Capybaroar allows 120 a minute for each key |

## Grow it with care

Adding an action takes a few lines. This one finds the next free slot in your posting queue. Paste it above the last two lines of the file, then restart Claude so it sees the new tool.

::code One more tool
@mcp.tool()
def next_free_slot() -> dict:
    """Get the next free time in the posting queue."""
    return call("GET", "/queue")
::end

Before you add one that publishes or deletes, think about who else will use the server. A friendly rule is to keep those two in the app, where a person presses the button.

To use the server from ChatGPT or from Claude on the web, it has to run online, because those apps connect only to remote servers. That means a different transport (Streamable HTTP), a host with a public web address, and a proper sign-in so strangers can't post as you. The [MCP documentation on sign-in](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) covers the last part, and it's the one to take slowly.

::product arrowsterr | If you're building with AI anyway, you could give your assistant better raw material too, such as the questions people already ask about your field.

## Your next small addition

Use the server for a week as it is and note each time you wish it could do one more thing. The wish you write down twice is your next tool. If you'd like to see how the ready-made version compares, the [list of Capybaroar's MCP tools](/mcp) shows what we chose to include, and [API vs MCP](/blog/api-vs-mcp-for-social-media-what-is-the-difference) explains when plain API code is the better fit. Enjoy the building.

## FAQ

### Can I build an MCP server in JavaScript instead?
Yes. There's an official TypeScript package that needs Node.js 20 or newer, and the shape is the same: one function for each tool, with a description.

### Do I have to pay to run it?
A server on your own computer costs nothing to run. You pay for the AI app and for whatever service it calls.

### Can my whole team use it?
Yes, though it's tidier to host one copy online with a proper sign-in than to pass a key around. A key acts as the person who made it, and in Capybaroar only owners and admins can make one.

### How do I stop it from working?
Remove it from Claude, or delete the API key in your scheduler. Deleting the key is the surest way, because every copy stops at once.
