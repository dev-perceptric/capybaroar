---
title: Capybaroar REST API Review (2027)
desc: An honest look at our own REST API: what it can do, a first request to copy, limits, pricing, what's missing, and when another route suits you better.
keyword: capybaroar rest api
tags: api, review, developers, capybaroar
kind: review
tool: capybaroar
product: arrowsterr
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"]}
heroAlt: Claude connected through Capybaroar to Instagram, LinkedIn and TikTok
publish: 2027-01-22T10:49:00Z
---
If you want your own code to put posts on 14 networks, the Capybaroar REST API lets you do it with one key and one kind of request. This review covers what it handles well, where it stops, and who'd be happier with something else.

Capybaroar is our own tool, so weigh that as you read. To be fair to you, we've based this on the public docs and API page, and we've listed the gaps as plainly as the strengths.

A REST API, if the term is new, is a set of web addresses your software can call to read or change things. Here those things are your posts, channels, files and results.

::answer
The Capybaroar REST API is a good fit if you want to schedule posts, upload media and read results for your own channels from code. It's on every plan, from $15 a month, and allows 120 requests a minute per key. It isn't made for apps where your customers connect their own accounts.

- Best part: posts from code get the same checks as posts made by hand.
- Biggest gap: channels and campaigns have to be set up in the app.
- Try it with the 14-day trial, no card needed.
::end

## What you can do with it

Everything lives under `https://app.capybaroar.com/api/v1`, and answers come back as JSON, a text format nearly every programming language can read.

| Area | What it covers | Main endpoints |
|---|---|---|
| Posts | Make, list, change, delete, send failed ones again | `/posts`, `/posts/{id}`, `/posts/bulk`, `/posts/{id}/retry` |
| Channels and brands | See what's connected, with each channel's limit and settings | `/channels`, `/brands`, `/channel-groups` |
| Media | Add files from a public link, list the library | `/media` |
| AI pictures, video and sound | Start one, then check when it's ready | `/generations`, `/credits` |
| Results | Totals, best times, top posts | `/analytics` |
| Queue and campaigns | Next free slot, campaign counts | `/queue`, `/campaigns` |
| Inbox | Read messages, reply, get a suggested reply | `/inbox` and the paths under it |
| Webhooks | Hear about posts and channels as things happen | `/webhooks` |

The [API page](/api) has the full list. A few newer endpoints, such as bulk posts and the Inbox, are described there and haven't reached the help docs yet, so start with that page.

## Your first request

Make a key in **Settings**, then **API and MCP**, and list your channels to get their ids. Then this makes a draft on two of them:

::code Make a draft post
curl https://app.capybaroar.com/api/v1/posts \
  -H "Authorization: Bearer cbr_your_key" \
  -H "Content-Type: application/json" \
  -d '{
    "channel_ids": ["your_linkedin_id", "your_threads_id"],
    "text": "We open an hour earlier from Monday. Coffee is ready at 7.",
    "channel_text": {"your_threads_id": "Open from 7 on Monday. Early birds, this one is for you."},
    "mode": "draft",
    "publish_at": "2027-05-03T09:00:00-04:00"
  }'
::end

`channel_text` gives one network its own wording, so you don't need a separate post for each. `mode` can also be `schedule`, `now` or `queue`. If you leave it out, you get a draft, which is a kind default while you're still learning.

## What it does well

**It checks posts the way the app does.** Before a post is scheduled, the API looks at character limits, required settings, media and approvals for each channel. A LinkedIn post that's too long comes back with a clear message, and you find out now instead of at 9 a.m. on Monday.

**It respects your team's roles.** Every request acts as a person in your workspace. If that person is an editor and the brand needs approval, the post waits in review, the same as it would in the app.

**It tells you each network's rules.** `GET /channels` returns the character limit and the settings for every channel, so your code can adapt without you keeping a list by hand.

**Webhooks are signed and patient.** Each message carries a signature you can check, and a delivery that fails is tried up to 8 times over about a day.

**It matches the MCP server.** The same actions are open to AI apps such as Claude, so you can try an idea in a chat first and write code for it later. Here's [how APIs and MCP differ](/blog/api-vs-mcp-for-social-media-what-is-the-difference).

## Where it falls short

- **Setup stays in the app.** You can't connect channels or create brands, groups or campaigns through the API. A person has to do that part once.
- **Files need a public link.** You can't send a file straight from your computer. Files can be up to 250 MB, or 100 MB for a PDF.
- **Published posts can't be edited.** You can delete them, on networks that allow it.
- **Requests that time out need care.** The docs don't describe a way to mark a request as a repeat. If a `POST` times out, look for the post with `GET /posts` before you send it again, or you could end up with two.
- **Some networks send few numbers.** `/analytics` can only return what the networks share. TikTok, Discord, Telegram and WordPress don't send post results to Capybaroar yet.

## The limits in one place

| Limit | Number |
|---|---|
| Requests | 120 a minute per key |
| Size of one request | 1 MB of JSON |
| Channels per post | 30, all from one brand |
| Posts in one bulk request | 50 |
| Date range when listing posts | 92 days |
| Keys per workspace | 25 |
| Webhooks per workspace | 10 |

For a team's own calendar, these are roomy. Go over the request limit and you'll get a `429` answer with a `Retry-After` header that says how many seconds to wait.

## What it costs

The API has no separate fee. Your plan decides how many channels and team seats you get, and AI features use the same credits as in the app. Making, scheduling and reading posts through the API doesn't use credits.

::pricing capybaroar

## How it compares with the networks' own APIs

You could also build straight on each network, and for some projects that's the better choice. You'd get every feature a network offers and no company in between. The cost is mostly time, since each one has its own rules:

- LinkedIn's Community Management API [needs an approved application](https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access), and starts on a tier with 500 calls per app a day.
- TikTok keeps posts from apps that haven't passed its audit [limited to private viewing](https://developers.tiktok.com/doc/content-posting-api-get-started).
- X [charges for each use](https://docs.x.com/x-api/getting-started/pricing), at $0.015 per post or $0.200 if the post has a link.

With a scheduler's API, ours or another company's, the scheduler has done that work and you connect accounts by clicking. Our guide to [social media APIs](/blog/social-media-api) compares the routes in more detail.

## Who it suits, and who should look elsewhere

It's likely to suit you if you run your own or your clients' channels, and you want posts to come from a shop, a spreadsheet, a website or a script. Agencies can keep each client in a brand and give each script its own key.

You'd be better off with a unified API made for developers if you're building a product where *your* customers sign in and connect *their* accounts. Those services are designed around many separate users, and Capybaroar is designed around one team. And if you need a feature only one network has, that network's own API will get you there sooner.

If you don't write code at all, the [MCP server](/mcp) gives Claude and similar apps the same actions, and you ask in plain words.

::capy week | See what your code made | Posts from the API show up on the same calendar as everyone else's, where your team can read, move and approve them. | /api | Explore the API

::product arrowsterr | If your script turns new articles into posts, it helps to know which articles people find on Google and in ChatGPT, so you can share those first.

## Send one draft and see how it feels

The kindest way to judge an API is to use it for ten minutes. Start the trial, make a key, and send the example above with your own channel ids. If the draft shows up on your calendar and the answer makes sense to you, the rest will feel familiar. When you want a bigger project, try [building a small agent with it](/blog/build-social-media-agent-with-capybaroar-api).

## FAQ

### Is there a free version of the API?
There's a 14-day trial of the Pro plan with no card. After that, it comes with every paid plan, and there's no free plan.

### Can clients or freelancers have their own key?
Owners and admins make the keys, and people with the Client role can't use the API. For a freelancer's script, make a separate key you can delete when the project ends.

### Which programming languages work with it?
Any that can send a web request. The docs have examples in curl, JavaScript and Python.

### Does the API post to all 14 networks?
Yes, to any channel you've connected in the app, and each network's own rules still apply. Instagram needs a picture or video with every post, for example.
