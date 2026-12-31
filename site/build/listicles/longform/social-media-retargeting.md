---
title: Social Media Retargeting: Step-by-Step Guide (2027)
desc: Set up social media retargeting step by step: add the Meta Pixel or LinkedIn Insight Tag, build your first audience, write the ads and check the results.
keyword: social media retargeting
tags: retargeting, ads, lead generation
kind: guide
product: punchymango
cover: {"type": "funnel", "bg": "yolk", "network": "tiktok"}
publish: 2027-01-03T18:50:00Z
---
Social media retargeting lets you spend a small ad budget on people who already know you, which is usually an easier start than paying to reach strangers. If you've put it off because the setup looks technical, that's understandable. There's one fiddly part, the tracking tag, and we'll take it slowly.

::answer
Social media retargeting means showing ads to people who have already visited your website or are on your customer list. You add a small piece of code to your site, the ad platform gathers visitors into an audience, and your ads go to that group on apps such as Facebook, Instagram or LinkedIn.

In short: choose one page worth following up on, install the tag, check that it works, build an audience of those visitors, leave out the people who already bought, and run one simple ad.
::end

## When to Use Social Media Retargeting

Social media retargeting is worth trying once your website gets steady visits, because it mostly reaches people who have already been there. If only a handful of visitors reach your site each week, the audience will be too small to show ads to properly, and your time is better spent on getting more visitors first.

It tends to suit you when these are true:

- You get steady visits to a page where people decide, such as a price page or a product page.
- Your product takes some thought, so people often leave and come back.

If you're not there yet, you can still install the tag now, because Meta says a new website audience can be filled with [up to 180 days of earlier Pixel activity](https://developers.facebook.com/docs/marketing-api/audiences/guides/website-custom-audiences). That way, today's visits can still help you in a few months.

## Step 1: Choose Who to Retarget

Choose one group of past visitors to retarget first. The closer someone was to buying, the more likely they are to need only a small nudge, so it helps to look at which page they reached.

| Group | What they probably need | How recent |
|---|---|---|
| Left something in the cart | A reminder and an answer about delivery or returns | A few days to two weeks |
| Looked at prices | A review, an example or a short demo | Up to a month |
| Read a guide or blog post | A useful next read or a free resource | One to three months |
| Bought before | Something that goes with their first order | Depends on how often people rebuy |

The time ranges are starting points you can change once you see results. For most small businesses, people who looked at prices are a good first group, because there are more of them than cart leavers and they've shown real interest.

## Step 2: Add a Retargeting Tag to Your Website

A retargeting tag is a few lines of code on your website that tells the ad platform when someone visits. Each platform has its own. The steps for Meta and LinkedIn are below, so choose the one where your buyers are and leave the other for later.

### How to add the Meta Pixel for Facebook and Instagram

These steps are from [Meta's setup page](https://developers.facebook.com/docs/meta-pixel/get-started), read in December 2026.

1. Open Events Manager, which you can reach from Ads Manager, and copy the Pixel base code.
2. Paste it between the head tags on every page you want to track. If your site runs on a platform such as Shopify or WordPress, look for a built-in Meta connection first, since that saves you from touching code.
3. Open one of your pages in a browser, then go back to Events Manager and look for an event called PageView.
   - If you don't see it, wait a few minutes and refresh. It can lag a little.

### How to add the LinkedIn Insight Tag

LinkedIn's [help page](https://www.linkedin.com/help/lms/answer/a418880) gives these steps. Its menus have more than one version, so if yours looks different, search for "Insight Tag" inside Campaign Manager. If you get stuck, our [LinkedIn Insight Tag guide](/blog/linkedin-insight-tag) goes into more detail.

1. Open your ad account in Campaign Manager.
2. Click **Measure** in the left menu, then **Signals manager**.
3. Click **Insight Tag**, then choose **I will install the tag myself**. You can also send it to a developer from here.
4. Copy the code and paste it into your site's footer, right before the end of the body tag.

It can take anywhere from a few minutes to 24 hours to show as active after someone visits. LinkedIn also asks you to keep the tag off pages that handle sensitive details, such as health or finances.

::note Cookie consent for retargeting tags
Privacy rules in many countries want you to get a visitor's permission before a tag like this runs. Set your cookie banner so the tag waits for a yes, mention it in your privacy policy, and ask a lawyer if you're unsure which rules apply to you.
::end

## Step 3: Build a Retargeting Audience

To build a retargeting audience, open your ad account, create an audience from website visitors and limit it to the page you chose in step 1. Give it a name you'll still understand in six months, such as "Price page, last 30 days".

Meta lets you keep someone in a website audience for [1 to 180 days](https://developers.facebook.com/docs/marketing-api/audiences/guides/website-custom-audiences). A shorter window gives you people who remember you better, but there are fewer of them. If your group turns out too small to use, make the window longer before you add more pages.

Then make a second audience of people who reached your thank-you page, and exclude it from the ad. That way, nobody gets an ad for something they bought yesterday. It's an easy step to forget, so you may want to do it right away.

You can also upload a customer list. You'll need to accept Meta's terms for it first, and the emails are [scrambled into a code (hashed)](https://developers.facebook.com/docs/marketing-api/audiences/guides/custom-audiences) before they're matched. Only include people who agreed to hear from you. Meta also blocks audiences that hint at someone's health or money situation, a rule in place since September 2025.

## Step 4: Write Your Social Media Retargeting Ads

A good retargeting ad picks up where the visitor left off and answers the worry that probably stopped them. They've already met you, so you can skip the introduction. Here are two examples you can adapt.

::copy Retargeting ad for people who looked at prices | facebook
Still deciding about [product]?

Most people ask us the same thing at this point: [common question].

[Honest answer in one or two sentences.]

You can see [a short demo, real examples or reviews] here before you choose.
::end

::copy Retargeting ad for people who read a guide | linkedin
If you read our guide to [topic], this may save you some time.

We turned it into a [checklist or template] you can fill in, using [short example] so you can see how it works.

It's free, and it takes about [time].
::end

If you'd like to run two versions, change one thing between them, such as the first line, so you can tell what made a difference.

## Step 5: Add UTM Tags and Set a Retargeting Budget

Before your retargeting ad goes live, add UTM tags to its link and choose a small daily budget. UTM tags are short labels at the end of a web address, and they let your website reports tell ad visits from ordinary ones.

Google Analytics counts a visit as [Paid Social](https://support.google.com/analytics/answer/9756891) when it comes from a social site and the medium (the UTM label for the kind of traffic) is something like cpc, ppc, retargeting or a word starting with "paid". If you leave the medium as "social", your ad visits get mixed in with your free posts.

::tool utm-builder | Free UTM link builder | Fills in source, medium and campaign, so ad clicks are counted in the right place

For the budget, set a daily amount you can afford to lose while you learn, and leave the ad alone for a week or two. Changing it every morning makes it hard to know what worked.

## Step 6: Measure the Cost per Order from Retargeting

To see whether retargeting pays off, divide what you spent by the orders that came from the ad. Clicks are nice to see, but the cost of each order tells you whether the ad makes you money.

Say you spent $150 and got 5 orders, so each one cost $30. If you make $70 on an order, that's a clear yes. If you make $20, the ad or the page needs work before you spend more.

Some of these people would have come back on their own, so the result can look better than it is. If you can, turn the ads off for two weeks and see whether orders really drop.

## How Free Posts Support Your Retargeting Ads

Regular free posts support your retargeting ads, because someone who sees an ad may check your profile before they decide. If your last post is months old, that can give them a small doubt. A light schedule of posts that answer the same worries as your ads is usually enough.

Capybaroar, our own scheduler, can help with those posts. It doesn't run ads or build audiences, so you'll do that part in Meta's or LinkedIn's ad tools. It does keep your profiles active from one place, with [a posting queue whose times you set once](/posting-queue), and Capybaroar's analytics show which posts people respond to. A post that did well for free is often a good candidate for your next ad.

::capy calendar | Schedule posts while your retargeting ads run | Plan the posts that sit behind your ads on Capybaroar's calendar, so anyone who checks you out finds something recent and useful. | /social-media-calendar | See the calendar

::product punchymango | Retargeting ads wear out quickly because the same people see them again and again, so it helps when something spots a tired ad and gets a new one ready.

## Conclusion

Social media retargeting shows ads to people who already know you, and it all starts with one tag on your website. If you do one thing today, add that tag and check that it records a visit. It's the easiest part to put off, and once it's in place your audience starts filling up by itself. When you're ready for the ad, you'll have someone to show it to.

If you'd like to see how ads and free posts work together, our guide to [building a social media funnel](/blog/social-media-funnel) is a good one to read next.

## FAQ

### Is retargeting the same as remarketing?
People use the two words for the same idea. Some say remarketing for reminder emails and retargeting for ads.

### How much should I spend on social media retargeting ads?
The Meta and LinkedIn help pages we read don't give a number that fits everyone. Pick an amount you'd be comfortable losing over two weeks, and grow it only if the cost per order works for you.

### Can retargeting ads feel creepy to people?
They can, if the same ad follows someone for weeks. A short window, a fresh version now and then, and leaving out recent buyers all help.
