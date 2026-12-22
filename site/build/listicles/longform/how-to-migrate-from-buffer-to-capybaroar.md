---
title: How to Migrate From Buffer to Capybaroar
desc: Move your scheduled posts from Buffer to Capybaroar without retyping them. Which file to use, what to rebuild by hand, and how to avoid posting twice.
keyword: migrate from buffer to capybaroar
tags: capybaroar, buffer, switching tools, bulk scheduling
kind: tutorial
product: claritia
cover: {"type": "flow", "from": ["buffer.com"], "to": ["instagram", "linkedin", "tiktok"], "bg": "yolk"}
heroAlt: Buffer connected through Capybaroar to Instagram, LinkedIn and TikTok
publish: 2027-02-13T17:42:00Z
---
You can bring your planned posts over from Buffer without retyping them, because our bulk screen reads Buffer's own upload file as it is. The part that needs your attention is changeover day, when two tools could post the same thing.

Capybaroar is our product, so of course we'd love to have you. Buffer is a good tool though, and for some people staying put is the better choice, so let's look at that first.

::answer
Connect your channels in Capybaroar and set your queue times. Then open **Calendar**, press **Bulk**, choose **CSV file** and drop in a file made with Buffer's bulk upload template. Pick the channels it should go to, check each row, and press **Schedule**.

- Buffer's file holds text and single pictures, so videos and carousels need to be added again.
- Move one channel at a time, and delete its posts in Buffer before you schedule them here.
- Past results stay in Buffer, so save your reports before you close the account.
::end

## Should you move at all?

Buffer charges for each channel, and Capybaroar has flat plans. That means the answer mostly depends on how many accounts you have. Here's the monthly cost when you pay for a year, from [Buffer's pricing page](https://buffer.com/pricing) and [ours](/pricing).

| Channels | Buffer Essentials | Buffer Team | Capybaroar |
|---|---|---|---|
| 2 | $10 | $20 | $12 (Solo) |
| 5 | $25 | $50 | $12 (Solo) |
| 10 | $50 | $100 | $23 (Creator) |

With three channels or fewer, Buffer's free plan may be all you need, and we don't have a free plan to match it. It's also the one to keep if you post to Google Business Profile or Substack, because Capybaroar can't post to either right now.

A move makes more sense when your list of channels keeps growing, or when you'd like an AI agent, approvals and client reports without paying per account. Approvals and reports start on our Pro plan, which is $39 a month when you pay yearly. If you're still weighing it up, our [Buffer review](/blog/buffer-review-features-pricing-pros-and-cons) goes through both sides.

## What comes with you and what doesn't

| From Buffer | In Capybaroar |
|---|---|
| Post text and posting times | Yes, from the file |
| A single picture per post | Yes, if the link is public |
| Pinterest board, title, link and alt text | Yes, from Buffer's Pinterest template |
| Posts with a blank time | Yes, they take your next free queue time |
| Tags | No. Use campaigns to group posts |
| Videos and carousels | No. Add them again in the editor |
| Past results | No. Capybaroar counts from its first post |

## Get your posts into Buffer's file

Buffer's template is made for putting posts in. At the time of writing, we didn't see a button for taking your queue out in the help pages we read, so the right route depends on what you have.

**You used Bulk Upload before.** You probably still have the files on your computer. Delete the rows that have already gone out, and what's left is ready to go.

**You have a short queue.** With 15 or 20 posts left, the kindest thing you can do for yourself is let them finish in Buffer while you write new ones here. Nothing needs moving, and there's no risk of doubles.

**You have a long queue and no file.** An AI app can write the file for you. [Buffer's MCP server](https://buffer.com/mcp) is on every plan, and it's a connection that lets Claude or ChatGPT read your Buffer account. Once it's connected (here's [how Buffer's MCP works](/blog/buffer-mcp-how-it-works-and-best-alternatives)), try this:

::prompt Turn my Buffer queue into a file
Use Buffer. List every post that's scheduled and hasn't gone out yet on my channel [channel name]. Don't change, publish or delete anything.

Then write them as a CSV with this header row, exactly:
Text,Image URL,Tags,Posting Time

Rules:
- One row per post, in date order.
- Posting Time as YYYY-MM-DD HH:mm, 24-hour clock, in this time zone: [your time zone].
- Put every text in double quotes, and write any double quote inside it twice.
- Keep my wording exactly as it is, line breaks included.
- Leave Image URL empty if there's no public link.
- After the CSV, list the posts with a video or several pictures, so I can add those by hand.
::end

Copy the result into a plain text file and give it a name ending in .csv. Do check a few rows against Buffer before you trust it, because an AI can miss one in a long list.

## Upload the file, one channel at a time

Buffer makes one file per channel, so you'll repeat these steps for each. It goes faster than it sounds after the first one.

1. In Capybaroar, [connect the same channel](/blog/how-to-connect-your-social-channels-to-capybaroar). In most cases it can stay connected to Buffer too while you switch.
2. Open **Settings**, then **General**, and check the time zone. The times in your file will be read in that zone.
3. Open **Settings**, then **Queue**, and add your posting times. Rows with no time need them.
4. Go to **Calendar**, press **Bulk**, pick **CSV file** and choose your file. You'll see a small **Buffer** label beside its name.
5. Pick the channel. Buffer's file doesn't name one, so Capybaroar asks.
6. Read down the rows. **Ready** means it can be scheduled, **Draft only** means a setting is missing, and a red line tells you what to fix. Posts that already went out are skipped.
7. Press **Save as drafts** if you'd like to look at them on the calendar before anything is booked.

You can load up to 500 rows in one file. Pictures are downloaded into your media library as the posts save, so they no longer depend on the old link.

One difference to know about: in Capybaroar the queue is shared by the whole workspace. If each of your Buffer channels had its own times, add enough slots for all of them together.

::capy week | See the moved posts before anything goes out | Save the file as drafts, then check your week, drag what needs moving and schedule it when it looks right. | /bulk-scheduling | See bulk scheduling

## Avoid posting twice

The order of these steps is what keeps you safe, so it helps to tick them off as you go.

::checklist For each channel
- The posts are saved as drafts in Capybaroar, and the count matches Buffer
- The same posts are deleted in Buffer
- Only then are the drafts scheduled in Capybaroar
- The first two posts went out once, on the right account
- Buffer's reports for that channel are saved as CSV or PDF
::end

Wait until every channel has been fine for a week before you cancel Buffer. That overlap costs a little, and it's a comfortable safety net. Your best posting times will take a while to come back too, since Capybaroar works them out after 10 of your posts have results.

::product claritia | If you're redoing your setup anyway, it's a good moment to bring your newsletter and sign-up forms into one plan as well.

## Move your smallest channel first

Pick the account with the fewest posts waiting and move only that one this week. You'll learn how the file behaves while there's very little to fix, and the bigger channels will feel routine after it. The [14-day trial](/pricing) covers all of this without a card, so take your time and enjoy the clean start.

## FAQ

### Can I import my Buffer drafts and ideas?
Not directly. If you copy them into Buffer's template with the time left blank, you can upload that file and choose to save the rows as drafts.

### Will I lose followers or old posts when I switch?
No. Your followers and published posts live on the networks themselves, so changing scheduler doesn't touch them.

### Do my Buffer analytics move over?
No, they don't. Buffer lets you export reports as CSV, PDF or markdown on paid plans, so it's worth saving the ones you compare against each year.

### Can I keep using Buffer for one channel?
Of course. Some people keep Buffer's free plan for a network we don't cover, such as Substack, and run everything else from Capybaroar.
