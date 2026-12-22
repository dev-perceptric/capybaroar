---
title: LinkedIn Posting API: Access, Limits and a Code Example
desc: How the LinkedIn posting API works: which access you need for a profile or a Page, what a request looks like, the limits, and when to skip the code.
keyword: linkedin posting api
tags: linkedin, api, developers, automation
kind: guide
product: perceptric
cover: {"type": "flow", "from": ["n8n.io", "claude"], "to": ["linkedin"]}
publish: 2027-04-01T13:34:00Z
---
With the LinkedIn posting API, your own code can publish to a profile or a company Page, and the request itself is shorter than most people expect. Getting permission is the slower part, especially for Pages, so we'll cover that first and then look at a working example.

An API is a way for one program to talk to another. Your code sends LinkedIn a message in a fixed format, and LinkedIn publishes the post. Capybaroar, our own scheduler, posts through this same API, so we can point out the parts that tend to trip people up.

::answer
To post through LinkedIn's API, you create an app in its Developer Portal, get a member to sign in and grant a permission, then send the post to the Posts API with that person's token. Posting to a profile is open to any developer. Posting to a company Page needs LinkedIn's approval first.

- **Profile posts:** the `w_member_social` permission.
- **Page posts:** the `w_organization_social` permission, and an admin role on the Page.
- **Scheduling:** the API publishes right away, so your own code has to hold a post until its time.
::end

## LinkedIn API Access for Profiles and Company Pages

You can get API access to post to a LinkedIn profile on your own, while posting to a company Page needs LinkedIn's approval first. LinkedIn hands out this access as "products" that you add to your app, and two of them matter for posting.

| | Share on LinkedIn | Community Management API |
|---|---|---|
| Posts to | The signed-in person's profile | Company Pages, and more |
| How you get it | Add it yourself in the Developer Portal | Apply, and LinkedIn reviews you |
| Permission | `w_member_social` | `w_organization_social` for Page posts |
| Daily limits listed | 150 requests per member, 100,000 per app | 100 per member and 500 per app while in development |
| Good for | A tool for yourself or a simple share button | A product or a team that runs Pages |

The limits in the first column are from [LinkedIn's Share on LinkedIn page](https://learn.microsoft.com/en-us/linkedin/consumer/integrations/self-serve/share-on-linkedin), and those in the second are from its [Community Management overview](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview).

The company Page route takes patience. You begin on a development tier, and moving to the standard tier means recording your screen to show LinkedIn each thing your app does. [LinkedIn's pages](https://learn.microsoft.com/en-us/linkedin/marketing/increasing-access) give you twelve months to get there, so it's best to apply when you have something working to film. It's also meant to be the only product on its app, so give it a fresh app of its own.

One more thing for Pages: the person who signs in needs a role that can post there, such as admin or content admin. If a request is refused for no clear reason, that role is a good first place to look.

## How to Post With the LinkedIn API

Posting with the LinkedIn API takes six steps, from an empty app to a live post:

1. **Create an app** in LinkedIn's Developer Portal and add the product you need.
2. **Send the person to LinkedIn's sign-in page.** They see what your app is asking for and agree. This standard sign-in method is called OAuth, and it means you never touch their password.
3. **Swap the code for a token.** LinkedIn sends the person back to you with a short code, and your server exchanges it for an access token, which is a temporary key.
4. **Upload any picture, video or document first.** LinkedIn gives you an address to send the file to, and an ID for it.
5. **Send the post** with its text, who can see it and the file's ID.
6. **Save the post's ID** from the answer. You'll need it to edit or delete the post later.

## LinkedIn Post API Example

This example sends a text post to a LinkedIn profile, in the same shape our own scheduler sends it. Swap in your token, a current version and the member's ID.

::code Text post to a LinkedIn profile through the Posts API
curl -X POST https://api.linkedin.com/rest/posts \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "LinkedIn-Version: YYYYMM" \
  -H "X-Restli-Protocol-Version: 2.0.0" \
  -H "Content-Type: application/json" \
  -d '{
    "author": "urn:li:person:MEMBER_ID",
    "commentary": "We open at 7 on Saturday, with the first rye of the year.",
    "visibility": "PUBLIC",
    "distribution": {
      "feedDistribution": "MAIN_FEED",
      "targetEntities": [],
      "thirdPartyDistributionChannels": []
    },
    "lifecycleState": "PUBLISHED",
    "isReshareDisabledByAuthor": false
  }'
::end

For a Page, the author becomes `urn:li:organization:PAGE_ID`. Those long names are called URNs, and they're how LinkedIn labels every person, Page, file and post.

Three details are easy to miss:

- **The version header.** It's a year and month, and old versions get switched off. [LinkedIn's Posts API page](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api) set January 15, 2027 as the end for version 202601, for example. Put the version in one place in your code, so updating it is a one-line job.
- **Special characters.** Brackets, asterisks, underscores and a few others mean something in LinkedIn's text format. If you don't put a backslash in front of them, your text can come out wrong or be refused.
- **Mentions.** Typing @Name only makes plain text. A real mention [needs the person's or company's ID](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/little-text-format?view=li-lms-2026-10), and the name has to match exactly, capitals included.

## What Can You Post With the LinkedIn API?

LinkedIn's Posts API takes text, single images, several images, videos, documents, articles, polls and celebration posts. For documents, the limits are [100 MB and 300 pages](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/documents-api), the same as on the website.

A few limits surprise people, so it helps to know them before you plan your app:

- **Carousels.** The API's "carousel" is a paid format. The swipeable posts you see in the feed are document posts, so upload a PDF and you'll get what you had in mind.
- **Link previews.** With an article post, LinkedIn doesn't go and read the page for you. Your app has to supply the title, description and thumbnail.
- **Scheduling.** A new post can only be created as published, and the page describes no time setting. To post on Thursday, your code has to wait until Thursday.
- **Edits.** You can change the text and a few ad fields afterward. Swapping a picture means deleting the post and sending a new one.

## Can You Get LinkedIn Post Analytics From the API?

You can get post analytics from the LinkedIn API for company Pages, once LinkedIn has approved your app. The same access covers follower and visitor statistics. For personal profiles it's much tighter. Reading a member's own posts needs a permission called `r_member_social`, and [LinkedIn says](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/community-management-overview) it isn't taking requests for it at the moment.

That explains something you may have noticed in many tools, ours included: Page results are detailed, and profile results are thin. LinkedIn's own analytics screen is still the best place to look at your personal posts.

::note How to check that a tool uses LinkedIn's official API
Some tools skip the API and drive LinkedIn through a browser instead. LinkedIn [doesn't allow unauthorized software](https://www.linkedin.com/help/linkedin/answer/a1340567) that scrapes or automates its site, and it can limit accounts that use it. Before you connect a tool, check that it sends you to LinkedIn's own sign-in page.
::end

## LinkedIn API or a Scheduling Tool: Which to Use

Using the LinkedIn API directly makes sense when posting is part of your own product, or when you'd enjoy the project. For a single profile, a weekend can get you a first post.

The upkeep takes longer. You'll be renewing tokens, retrying failed posts, waiting for large files to finish processing, and moving to a new API version when an old one retires. If all you need is "publish this on Thursday at 3", there are lighter ways:

| Your situation | A good fit |
|---|---|
| One post at a time, no code | LinkedIn's free scheduler |
| "When a row is added, post it" | [Zapier](https://zapier.com/apps/linkedin/integrations) or [n8n](https://n8n.io/integrations/linkedin/), which both have a LinkedIn step |
| Your own code, several networks | A scheduler with an API |
| Posting is a feature you sell | LinkedIn's API directly |

Capybaroar is our tool for the third row. Your code sends one request to our [REST API](/api) with the text, the channels and a time, and we take care of LinkedIn's sign-in, files, versions and retries. It works for profiles and Pages, it's part of every plan from $15 a month, and a key can make 120 requests a minute.

If you'd rather not write code at all, the same actions are available to AI apps through [MCP](/mcp), a standard way for apps such as Claude to use other tools. You ask for three posts next week, they appear as drafts, and you check them before anything goes out. We explain that route in our guide to [connecting LinkedIn to Claude and ChatGPT with MCP](/blog/linkedin-mcp).

::capy agent | Post to LinkedIn from our API or from Claude | Connect your LinkedIn profile or Page once, then plan posts from our API, from Claude, or with the agent inside Capybaroar. | /api | See the API

::product perceptric | If the reason for the API was that nobody has time to post, handing LinkedIn to a team may solve it sooner than code will.

## How to Get Started With the LinkedIn Posting API

To get started with the LinkedIn posting API, decide first whether you'll post to a profile or a Page, because that tells you which access you need. It helps to write down one sentence: "When [this happens], post [this] to [profile or Page]." If it says profile, add Share on LinkedIn to a new app and try the request above with a short test post, then delete it. If it says Page, start the access request today, since the waiting is the slow part.

Good luck with it, and be patient with yourself on the sign-in step. It's fiddly for everyone the first time.

## FAQ

### Is the LinkedIn posting API free?
The LinkedIn pages we read list limits and an approval process, and no price for posting. Your costs are the developer time and wherever your code runs.

### Do I need a company to use the LinkedIn API?
For posting to your own profile, you can add Share on LinkedIn yourself. The Community Management API is reviewed by LinkedIn, so be ready to explain who you are and what your app does.

### Is there an official LinkedIn MCP server for posting?
We didn't find one as of December 2026. AI assistants post to LinkedIn through tools that are built on its official API.

### Can the LinkedIn API delete a post?
Yes, as long as you kept the post's ID and still have permission for that profile or Page. That's why saving the ID right after posting is worth the extra line of code.
