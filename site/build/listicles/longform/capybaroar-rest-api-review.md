---
title: Capybaroar REST API Review (2027)
desc: Capybaroar REST API review: what it can do, a first request to copy, limits, pricing, what's missing, and when another route suits you better.
keyword: capybaroar rest api
tags: api, review, developers, capybaroar
kind: review
tool: capybaroar
product: arrowsterr
cover: {"type": "flow", "from": ["claude"], "to": ["instagram", "linkedin", "tiktok"]}
publish: 2027-01-22T10:49:00Z
---
If you want your own code to put posts on 13 networks, the Capybaroar REST API lets you do it with one key and one kind of request. This review covers what it handles well, where it stops, and who'd be happier with something else.

Capybaroar is our own tool, so weigh that as you read. We've based this on the public docs and API page, and we've listed the gaps as plainly as the strengths.

A REST API, if the term is new, is a set of web addresses your software can call to read or change things. Here those things are your posts, channels, files and results.

::answer
The Capybaroar REST API is a good fit if you want to schedule posts, upload media and read results for your own channels from code. It's on every plan, from $15 a month, and allows 120 requests a minute per key. It isn't made for apps where your customers connect their own accounts.

- Best part: posts from code get the same checks as posts made by hand.
- Biggest gap: channels and campaigns have to be set up in the app.
- Try it with the 14-day trial, no card needed.
::end

## What Can You Do with the Capybaroar REST API?

The Capybaroar REST API lets your code create and schedule posts, add media, read results and answer comments. Everything lives under `https://app.capybaroar.com/api/v1`, and answers come back as JSON, a text format nearly every programming language can read.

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

## How to Make Your First Capybaroar API Request

To make your first request, create a key in **Settings**, then **API and MCP**, and list your channels to get their ids. Then this makes a draft on two of them:

::code Create a draft post with the Capybaroar API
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

## Capybaroar API Pros: What It Does Well

The strongest points of the Capybaroar API are the checks it runs on every post and the team roles it follows.

**It checks posts the way the app does.** Before a post is scheduled, the API looks at character limits, required settings, media and approvals for each channel. A LinkedIn post that's too long comes back with a clear message, and you find out now instead of at 9 a.m. on Monday.

**It respects your team's roles.** Every request acts as a person in your workspace. If that person is an editor and the brand needs approval, the post waits in review, the same as it would in the app.

**It tells you each network's rules.** `GET /channels` returns the character limit and the settings for every channel, so your code can adapt without you keeping a list by hand.

**Webhooks are signed and patient.** Each message carries a signature you can check, and a delivery that fails is tried up to 8 times over about a day.

**It matches the MCP server.** The same actions are open to AI apps such as Claude, so you can try an idea in a chat first and write code for it later. Here's [how APIs and MCP differ](/blog/api-vs-mcp-for-social-media-what-is-the-difference).

## Capybaroar API Cons: What It Can't Do

The Capybaroar API can't connect channels, upload files from your computer or edit published posts. Here are the gaps in more detail:

- **Setup stays in the app.** You can't connect channels or create brands, groups or campaigns through the API. A person has to do that part once.
- **Files need a public link.** You can't send a file straight from your computer. Files can be up to 250 MB, or 100 MB for a PDF.
- **Published posts can't be edited.** You can delete them, on networks that allow it.
- **Requests that time out need care.** The docs don't describe a way to mark a request as a repeat. If a `POST` times out, look for the post with `GET /posts` before you send it again, or you could end up with two.
- **YouTube isn't in the API.** You upload videos and answer comments there in the app, so a person reviews each one first.
- **Some networks send few numbers.** `/analytics` can only return what the networks share. TikTok, Discord, Telegram and WordPress don't send post results to Capybaroar yet.

## Capybaroar API Rate Limits and Size Limits

The Capybaroar API allows 120 requests a minute for each key. These are the other limits:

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

## How Much Does the Capybaroar API Cost?

The Capybaroar API has no separate fee, and it comes with every plan from $15 a month. Your plan decides how many channels and team seats you get, and AI features use the same credits as in the app. Making, scheduling and reading posts through the API doesn't use credits.

::pricing capybaroar

## Capybaroar API vs the Networks' Own APIs

The Capybaroar API saves you from connecting to each network separately, while a network's own API gives you every feature it offers. For some projects, building straight on each network is the better choice, with no company in between. The cost is mostly time, since each one has its own rules:

- LinkedIn's Community Management API [needs an approved application](https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access), and starts on a tier with 500 calls per app a day.
- TikTok keeps posts from apps that haven't passed its audit [limited to private viewing](https://developers.tiktok.com/doc/content-posting-api-get-started).
- X [charges for each use](https://docs.x.com/x-api/getting-started/pricing), at $0.015 per post or $0.200 if the post has a link.

With a scheduler's API, ours or another company's, the scheduler has done that work and you connect accounts by clicking. Our guide to [social media APIs](/blog/social-media-api) compares the routes in more detail.

## Who Should Use the Capybaroar REST API?

The Capybaroar REST API is likely to suit you if you run your own or your clients' channels, and you want posts to come from a shop, a spreadsheet, a website or a script. Agencies can keep each client in a brand and give each script its own key.

You'd be better off with a unified API made for developers if you're building a product where *your* customers sign in and connect *their* accounts. Those services are designed around many separate users, and Capybaroar is designed around one team. And if you need a feature only one network has, that network's own API will get you there sooner.

If you don't write code at all, the [MCP server](/mcp) gives Claude and similar apps the same actions, and you ask in plain words.

::capy week | See your API posts on the calendar | Posts from the API show up on the same calendar as everyone else's, where your team can read, move and approve them. | /api | Explore the API

::product arrowsterr | If your script turns new articles into posts, it helps to know which articles people find on Google and in ChatGPT, so you can share those first.

## Conclusion

The Capybaroar REST API is a good way to post to your own channels from code, as long as you don't mind doing the setup in the app. The best way to judge it is to use it for ten minutes. Start the trial, make a key, and send the example above with your own channel ids. If the draft shows up on your calendar and the answer makes sense to you, the rest will feel familiar. When you want a bigger project, try [building a small agent with it](/blog/build-social-media-agent-with-capybaroar-api).

## FAQ

### Is there a free version of the Capybaroar API?
There's a 14-day trial of the Pro plan with no card. After that, it comes with every paid plan, and there's no free plan.

### Can clients or freelancers have their own Capybaroar API key?
Owners and admins make the keys, and people with the Client role can't use the API. For a freelancer's script, make a separate key you can delete when the project ends.

### Which programming languages work with the Capybaroar API?
Any that can send a web request. The docs have examples in curl, JavaScript and Python.

### Does the Capybaroar API post to all 14 networks?
Yes, to any channel you've connected in the app, and each network's own rules still apply. Instagram needs a picture or video with every post, for example.
