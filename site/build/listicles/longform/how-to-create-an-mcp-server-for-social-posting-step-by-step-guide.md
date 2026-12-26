---
title: How to Create an MCP Server for Social Posting (Step by Step)
desc: How to create an MCP server in Python that lets Claude list your social channels and save post drafts. Full code, setup for Claude, testing and safety tips.
keyword: how to create an mcp server
tags: mcp, api, developers, claude
kind: guide
product: arrowsterr
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"]}
publish: 2027-01-19T18:23:00Z
---
Here's how to create an MCP server that lets Claude look up your social channels and save a post as a draft on your calendar. It takes about 50 lines of Python, and you'll get the whole file with each part explained.

It helps to be comfortable opening a terminal and editing a file. You don't need to have built a server before, and there's nothing to host, because this one runs on your own computer.

::answer
To create an MCP server for social posting, install the official MCP package for Python, write one function for each action you want to allow (such as "list channels" or "save a draft"), and have each function call your scheduler's API. Then add the server to Claude with one command.

- Give it only the actions you'd be happy for an AI to use. Drafts are a safe place to begin.
- Keep your API key out of the code.
- If your scheduler already has an MCP server, connecting to that is quicker than building one.
::end

## What Is an MCP Server and Do You Need Your Own?

An MCP server is a program that gives an AI app a set of actions it can use, such as listing your channels or saving a draft. MCP (Model Context Protocol) is the shared standard behind it. Many schedulers, including Buffer, Metricool and our own Capybaroar, already offer a server you can connect in a few minutes. If you only want to plan and schedule posts from a chat, it's easiest to start there.

Building your own makes sense when you want something theirs doesn't do. You may want fewer actions, so an intern's AI can save drafts and nothing else. Or you may want to join two systems, for example your product list and your post calendar.

You'll also need to choose the API your server calls, which is the way one program talks to another. Posting straight to the networks takes patience: LinkedIn [asks you to apply for access](https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access), and TikTok [keeps direct posts private](https://developers.tiktok.com/doc/content-posting-api-get-started) until your app passes its audit. A scheduler's API already has those approvals, so we'll use one here. The examples call Capybaroar's, and you can swap in another by changing the addresses.

## What You Need to Create an MCP Server in Python

You need these four things to create this MCP server:

- Python 3.10 or newer, which is what [the official tutorial](https://modelcontextprotocol.io/docs/develop/build-server) asks for
- `uv`, a tool that sets up Python projects for you
- An API key from your scheduler
- Claude Code or Claude Desktop to test it in

In Capybaroar, an owner or admin makes the key: open **Settings**, then **API and MCP**, press **New key**, then **Create key**. It's shown once, so save it somewhere safe right away. The 14-day trial is enough to follow along.

## Step 1: Set Up the Python Project for Your MCP Server

These commands make a folder called `social` and add the MCP package to it.

::code Terminal commands to set up the project
uv init social
cd social
uv add "mcp[cli]"
::end

## Step 2: Write the MCP Server Code

The whole MCP server fits in one file. Create a file named `social.py` in the `social` folder and paste this in.

::code Full MCP server code for social.py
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

## How the MCP Server Code Works

The code has one helper that calls the scheduler's API and two tools that Claude can use.

**`KEY`** is read from a setting outside the file, called an environment variable. That way you can share the code or save it online without giving your key away.

**`call`** is a small helper that sends a request to the scheduler with your key attached. When the API refuses something, for example a post that's too long, it raises a `ToolError`. That passes the reason to Claude, so it can shorten the post and try again.

**`@mcp.tool()`** turns an ordinary function into an action the AI can use. The function's name, its type hints and the text in triple quotes become the description the AI reads. It helps to write that text as if you were briefing a new colleague, because it's all the AI has to go on when it chooses a tool.

**`mode: "draft"`** is fixed inside the code. Claude can't change it, so even a badly misread request ends up as a draft you can delete.

**`transport="stdio"`** means the server runs on your computer and talks to the AI app directly.

## Step 3: Connect the MCP Server to Claude

You connect the server to Claude Code with one command, using your own key and the full path to the folder:

::code Command to add the MCP server to Claude Code
claude mcp add social -e CAPYBAROAR_KEY=cbr_your_key -- uv --directory /full/path/to/social run social.py
::end

Type `claude mcp list` to check that it's connected. By default the server is only there for the project folder you're in, and adding `--scope user` makes it available everywhere.

For Claude Desktop, open its settings file. On a Mac it's `~/Library/Application Support/Claude/claude_desktop_config.json`, and on Windows it's `%AppData%\Claude\claude_desktop_config.json`. Add this, save, and restart the app:

::code Claude Desktop settings (claude_desktop_config.json)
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

## Step 4: Test Your MCP Server with a Draft Post

To test the server, begin with a request that only reads: "Which social channels can you see?" If that works, ask for one draft.

::prompt Test the MCP server with one draft
Use the social server. List my channels, then write a short post about [your topic] for [one channel]. Stay under its character limit. Save it as a draft for [day] at [time] in my time zone, and show me the final text.
::end

Open your calendar and look for the draft. Seeing it there for the first time is a nice moment.

::capy week | See your server's drafts on the calendar | Every draft your code saves lands on a day you can see, where you can edit it, move it or press Schedule yourself. | /api | See the Capybaroar API

## Common MCP Server Errors and How to Fix Them

Most first tries stumble on a wrong path, a stray `print()` or an API key problem, and each has a quick fix.

| What you see | Likely reason | What to do |
|---|---|---|
| The server won't connect | The path is wrong, or `uv` isn't found | Use the full path to the folder, and the full path to `uv` if needed |
| It connects, then breaks | Something was printed with `print()` | Send messages to stderr instead, because printed text mixes with MCP's own messages |
| "The API said no (401)" | The key is missing or mistyped | Copy the key again, or make a new one |
| "The API said no (429)" | Too many requests in a minute | Wait a moment. Capybaroar allows 120 a minute for each key |

## How to Add More Tools to Your MCP Server

To add a tool, write one more function with `@mcp.tool()` above it. This one finds the next free slot in your posting queue. Paste it above the last two lines of the file, then restart Claude so it sees the new tool.

::code A tool that finds the next free queue slot
@mcp.tool()
def next_free_slot() -> dict:
    """Get the next free time in the posting queue."""
    return call("GET", "/queue")
::end

Before you add a tool that publishes or deletes, think about who else will use the server. A good rule is to keep those two actions in the scheduler's app, where a person presses the button.

## How to Use Your MCP Server with ChatGPT

To use your MCP server with ChatGPT or with Claude on the web, it has to run online, because those apps connect only to remote servers. That means a different transport (Streamable HTTP), a host with a public web address, and a proper sign-in so strangers can't post as you. The [MCP documentation on sign-in](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) covers the last part, and it's the one to take slowly.

::product arrowsterr | If you're building with AI anyway, you could give your assistant better raw material too, such as the questions people already ask about your field.

## Conclusion

To create an MCP server for social posting, you write one Python function for each action, connect the file to Claude and test it with a draft. Try using it for a week as it is, and note each time you wish it could do one more thing. The wish you write down twice is a good choice for your next tool.

If you'd like to see how the ready-made version compares, the [list of Capybaroar's MCP tools](/mcp) shows what we chose to include, and [API vs MCP](/blog/api-vs-mcp-for-social-media-what-is-the-difference) explains when plain API code is the better fit. Enjoy building it.

## FAQ

### Can I build an MCP server in JavaScript instead?
Yes. There's an official TypeScript package that needs Node.js 20 or newer, and the shape is the same: one function for each tool, with a description.

### How much does it cost to run an MCP server?
A server on your own computer costs nothing to run. You pay for the AI app and for whatever service it calls.

### Can my whole team use one MCP server?
Yes, though it's tidier to host one copy online with a proper sign-in than to pass a key around. A key acts as the person who made it, and in Capybaroar only owners and admins can make one.

### How do I remove an MCP server from Claude?
Remove it in Claude, or delete the API key in your scheduler. Deleting the key is the surest way to stop it, because every copy stops at once.
