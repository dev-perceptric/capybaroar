---
title: Social Media Retargeting: Step-by-Step Guide (2027)
desc: Set up social media retargeting step by step: add the Meta Pixel or LinkedIn Insight Tag, build your first audience, write the ads and check the results.
keyword: social media retargeting
tags: retargeting, ads, lead generation
kind: guide
product: omniscient
cover: {"type": "funnel", "bg": "yolk", "network": "tiktok"}
heroAlt: People from TikTok narrowing down to one new lead
publish: 2027-01-03T18:50:00Z
---
Retargeting lets you spend a small ad budget on people who already know you, which is usually an easier start than paying to reach strangers. If you've put it off because the setup looks technical, that's understandable. There's one fiddly part, the tracking tag, and we'll take it slowly.

::answer
Social media retargeting means showing ads to people who have already visited your website or are on your customer list. You add a small piece of code to your site, the ad platform gathers visitors into an audience, and your ads go to that group on apps such as Facebook, Instagram or LinkedIn.

In short: choose one page worth following up on, install the tag, check that it works, build an audience of those visitors, leave out the people who already bought, and run one simple ad.
::end

## Is it the right time for you?

Retargeting needs people to retarget. If only a handful of visitors reach your site each week, the audience will be too small to show ads to properly, and your time is better spent on getting more visitors first.

It tends to suit you when these are true:

- You get steady visits to a page where people decide, such as a price page or a product page.
- Your product takes some thought, so people often leave and come back.

If you're not there yet, you can still install the tag now, because Meta says a new website audience can be filled with [up to 180 days of earlier Pixel activity](https://developers.facebook.com/docs/marketing-api/audiences/guides/website-custom-audiences). That way, today's visits can still help you in a few months.

## Step 1: Choose who to bring back

Start with one group. The closer someone was to buying, the more likely they are to need only a small nudge.

| Group | What they probably need | How recent |
|---|---|---|
| Left something in the cart | A reminder and an answer about delivery or returns | A few days to two weeks |
| Looked at prices | A review, an example or a short demo | Up to a month |
| Read a guide or blog post | A useful next read or a free resource | One to three months |
| Bought before | Something that goes with their first order | Depends on how often people rebuy |

The time ranges are starting points you can change once you see results. For most small businesses, people who looked at prices are a good first group, because there are more of them than cart leavers and they've shown real interest.

## Step 2: Add the tracking tag to your site

A tag is a few lines of code that tells the ad platform when someone visits. Each platform has its own, so choose the one where your buyers are and leave the other for later.

### For Facebook and Instagram: the Meta Pixel

These steps are from [Meta's setup page](https://developers.facebook.com/docs/meta-pixel/get-started), read in December 2026.

1. Open Events Manager, which you can reach from Ads Manager, and copy the Pixel base code.
2. Paste it between the head tags on every page you want to track. If your site runs on a platform such as Shopify or WordPress, look for a built-in Meta connection first, since that saves you from touching code.
3. Open one of your pages in a browser, then go back to Events Manager and look for an event called PageView.
   - If you don't see it, wait a few minutes and refresh. It can lag a little.

### For LinkedIn: the Insight Tag

LinkedIn's [help page](https://www.linkedin.com/help/lms/answer/a418880) gives these steps. Its menus have more than one version, so if yours looks different, search for "Insight Tag" inside Campaign Manager. Our [Insight Tag guide](/blog/linkedin-insight-tag) goes further if you get stuck.

1. Open your ad account in Campaign Manager.
2. Click **Measure** in the left menu, then **Signals manager**.
3. Click **Insight Tag**, then choose **I will install the tag myself**. You can also send it to a developer from here.
4. Copy the code and paste it into your site's footer, right before the end of the body tag.

It can take anywhere from a few minutes to 24 hours to show as active after someone visits. LinkedIn also asks you to keep the tag off pages that handle sensitive details, such as health or finances.

::note Ask before you track
Privacy rules in many countries want you to get a visitor's permission before a tag like this runs. Set your cookie banner so the tag waits for a yes, mention it in your privacy policy, and ask a lawyer if you're unsure which rules apply to you.
::end

## Step 3: Build the audience

In your ad account, create an audience from website visitors and limit it to the page you chose in step 1. Give it a name you'll understand in six months, such as "Price page, last 30 days".

Meta lets you keep someone in a website audience for [1 to 180 days](https://developers.facebook.com/docs/marketing-api/audiences/guides/website-custom-audiences). A shorter window means warmer people and a smaller group. If yours turns out too small to use, make the window longer before you add more pages.

Then make a second audience of people who reached your thank-you page, and exclude it from the ad. It's an easy step to forget, and it's annoying to be sold something you bought yesterday.

You can also upload a customer list. You'll need to accept Meta's terms for it first, and the emails are [scrambled into a code (hashed)](https://developers.facebook.com/docs/marketing-api/audiences/guides/custom-audiences) before they're matched. Only include people who agreed to hear from you. Meta also blocks audiences that hint at someone's health or money situation, a rule in place since September 2025.

## Step 4: Write an ad that remembers them

The person has already met you, so skip the introduction. Pick up where they left off and answer the worry that probably stopped them. Here are two you can adapt.

::copy For people who looked at prices | facebook
Still deciding about [product]?

Most people ask us the same thing at this point: [common question].

[Honest answer in one or two sentences.]

You can see [a short demo, real examples or reviews] here before you choose.
::end

::copy For people who read a guide | linkedin
If you read our guide to [topic], this may save you some time.

We turned it into a [checklist or template] you can fill in, using [short example] so you can see how it works.

It's free, and it takes about [time].
::end

If you'd like to run two versions, change one thing between them, such as the first line, so you can tell what made a difference.

## Step 5: Label the link and start small

Before the ad goes live, add UTM tags to its link so your website reports can tell ad visits from ordinary ones. Google Analytics counts a visit as [Paid Social](https://support.google.com/analytics/answer/9756891) when it comes from a social site and the medium is something like cpc, ppc, retargeting or a word starting with "paid". If you leave the medium as "social", your ad visits get mixed in with your free posts.

::tool utm-builder | Free UTM link builder | Fills in source, medium and campaign, so ad clicks are counted in the right place

Then set a daily amount you can afford to lose while you learn, and leave the ad alone for a week or two. Changing it every morning makes it hard to know what worked.

## Step 6: Judge it by the right number

Clicks feel good, though what you want to know is what each new customer cost. Divide what you spent by the orders that came from the ad. Say you spent $150 and got 5 orders, so each one cost $30. If you make $70 on an order, that's a clear yes. If you make $20, the ad or the page needs work before you spend more.

One caution: some of these people would have come back on their own. If you can, turn the ads off for two weeks and see whether orders really drop.

## Free posts do half the job

Someone who sees your ad may tap through to your profile before they decide, and a last post from August gives them a small doubt. So keep a gentle schedule of posts that answer the same worries as your ads.

Capybaroar can help with that half. It doesn't run ads or build audiences, so you'll do that part in Meta's or LinkedIn's ad tools. It does keep your profiles active from one place, with [posting times you set once](/posting-queue), and Capybaroar's analytics show which posts people respond to. A post that did well for free is often a good candidate for your next ad.

::capy calendar | Keep your profiles fresh while your ads run | Plan the posts that sit behind your ads on Capybaroar's calendar, so anyone who checks you out finds something recent and useful. | /social-media-calendar | See the calendar

::product omniscient | For a bigger sale, the person who comes back will often want to talk first, so give your team one place to see who they are and what happens next.

## What to do today

Put the tag on your site and check that it records a visit. That's the whole job for today, and it's the part most people put off. Your audience will start filling up by itself, and when you're ready for the ad you'll have someone to show it to. If you'd like to see where this sits in the bigger picture, read about [building a social media funnel](/blog/social-media-funnel) next.

## FAQ

### Is retargeting the same as remarketing?
People use the two words for the same idea. Some say remarketing for reminder emails and retargeting for ads.

### How much should I spend at first?
Neither network's help pages we read give a number that fits everyone. Pick an amount you'd be comfortable losing over two weeks, and grow it only if the cost per order works for you.

### Will people find the ads creepy?
They can, if the same ad follows them for weeks. A short window, a fresh version now and then, and leaving out recent buyers all help.
