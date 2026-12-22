---
title: How to Track Clicks and Conversions from Social Posts
desc: How to track clicks and conversions from social posts: tag your links, count one action, and see in Google Analytics which post brought the sign-up or sale.
keyword: track clicks and conversions from social posts
tags: utm links, google analytics, conversions, tutorial
kind: tutorial
product: claritia
cover: {"type": "analytics", "networks": ["instagram", "facebook", "linkedin", "youtube"], "mix": true, "bg": "yolk"}
publish: 2027-01-28T19:28:00Z
---
Two small jobs let you track clicks and conversions from social posts: tagging your links, and telling your website which action counts. Both are free, and once they're in place you can see which post brought in a sign-up or a sale, and answer "did that post work?" with a number.

If you can copy a link and you have Google Analytics on your site, you can do most of this yourself.

::answer
To track clicks and conversions from social posts, put UTM tags on every link you share, mark one action on your website as a key event in Google Analytics, then compare the two in the **Traffic acquisition** report.

- **A click** means someone tapped your link.
- **A conversion** means they did what you hoped for next, such as booking or buying.
- **The conversion rate** is conversions divided by visits, times 100.
::end

## What Counts as a Conversion from a Social Post?

A conversion from a social post is any action you decide to count after someone taps your link, so it helps to pick one before you post. Say you run a small language school. The action could be "booked a free trial lesson". For a shop it's usually an order, and for a consultant it might be a filled-in contact form.

Try to stick to one action per campaign. If you count newsletter sign-ups, brochure downloads and bookings all together, a post with 20 downloads will look better than one with three bookings, even though the bookings pay the bills.

## How to Track Social Media Conversions in Google Analytics

To track social media conversions, mark one action on your site as a key event and share tagged links that lead to it. These steps use Google Analytics 4 (GA4), the current version. Menu names there do move, so if something isn't where we say, the search bar at the top will usually find it.

1. **Give the action its own page or event.** The easiest way is a thank-you page that people only see after they book or buy, because a visit to that page is then a conversion.
2. **Mark it as a key event.** That's [Google's newer name](https://support.google.com/analytics/table/13948007) for what many older guides call a conversion. With a thank-you page, you first create an event for visits to that page, then mark that event as key. This is the trickiest step, so if someone else built your site, it's a fair thing to ask them for.
3. **Build a tagged link for each channel.** Add a source, a medium and a campaign to the address of your page. The next section shows how.
4. **Click your own link before you post it.** Check that the right page opens and that the tags are still in the address bar. Some websites drop them when they forward visitors to another page.
5. **Post it, then wait a week.** Early numbers jump around, and people often come back a few days later to finish a booking.

## How to Add UTM Tags to Social Media Links

You add UTM tags by putting a few labels at the end of a web address, after a question mark. Visitors can ignore them, and Google Analytics reads them to see where each person came from. For the language school, one link could look like this:

::copy UTM link example for an Instagram post
https://[yourschool.com]/trial?utm_source=instagram&utm_medium=social&utm_campaign=trial-lessons-jan&utm_content=teacher-video
::end

| Tag | What to put in it | Example |
|---|---|---|
| utm_source | The network | instagram |
| utm_medium | The kind of traffic | social |
| utm_campaign | What you're promoting | trial-lessons-jan |
| utm_content | Which post or link it was | teacher-video |

The first three are the ones [Google says to use every time](https://support.google.com/analytics/answer/10917952). The fourth is optional, and it's a good habit to add it, because it lets you compare two posts on the same network.

It helps to use lowercase for everything. Google Analytics treats "Instagram" and "instagram" as two sources, so one capital letter can split your results in half. For ads, change the medium to `paid-social`, which keeps them [apart from your unpaid posts](https://support.google.com/analytics/answer/9756891).

::tool utm-builder | Free UTM link builder | Fill in the boxes and copy a clean link, with no typing mistakes to hunt for later.

## Where to Put Tracked Links on Each Social Network

A tracked link goes in the post itself on LinkedIn, Facebook, X and Threads, and in your bio or a Story on Instagram. A web address in an Instagram caption usually isn't clickable, so a lovely post there can bring no visits at all, and the post isn't to blame. It helps to tell people where to find the link. On Pinterest, each Pin has its own link field.

Tagged links are long and a bit ugly. In Capybaroar, our scheduling tool, you can paste one into a post and press **Shorten links**, which hides the length and counts the clicks. Visitors still land on the full tagged address. If one post goes to several networks, the **Text for** menu lets you give each of them its own link. For Instagram, a [link in bio page](/link-in-bio) made in Capybaroar shows how many people viewed it and which links they tapped.

::capy composer | One post, a different link for each network | Write it once, then give each channel its own tagged link and shorten them all with one button. | /social-media-scheduler | See the scheduler

## How to See Which Social Posts Bring Conversions in GA4

To see which social posts bring conversions, open **Reports** in Google Analytics, then **Acquisition**, then **Traffic acquisition**. Change the first column to **Session source/medium** to compare networks, or **Session campaign** to see one campaign. Your key event has its own column. If you can't find a column for `utm_content`, you can put the post's name into the campaign tag instead, such as `trial-lessons-jan-teacher-video`.

Here's how the school's month might look, with invented numbers:

| Post | Times shown | Clicks | Visits | Bookings |
|---|---|---|---|---|
| Teacher video | 12,000 | 240 | 200 | 8 |
| Price list | 3,000 | 90 | 80 | 8 |

At first glance the teacher video wins, because so many more people saw it. The rates tell you something else. The video's click-through rate (the share of views that became a click) is 2%, which is 240 clicks divided by 12,000, while the price list got 3%. Of the people who arrived, 4% booked after the video and 10% after the price list. Both posts brought in eight bookings, and the second did it with a quarter of the views.

So next month the school could show the price list to more people, perhaps by posting it again in another shape. Likes alone wouldn't have told them that.

If you'd like the clicks for all your channels in one place, Capybaroar's analytics include them for Facebook, LinkedIn Pages, X and Pinterest. Visits and bookings still live in Google Analytics, so you'll want both open.

Whenever you share a conversion rate, say what you divided by. Eight bookings from 200 visits is 4%, and the same eight from 240 clicks is about 3.3%. Both are correct, and mixing them up is a common slip.

## Why Don't Social Media Clicks Match Google Analytics Visits?

Social media clicks and Google Analytics visits often differ because the network and your website count in their own ways. This worries a lot of people the first time. The network says 240 clicks and the website says 200 visits, so where did the other 40 go? Usually nothing is broken:

- Networks may count every tap. LinkedIn, for example, [includes repeat clicks](https://www.linkedin.com/help/linkedin/answer/a516971) from the same person.
- Some people close the page before it finishes loading, so your website never sees them.
- If your site asks about cookies, visitors who say no may not be counted.

A gap that stays about the same each month is fine. If it suddenly grows, open the link on your phone, because a slow or broken page is the most likely reason.

Two things in the report can also puzzle you. The label "(not set)" means a tag was missing from the link. A network that shows up twice usually means someone typed it two ways.

::note How to track customers who phone or walk in
Some customers will see your post and phone you, or walk in. A code such as TRIAL10 that you only share on one network can catch those, and so can asking "How did you find us?" when they book.
::end

::product claritia | If your conversion is a form or a newsletter sign-up, it helps to have the form and the follow-up emails in the same place, so nobody who raised a hand gets forgotten.

## Conclusion

To track clicks and conversions from social posts, you need a tagged link on each post and one key event on your website.

An easy way to begin is with the link that's in your bio or your pinned post right now: swap it for a tagged one. It usually takes a couple of minutes, and by next week you'll have your first real answer. When you're ready for a bigger campaign, [tracking it across channels](/blog/how-to-track-campaigns-across-channels) builds on the same labels, and [measuring social media ROI](/blog/social-media-roi-how-to-measure-and-prove-it) turns those bookings into money.

## FAQ

### Can I track social media conversions without Google Analytics?
Yes. Many shop and booking tools show where an order came from, and most website analytics tools can read UTM tags. A discount code for each network works even without a website.

### What is a good click-through rate for social posts?
We haven't found a number we'd trust across all networks, because each one counts views and clicks in its own way. Compare your posts with your own average, and look closely at the ones that do twice as well.

### Should I add UTM tags to links in my emails too?
Yes, in your signature and your newsletter, with `email` as the medium. That way those visits don't get mixed in with social ones, and you can see which of the two brings in more bookings.
