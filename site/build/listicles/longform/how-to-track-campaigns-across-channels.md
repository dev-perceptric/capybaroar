---
title: How to Track Campaigns Across Channels
desc: How to track campaigns across channels: choose one name, tag each post and link, then compare engagements, clicks and sign-ups in one simple sheet.
keyword: track campaigns across channels
tags: campaigns, utm links, analytics, capybaroar
kind: tutorial
product: claritia
cover: {"type": "analytics", "networks": ["linkedin", "instagram", "youtube", "threads"], "mix": true}
publish: 2027-03-26T08:12:00Z
---
When you track campaigns across channels, the hard part is telling which channel brought people in. A small amount of setup before the first post goes out gives you that answer, and it's much easier than piecing it together afterward.

You'll need two labels. One goes on your posts, so you can see all of them as a group. The other goes on your links, so your website knows where each visitor came from.

::answer
To track a campaign across channels, give it one short name and use that name everywhere. Put every post in a campaign in your scheduler, and add UTM tags to every link, with a different source for each channel. Then compare engagements in the scheduler with visits and sales in Google Analytics.

- Use the same name, in lowercase, on every link.
- Give each channel its own link, even when they all lead to one page.
- Decide what counts as success before you start.
::end

## How to Choose a Campaign Goal and Name

Before you track a campaign, choose the one thing you want people to do, such as sign up, buy or visit, and a short name to use everywhere. The goal comes first, because it decides which number matters at the end. If the goal is sign-ups, a post with few likes and twelve sign-ups is your best post. (If you're still planning, our guide to [campaign management](/blog/campaign-management-structure-track-launch) has a one-page brief to copy.)

Then pick a name you'll still understand next year. A good rule is the thing plus the date, in lowercase with hyphens: `spring-class-apr27`. Short names are easier to type the same way every time, and that matters more than it sounds. Google Analytics treats `Spring-Class` and `spring-class` as [two different campaigns](https://support.google.com/analytics/answer/10917952).

## How to Group Posts by Campaign in Your Scheduler

To see all of a campaign's posts together, give each one the same campaign label in your scheduler. In Capybaroar, a campaign is a colored label that holds a set of posts together, whichever channels they go to.

1. Open the calendar and press **Campaigns**, then **New campaign**. Type the name.
2. When you write a post, choose the campaign from the **Campaign** menu in the post editor. You can make a new one there too.
3. For posts you've already planned, open each one and pick the campaign.
4. If you plan in a spreadsheet, add a `campaign` column to your CSV file. Names that don't exist yet are made for you when you [upload the posts in bulk](/bulk-scheduling).

A post can belong to one campaign at a time. If you look after several brands, you can tie a campaign to one of them, so another client's post can't end up in it by accident.

::capy week | See every post in a campaign, on every channel | Filter the calendar to one campaign, and gaps on any channel are easy to see. | /social-media-calendar | See the calendar

## How to Use UTM Tags for Each Social Channel

To see which channel sent a visitor, give each one its own link with UTM tags, which are short labels added to the end of a link. People don't need to do anything with them, and your analytics tool reads them when someone clicks. Say you run a pottery studio with a spring class. Your Instagram link would look like this:

::copy Example link with UTM tags for Instagram
https://[yoursite.com]/spring-class?utm_source=instagram&utm_medium=social&utm_campaign=spring-class-apr27
::end

Only the source changes from channel to channel:

| Channel | utm_source | utm_medium | utm_campaign |
|---|---|---|---|
| Instagram | instagram | social | spring-class-apr27 |
| LinkedIn | linkedin | social | spring-class-apr27 |
| Facebook | facebook | social | spring-class-apr27 |
| Newsletter | newsletter | email | spring-class-apr27 |

Google recommends filling in all three. If one is missing, it can show up as "(not set)", which is hard to fix later. Using `social` as the medium also helps, because Google Analytics then [counts the visit as Organic Social](https://support.google.com/analytics/answer/9756891).

::tool utm-builder | Free UTM link builder | Type your page, source and campaign, and copy a finished link for each channel.

Tagged links are long, so paste them into the post and press **Shorten links** in the editor. The short link still sends people to the full address with its tags, and Capybaroar counts the clicks. When one post goes to several channels, use the **Text for** menu to give each channel its own link.

## How to Check Campaign Progress While It's Running

To check on a running campaign in Capybaroar, press **Campaigns** on the calendar. You'll see how many of its posts are scheduled, published, failed or still drafts, along with the engagements so far. Click the campaign's name to show only its posts.

Two quick looks a week are usually enough:

- **Failed** should be zero. If it isn't, open the post to see the reason and send it again.
- **Drafts** should shrink as the dates get closer. A draft won't go out by itself, and this is an easy one to miss in a busy launch week.

## How to Compare Campaign Results Across Channels

To compare channels, put each one's posts, engagements, visits and sign-ups side by side in a small sheet. The campaign panel adds all channels together, so you'll collect these numbers one channel at a time.

To see them apart, click any published post on the calendar and read its results for each channel. Then bring in visits from Google Analytics: go to **Reports**, **Acquisition**, **Traffic acquisition**, and choose **Session campaign**. Menu names there move from time to time, so use the search box if yours looks different.

Here's what the finished sheet can look like. These numbers are made up to show how it reads:

| Channel | Posts | Engagements | Visits | Sign-ups | Sign-ups per 100 visits |
|---|---|---|---|---|---|
| Instagram | 6 | 420 | 90 | 4 | 4.4 |
| LinkedIn | 4 | 65 | 40 | 6 | 15 |
| Facebook | 6 | 110 | 75 | 5 | 6.7 |

Instagram looks like the winner until you reach the sign-ups column. LinkedIn sent fewer than half as many visitors, and more of them joined. The pottery studio might keep Instagram for showing the work and add a LinkedIn post or two next time.

With numbers this small, treat the result as a hint. Two sign-ups either way would change the story, so look for the same pattern in your next campaign before you move your whole budget.

## What Cross-Channel Campaign Tracking Can Miss

Campaign tracking can miss people who come back later on another device, and it needs extra care where links can't be clicked or a network sends no numbers. It helps to know where the gaps are before someone asks.

- **Links people can't click.** Instagram captions don't make links clickable, so put the tagged link on your [link in bio page](/link-in-bio) and mention it in the post.
- **People who come back later.** Someone may see your post on their phone and sign up on a laptop two days after. That visit may not carry your tag.
- **Networks that send no numbers.** TikTok, Discord, Telegram and WordPress don't send post results to Capybaroar yet, so add those by hand.
- **Filters in Analytics.** Capybaroar's Analytics screen filters by channel and period, and it has no campaign filter today. Use the campaign panel for totals.

One free fix covers part of this: ask "How did you hear about us?" on your sign-up form.

::product claritia | If your campaign also has an email and a sign-up form, using the same campaign name in both lets you compare them with your social posts.

## Conclusion

You can track campaigns across channels with one name, one campaign label and a tagged link for each channel. For your next campaign, try setting aside 15 minutes to do that before you write a single post, and everything after that is ordinary posting. When it's over, you'll be able to say which channel earned its place, and our [30-day campaign plan](/blog/how-to-run-a-social-media-campaign-in-30-days) can help you fill the weeks in between.

## FAQ

### How long should I wait before I measure a campaign?
Give the last post at least a week. Capybaroar reads a post's results after 1 hour, 1 day, 7 days and 30 days, so early totals will keep growing.

### Can I add old posts to a campaign?
Posts that haven't gone out yet are easy to add from the post editor. It's easiest to choose the campaign before a post is published, so try to make it part of writing the post.

### What happens to my posts if I delete a campaign?
They stay on your calendar. Only the label goes away.

### Should I put UTM tags on links between pages of my own site?
It's better to leave them off. UTM tags are meant to show how people arrived at your site, and tags on your own pages can muddle that.
