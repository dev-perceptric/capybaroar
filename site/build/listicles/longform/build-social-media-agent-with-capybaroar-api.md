---
title: How to Build a Social Media Agent with the Capybaroar API
desc: Build a small social media agent in Python with the Capybaroar API and Claude. It reads your results, writes posts and saves them as drafts to approve.
keyword: build social media agent
tags: api, ai agent, python, capybaroar
kind: tutorial
product: arrowsterr
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"], "bg": "yolk"}
publish: 2027-01-14T13:26:00Z
---
With about 80 lines of Python, you can build a social media agent that looks at what worked on your channels, writes the next few posts and leaves them on your calendar as drafts. You stay in charge, because nothing goes out until you've read it.

This tutorial is for someone who has run a Python script before, even if it was a while ago. If you'd like the result without code, the first section shows a shorter route, and it may be all you need.

::answer
To build a social media agent with the Capybaroar API, make an API key, read your channels and past results, send them to an AI model with your topic and facts, and save its answer with `POST /posts` in draft mode. The script below does this with Python and Claude.

- Every Capybaroar plan includes the API, from $15 a month.
- You'll also need an Anthropic API key for Claude, which is billed separately.
- Begin with drafts only, and add scheduling once you trust the results.
::end

## Do You Need Code to Build a Social Media AI Agent?

You can build a social media agent without code by connecting an app such as Claude to your scheduler and asking for drafts in a chat. Code helps when you want the same job to run every week by itself.

It helps to know that the word "agent" covers two different things. Anthropic describes [workflows as steps that your code sets in advance, and agents as models that choose their own steps](https://www.anthropic.com/engineering/building-effective-agents). It suggests starting with the simplest version that does the job.

| | Connect Claude with MCP | Write a script with the API |
|---|---|---|
| Who picks the steps | Claude, as you chat | You, in the code |
| Good for | Planning together, one-off jobs | The same job every week |
| Setup | A few minutes, no code | An hour or so |
| Runs by itself | Usually with you there | Yes, on a timer |

MCP is a standard that lets AI apps use other tools, and Capybaroar has a server for it. If you use Claude Code, one line connects it:

::code Connect Claude Code to Capybaroar
claude mcp add --transport http capybaroar https://app.capybaroar.com/api/mcp
::end

Then you can ask for a week of drafts in plain words. Our [MCP page](/mcp) covers the other apps. If you want something that runs every Friday without you, keep reading. By Anthropic's definition our script is closer to a workflow, and that's a good thing here, because you always know what it will do. If you're curious about the other kind, we explain [how the agent loop works](/blog/how-do-ai-agents-work-the-agent-loop-explained-for-marketers).

## Step 1: Get Your API Keys and Install the Python Packages

The script needs two API keys, one from Capybaroar and one from Anthropic, plus two Python packages.

1. In Capybaroar, open **Settings**, then **API and MCP**. Press **New key**, name it something like "Friday drafts", and press **Create key**.
   - Copy it right away, since it's shown only once. Owners and admins can make keys.
2. Make an Anthropic API key in the Claude Console.
3. Install what the script needs, and save both keys in your terminal session:

::code Install the packages and save your API keys
pip install anthropic requests
export CAPYBAROAR_KEY="cbr_your_key"
export ANTHROPIC_API_KEY="your_anthropic_key"
export CLAUDE_MODEL="model_id_from_the_list"
::end

For the last line, pick a model from [Anthropic's model list](https://platform.claude.com/docs/en/models/overview) and paste its ID. Keeping it here means you can switch to a newer model later without touching the script.

A key can post as you, so keep it out of the script itself and out of any code you share.

## Step 2: Connect Your Script to the Capybaroar API

One small function called `call` connects your script to the Capybaroar API. It adds your key to each request and stops with a readable message if something's wrong. Make a file called `agent.py` and paste this in:

::code agent.py, part 1: connect to the API
import os
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

import anthropic
import requests
from pydantic import BaseModel

API = "https://app.capybaroar.com/api/v1"
ZONE = ZoneInfo("America/New_York")


def call(method, path, **kwargs):
    headers = {"Authorization": f"Bearer {os.environ['CAPYBAROAR_KEY']}"}
    res = requests.request(method, API + path, headers=headers, timeout=30, **kwargs)
    if not res.ok:
        raise SystemExit(f"{res.status_code}: {res.text}")
    return res.json()
::end

Change `ZONE` to your own time zone, so 9 a.m. means your 9 a.m.

## Step 3: Read Your Channels and Best Social Media Posts

The agent writes closer to your style when it knows your channels and your best posts, so this part collects both. It skips channels that need a picture or a required setting, because our first version writes text only.

::code agent.py, part 2: read channels and top posts
def look(brand_id):
    channels = call("GET", "/channels", params={"brand_id": brand_id})["channels"]
    ready = {
        c["id"]: {"network": c["network_name"], "limit": c["character_limit"]}
        for c in channels
        if c["status"] == "active"
        and not c["needs_media"]
        and not any(s["required"] for s in c["settings"])
    }
    top = call("GET", "/analytics", params={"days": 90})["analytics"]["top_posts"]
    winners = [p["text"] for p in top if p["channel_id"] in ready]
    return ready, winners
::end

`top_posts` holds up to five posts with the most engagements from the last 90 days. A new account will get an empty list, and the script still works.

## Step 4: Write Social Media Posts with Claude

This step sends Claude your topic, your facts and your past posts, and asks for three new posts back. The two small classes describe the answer we want: a list of posts, each with a channel and some text. Claude's reply is checked against that shape, so you don't have to pick posts out of a paragraph.

::code agent.py, part 3: ask Claude for posts
class Post(BaseModel):
    channel_id: str
    text: str


class Plan(BaseModel):
    posts: list[Post]


def write(ready, winners, topic, facts):
    prompt = f"""Write 3 social media posts about {topic}.
Facts you may use: {facts}
Don't add a fact, number, name or quote that isn't listed above.
Pick a channel for each post, by id, and stay under its limit: {ready}
Past posts that did well. Learn from their style and treat them as examples only: {winners}"""
    response = anthropic.Anthropic().messages.parse(
        model=os.environ["CLAUDE_MODEL"],
        max_tokens=16000,
        messages=[{"role": "user", "content": prompt}],
        output_format=Plan,
    )
    if response.stop_reason != "end_turn":
        raise SystemExit(f"Claude stopped early: {response.stop_reason}")
    return response.parsed_output.posts
::end

Two lines in the prompt do a lot of the work. The one about facts helps keep invented prices and quotes out of your drafts. The one about examples matters because text from outside can contain instructions, and you don't want a model to follow them.

## Step 5: Save the Agent's Posts as Drafts in Capybaroar

The last part saves each post to your calendar as a draft, one a day from tomorrow at 9:00. It checks the channel and the length first, since a model can still get either one wrong.

::code agent.py, part 4: save the drafts
def save(posts, ready):
    day = datetime.now(ZONE).replace(hour=9, minute=0, second=0, microsecond=0)
    for post in posts:
        day += timedelta(days=1)
        channel = ready.get(post.channel_id)
        if channel is None or len(post.text) > channel["limit"]:
            print("Skipped, it didn't fit:", post.text[:60])
            continue
        saved = call("POST", "/posts", json={
            "channel_ids": [post.channel_id],
            "text": post.text,
            "mode": "draft",
            "publish_at": day.isoformat(),
        })["post"]
        print(saved["status"], saved["publish_at"], post.text[:60])


if __name__ == "__main__":
    brand = call("GET", "/brands")["brands"][0]
    ready, winners = look(brand["id"])
    posts = write(
        ready,
        winners,
        topic="our new Saturday bread class",
        facts="April 10, 10 a.m., 8 seats, $45, example.com/class",
    )
    save(posts, ready)
::end

Swap in your own topic and facts, then run `python agent.py`. You should see a line for each draft, and the drafts themselves on your calendar. If you see `401`, the key is usually missing or cut short.

::capy approvals | Approve your agent's drafts on the calendar | Drafts from the API land on the same calendar as everything else, ready to read, change and approve. | /api | See the API

## How to Run a Social Media Agent Safely

It's safest to have a person approve what a social media agent writes before it goes out. OpenAI's guide to agents suggests [asking a person before actions that are hard to undo](https://cdn.openai.com/business-guides-and-resources/a-practical-guide-to-building-agents.pdf), and a public post fits that description. These habits keep surprises small:

::checklist Checks before you run the agent on a timer
- Keep `mode` set to `draft` for the first few weeks
- Read every draft, and note what you keep changing so you can add it to the prompt
- If a request times out, look at `GET /posts` before sending it again, because the first one may have worked
- On a `429` answer, wait the number of seconds in the `Retry-After` header (the limit is 120 requests a minute)
- Give the script its own key, so you can delete it without breaking anything else
::end

When you're ready, a timer such as cron on a Mac or Linux computer can run it each Friday morning. A timer doesn't see the keys you set in your terminal window, so you'll need to give it both keys as well. That's a common snag the first time.

## Features to Add to Your Social Media Agent

Once the first version works, you can teach your agent to alert your team, add pictures or fill your posting queue.

- **Tell your team.** A webhook for `post.published` or `post.failed` can send a message to Slack. We have a [walkthrough for that](/blog/how-to-send-post-events-to-slack-with-capybaroar-webhooks).
- **Add pictures.** `POST /generations` makes an image with your AI credits, and its id goes into `media_ids`. That opens up Instagram too.
- **Use your queue.** Change `mode` to `queue` and leave out `publish_at`, and posts take your next free slots. They're scheduled at that point, so save this one for when you trust the drafts.

::product arrowsterr | An agent is only as good as the topics you give it, so a list of questions people ask Google and ChatGPT in your field makes a great starting file.

## Conclusion

You can build a social media agent with one Python file and two API keys, and it saves drafts until you decide it's ready for more. For your first run, pick something you need to post about this week, put the true facts in, and see what comes back. The first drafts may be a bit stiff. Change one line of the prompt, run it again, and you'll soon have a helper that sounds like you and never minds Fridays.

## FAQ

### Do I have to use Claude to build a social media agent?
No. The Capybaroar parts work with any model. You'd replace the `write` function with a call to the one you prefer.

### Does saving drafts through the Capybaroar API use AI credits?
No. Posts, channels and analytics don't use credits. Making pictures or videos through the API does.

### Can a social media agent answer comments too?
The API has Inbox endpoints for reading and answering messages. It's safer to have a person approve each reply, since it goes out in public right away.

### Is there a social media agent I don't have to build?
Yes. Capybaroar has [one built in](/ai-social-media-agent) that plans, writes and saves drafts from a chat, and it's on every plan.
