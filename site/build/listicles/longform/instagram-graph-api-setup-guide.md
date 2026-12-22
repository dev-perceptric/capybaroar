---
title: How to Access the Instagram Graph API: Complete Setup Guide
desc: Set up the Instagram Graph API step by step: pick a login, create a Meta app, get a token and publish your first post, with fixes for common errors.
keyword: instagram graph api
tags: instagram, api, developers, automation
kind: tutorial
product: magpiereply
cover: {"type": "settings", "network": "instagram", "bg": "yolk"}
publish: 2027-01-02T19:28:00Z
---
With the Instagram Graph API, your own code can read an account's posts and numbers, publish photos and Reels, and answer comments. This guide takes you from an empty Meta app to your first published post.

An API is a way for one program to talk to another, and you can use this one for your own account right away. The hardest part is choosing the right login at the start, so we'll do that first. It helps if you're comfortable running a command in a terminal. If you aren't, there's a no-code route near the end that may be all you need.

::answer
You need an Instagram professional account and a Business-type app at developers.facebook.com. In the App Dashboard, open **Instagram**, then **API setup with Instagram business login**, and generate a token. With that token you can call `graph.instagram.com` right away for your own account.

- Tokens from the App Dashboard last 60 days.
- To serve other people's accounts, you need App Review and Business Verification.
::end

## Which Instagram API Login Should You Use?

Instagram Login is the shortest path to the Instagram API for your own account, because it doesn't need a Facebook Page. Meta calls the whole thing the Instagram Platform now, and [its overview](https://developers.facebook.com/docs/instagram-platform/overview) describes three ways in. Unified Login is the one Meta recommends for new products, so read that page first if you're building something for many users. For your own account, the choice is usually between the other two:

| Setup | Needs a Facebook Page? | Address you call | Pick it if |
|---|---|---|---|
| Instagram Login | No | `graph.instagram.com` | You want the shortest path for your own account |
| Facebook Login | Yes, linked to the account | `graph.facebook.com` | You need hashtag search, product tags or partnership ads |

The rest of this guide uses Instagram Login, because it has the fewest parts. Do check the last column before you go on: hashtag search, product tagging and partnership ads [aren't available with it](https://developers.facebook.com/docs/instagram-platform/overview), and switching later means redoing the login.

## Instagram Graph API Requirements

To use the Instagram Graph API, you need a professional Instagram account, a Meta developer account and a Business-type app.

::checklist What to have ready for the Instagram API
- An Instagram professional account, either Business or Creator. Personal accounts can't use the API
- A Meta developer account
- A Business-type app in the App Dashboard
- A place to host pictures at a public web address, if you want to publish
- A terminal, or a tool that can send web requests
::end

If your account is still personal, you can [switch it in the app](https://help.instagram.com/502981923235522). Look under **Account type and tools** in your settings. A private account becomes public when you do that, so think it over first if you have personal posts there.

## How to Get an Instagram Graph API Access Token

You get an Instagram access token by clicking **Generate token** in your app's dashboard. A token works like a key: it's a long string of characters that proves you're allowed in. These steps follow [Meta's get started page](https://developers.facebook.com/docs/instagram-platform/instagram-api-with-instagram-login/get-started) at the time of writing.

1. Open your app in the App Dashboard.
2. Go to **Instagram**, then **API setup with Instagram business login**.
3. Click **Generate token** next to your account and log in to Instagram when asked.
4. Copy the token and store it like a password. Anyone who has it can act for your account.

Tokens you make here last 60 days. If people log in through your own website instead, they get a token that lasts one hour, which your code can exchange for a longer one. Put a reminder in your calendar for day 50, because an expired token is an easy way for a working script to stop overnight.

## How to Make Your First Instagram Graph API Call

A good first call to the Instagram Graph API asks who you are, because if it works, your account, your app and your token are all fine.

::code Get your Instagram account ID
curl "https://graph.instagram.com/me?fields=user_id,username&access_token=YOUR_TOKEN"
::end

You'll get back a `user_id` and your username. Keep the ID, since the next calls need it in place of `IG_ID`.

::code List your Instagram posts
curl "https://graph.instagram.com/IG_ID/media?access_token=YOUR_TOKEN"
::end

Meta's own examples include a version number in the address. It's a good habit to add the current one from their docs, so your code keeps behaving the same when Meta releases a new version.

## How to Publish an Instagram Post With the API

Publishing an Instagram post with the API takes two calls. First you create a container, which is a post that's prepared and not yet visible. Then you publish it. Your token needs two permissions for this: `instagram_business_basic` and `instagram_business_content_publish`.

::code Step 1: create the post container
curl -X POST "https://graph.instagram.com/IG_ID/media" \
  -d "image_url=https://example.com/photo.jpg" \
  -d "caption=Hello from the API" \
  -d "access_token=YOUR_TOKEN"
::end

The answer has an `id`. Use it here:

::code Step 2: publish the post
curl -X POST "https://graph.instagram.com/IG_ID/media_publish" \
  -d "creation_id=CONTAINER_ID" \
  -d "access_token=YOUR_TOKEN"
::end

For a video, Instagram needs a moment between the two calls. Ask for `fields=status_code` on the container about once a minute, for no more than five minutes, and publish when it says it's finished. A carousel needs one container for each picture and another one that holds them together. [Meta's publishing guide](https://developers.facebook.com/docs/instagram-platform/content-publishing/) has the details for both.

## Instagram Graph API Limits

The Instagram Graph API has limits on file types, sizes and posts per day, so it helps to know them before you build. These come from Meta's [media reference](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media) and publishing guide, and they're stricter than what the app accepts.

| What | Limit through the API |
|---|---|
| Picture | JPEG only, up to 8 MB, between 4:5 and 1.91:1 |
| Reel | MOV or MP4, 3 seconds to 15 minutes, up to 300 MB |
| Story video | 3 to 60 seconds, up to 100 MB, no link, poll or location stickers |
| Carousel | Up to 20 pictures or videos |
| Caption | 2,200 characters and 20 mentions |
| Posts per day | 100 in 24 hours in the main limits section. The carousel section says 50 |

Meta doesn't explain the two different numbers in the last row, so it's safer to plan for the lower one. You can ask for your current count at `/IG_ID/content_publishing_limit`.

### Rate limits for reading Instagram data

Reading data has a budget too. For most calls it's 4,800 times the number of impressions your account gets in 24 hours. A small account has a small budget, so it helps to save the answers you get and ask for new ones less often.

## Common Instagram Graph API Errors and Fixes

Instagram Graph API errors often come from an expired token, a picture in the wrong format or a video that isn't ready yet. The messages can be cryptic, and nearly everyone meets a few of these on the first day.

| What happens | Likely reason | What to try |
|---|---|---|
| The token worked yesterday and fails today | It has expired | Generate a new one, or refresh it before the 60 days are up |
| The container is refused | The picture is a PNG, or too tall or wide | Export a JPEG at 4:5 or wider |
| Instagram can't fetch the picture | The file sits behind a login or on your own computer | Put it at a public address and open that address in a private window |
| Publishing fails right after creating the container | The video is still being prepared | Check `status_code` and wait |
| It works for you and nobody else | Your app has Standard Access | Apply for Advanced Access |
| The Page needs authorization | Meta wants Page Publishing Authorization for the linked Page | The Page owner completes it, then you try again |

Standard Access is what every app begins with, and it covers accounts you own or manage. To serve other people's accounts you need Advanced Access, which means App Review (Meta checks what your app does) and Business Verification (Meta checks your company). Leave time for both in your plan.

## How to Post to Instagram Without the Graph API

If you only want posts to go out by themselves, a scheduler can publish to Instagram for you without any of the code above, because it has already been through the setup.

Capybaroar, our own scheduler, connects to Instagram when you sign in with Meta, for a professional account that's linked to a Facebook Page. After that you can plan posts, Reels and Stories on a calendar. If you do like code, the [Capybaroar API](/api) sends one post to Instagram and your other networks with one key, and its [MCP server](/mcp) lets Claude or ChatGPT schedule posts for you when you ask in a chat.

Building your own still makes sense when you need something special, such as a dashboard with exactly your numbers. We'd use a scheduler for the posting and save your building time for that. If private messages are what you're after, read our guide to [Instagram DM automation](/blog/instagram-dm-automation) before you write any code.

::capy agent | Draft an Instagram post without code | Tell the Capybaroar agent what you'd like to say. It writes a draft for Instagram, and you check it before it goes on the calendar. | /ai-social-media-agent | See the agent

::product magpiereply | Answering private messages through the API has rules of its own, such as a 24-hour window after someone writes to you, so it's often easier to let a helpdesk handle that side.

## Conclusion

To start using the Instagram Graph API, you need a professional account, a Business-type app and a token from the App Dashboard. For today, try going as far as the first call, the one that returns your username, and stop there if you're tired. Once that works, the rest is a matter of adding one call at a time. Tomorrow you can publish a test photo and delete it in the app afterward. If you'd like to connect an AI assistant next, see [how to connect Claude to Instagram with MCP](/blog/connect-claude-to-instagram-with-mcp).

## FAQ

### Do I need a Facebook Page for the Instagram API?
Only with Facebook Login. With Instagram Login, a professional Instagram account is enough.

### Can the Instagram Graph API read a personal account?
No. Only Business and Creator accounts can use it.

### Can I get impressions from the Instagram Graph API?
For posts made after July 2, 2024, [Meta replaced impressions with views](https://developers.facebook.com/docs/instagram-platform/reference/instagram-media/insights/). Older posts still return impressions.

### Can I schedule an Instagram post through the API?
The two calls publish right away, so your own program has to wait and make the second call at the right time. That waiting is the main job a scheduler does for you.

### How fast do insights update in the Instagram Graph API?
Meta says insights can lag by up to 48 hours, so a quiet first day may only be a slow report.
