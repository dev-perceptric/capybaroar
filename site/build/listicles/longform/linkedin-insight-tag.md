---
title: What Is the LinkedIn Insight Tag and How to Use It
desc: The LinkedIn Insight Tag connects your website to your LinkedIn ads. See what it does, how to install and check it, and when you can skip it.
keyword: linkedin insight tag
tags: linkedin, linkedin ads, tracking, analytics
kind: definition
product: omniscient
cover: {"type": "define", "subject": "linkedin"}
publish: 2027-03-13T21:42:00Z
---
The LinkedIn Insight Tag is how you find out whether your ads on LinkedIn led to anything on your website. If you're running ads or about to start, it's worth adding before you spend much, because it can only report on visits that happen after it's in place.

You don't need to know how to code. There's one piece of text to copy into your site, and if that makes you nervous, there's a message further down that you can send to whoever looks after your website.

::answer
The LinkedIn Insight Tag is a small piece of code you add to every page of your website. It tells your LinkedIn ad account when people from LinkedIn visit or take an action there, so you can measure your ads and show new ones to past visitors.

- You find it in Campaign Manager, LinkedIn's tool for ads.
- It goes near the bottom of every page, in your site's shared footer.
- If you don't plan to run LinkedIn ads, you can usually skip it.
::end

## What Does the LinkedIn Insight Tag Do?

The LinkedIn Insight Tag shows you what people do on your website after they click your ad. Without it, LinkedIn knows about the click and nothing about what came next.

The main use is measuring results. You choose an action that matters, such as a form sent or a demo booked, and count it as a conversion (the thing you wanted people to do). Then you can see which ad led to it.

You can also build an audience from people who visited certain pages and show them a different ad later, which is called retargeting. And LinkedIn can tell you what kinds of professionals come to your site, shown as groups such as industries or job functions.

Say you sell booking software to dental clinics and run two ads that get 40 clicks each. They look equal until the tag shows that every form came from the ad about missed appointments. Now you know which one deserves the budget.

## Do You Need the Insight Tag Without LinkedIn Ads?

You can usually skip the Insight Tag if you don't run LinkedIn ads, because it belongs to the ads side of LinkedIn. For normal posts, tracking links and your Page analytics will answer most of your questions.

| You want to know | Use this |
|---|---|
| Whether ads lead to sign-ups or sales | Insight Tag |
| Which visitors to show another ad | Insight Tag |
| How many people came from one normal post | A link with UTM tags, read in your website analytics |
| Who visits your company Page | The Visitors tab in Page analytics |

UTM tags are short labels at the end of a link that tell your website analytics where a visitor came from. [Our free UTM builder](/tools/utm-builder) writes them for you.

## How to Install the LinkedIn Insight Tag

To install the LinkedIn Insight Tag, copy its code from Campaign Manager and paste it into your website's footer. You'll need an ad account in Campaign Manager and a way to edit your website. These steps come from [LinkedIn's install page](https://www.linkedin.com/help/lms/answer/a418880).

1. Open your ad account in Campaign Manager.
2. Click **Measure** in the left menu, then **Signals manager**.
3. Click **Insight Tag**, then open the **I will install the tag myself** menu.
   - You can also choose to send it to a developer, or to use a tag manager if your site has one.
4. Copy the code.
5. Paste it into the footer that all your pages share, right before the closing `</body>` tag.
6. Save, then visit your own website once so the tag has something to report.

At the time of writing, LinkedIn's help pages don't all use the same menu names. If you don't see **Measure**, look for **Analyze** and then the Insight Tag.

Most website builders have a box for this in their settings, often called custom code or footer code. Try that before you edit the theme by hand, because a theme update can wipe out your changes. And if someone else runs your site, you can send them this:

::copy Message asking a web developer to add the tag
Hi [name],

Could you add the LinkedIn Insight Tag to our website, please? The code is below, with a few notes:

- It goes in the global footer, just before the closing body tag, so it loads on every page.
- Please keep the quotation marks straight. Curly ones break it.
- Leave it off any page where people enter health, financial or other sensitive details: [list those pages, or write "none that I know of"].
- We have a cookie banner, so please make sure the tag respects people's choices: [yes / not sure, can we check?]

Once it's live, tell me and I'll check that it shows as Active in Campaign Manager.

[Paste the code]

Thank you!
::end

## How to Check If the LinkedIn Insight Tag Is Working

To check the LinkedIn Insight Tag, go back to the same screen in Campaign Manager and look at its status. The tag shows as **Unverified** at first and changes to **Active** once LinkedIn has seen a visit. That can take from a few minutes to 24 hours, so don't worry if nothing happens straight away.

If it still says Unverified the next day, these are the usual places to look:

- The code was pasted on one page only, so other visits aren't counted.
- The quotation marks turned curly on the way, which often happens when code passes through an email or a document.
- A cookie banner is holding the tag back until a visitor agrees, and nobody has agreed yet.
- Your site is showing visitors an older saved copy of its pages. Clearing its cache usually fixes that.

## Insight Tag Privacy and Cookie Consent

The Insight Tag collects information about your visitors, so where you put it and whether they've agreed to it both matter. [LinkedIn asks you](https://www.linkedin.com/help/lms/answer/a418880) to keep it off pages that collect or handle sensitive data, such as health or financial details. If you run a clinic, that would include your booking and patient forms.

In many places you also need visitors' consent before you track them. The rules depend on where they live, so please check with whoever handles privacy for your company before you switch the tag on.

## How to Test LinkedIn Ad Ideas With Normal Posts

Normal LinkedIn posts are a cheap way to test a message before you pay to promote it. You can publish two versions, see which one people respond to, and put your budget behind that one.

Capybaroar, our own tool, helps with that side: it schedules posts to your LinkedIn Page and shows how each one did. Capybaroar doesn't run ads or manage the Insight Tag, so that part stays in Campaign Manager. Our [LinkedIn advertising guide](/blog/linkedin-advertising-strategy) explains how to plan the ads themselves.

::capy analytics | See which LinkedIn posts could become ads | Capybaroar shows which of your LinkedIn Page posts got the most clicks and engagement, so you can choose your next ad from something people already liked. | /social-media-analytics | See analytics

::product omniscient | Once the tag shows that ads bring in enquiries, you'll want one place to keep those people and follow up with each of them.

## Conclusion

The LinkedIn Insight Tag is worth adding before you spend much on ads, because it shows which ones lead to results on your website.

To get it live this week, copy the code from Campaign Manager, or send the message above to your developer, and set a reminder to check the status the next day. If you're not running ads yet, start with tagged links on your normal posts and come back when you are. The tag will keep answering questions for as long as you advertise, so the setup is worth an hour of your week.

## FAQ

### Does the LinkedIn Insight Tag slow down my website?
It's one more script for the page to load, so there's a small cost, as with any tracking code. Placing it at the end of the page lets your content load first.

### Can the LinkedIn Insight Tag show the names of my visitors?
No, LinkedIn presents website visitors as groups, such as job functions or industries.

### Can I add the LinkedIn Insight Tag with Google Tag Manager?
LinkedIn offers a tag manager option on the same screen where you copy the code. If your site already uses one, that's usually the tidier way.
