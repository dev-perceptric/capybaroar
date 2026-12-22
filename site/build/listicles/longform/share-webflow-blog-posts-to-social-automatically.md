---
title: How to Share New Webflow Blog Posts to Social Media Automatically
desc: How to share Webflow blog posts to social media: turn on your blog's RSS feed, connect it to a tool, and each new article becomes a post. With templates.
keyword: share webflow blog posts to social media
tags: webflow, rss, blogging, automation
kind: tutorial
product: arrowsterr
cover: {"type": "repurpose", "from": "text", "bg": "yolk"}
publish: 2027-02-18T10:46:00Z
---
You can share Webflow blog posts to social media without copying a single link by hand. Once this is set up, you'll publish an article in Webflow and a post about it will appear on your social calendar, usually within the hour. You need two things: the feed Webflow can make for your blog, and a tool that reads it.

The whole setup takes about 15 minutes, most of it in one settings screen in Webflow. You don't need any code, and you only do it once.

::answer
In Webflow, open the settings of your blog's Collection page, turn on **Enable RSS 2.0 feed**, fill in the fields and publish your site. Copy the feed's address. Paste it into a social media tool that reads RSS feeds, choose your channels, and write a template such as "New on the blog: {title} {link}".

- Choose drafts for the first week, so you can read each post before it goes out.
- This works for channels that take text and a link, such as LinkedIn, Facebook, X, Threads and Bluesky.
- Instagram, TikTok and Pinterest need a picture or video, so plan those by hand.
::end

## How to Turn on the RSS Feed in Webflow

You turn on a Webflow RSS feed in the settings of your blog's Collection page. RSS is an old and simple idea: your site keeps a small file with your newest articles in it, and other tools check that file for something new. Webflow can make one for each CMS Collection, which is its name for a set of similar pages like blog posts.

These steps come from [Webflow's help center](https://help.webflow.com/hc/en-us/articles/33961360200723-Set-up-an-RSS-feed), as we read it in December 2026.

1. Open the **Pages** panel and hover over your blog's Collection page. Click the **settings cog** beside it.
2. Scroll down to **RSS Feed Settings** and switch on **Enable RSS 2.0 feed**.
3. Fill in a title and a description for the feed. Your blog's name and one line about it are enough.
4. Match the feed's fields to your own. The next section shows which ones matter most.
5. Click **Save**, then publish your site. The feed only changes after you publish, and that's an easy step to miss.
6. Go back to the same settings and copy the feed address.
   - If you haven't connected your own domain yet, the address shows a placeholder. Swap that part for your site's real domain.

To check it, paste the address into your browser. You should see a page of plain text with your article titles in it. It looks messy, and that's exactly right.

## Which Webflow RSS Fields to Use for Social Posts

The feed fields that matter most for social posts are the title, the description and the publication date. Your posts will be built from them, so a little care here pays off with every article.

| Feed field | What to connect it to | Why it matters for your posts |
|---|---|---|
| Item title | The article's name | It becomes `{title}`, usually the first thing people read |
| Item description | A short summary field | It becomes `{summary}`. One or two sentences is ideal |
| Publication date | The article's publish date | It helps tools tell what's new |

If your blog has no summary field, it's worth adding one to the Collection. Try writing it as if you were telling a friend why the article is useful: "Three checks that stop your sourdough from going flat." You can use the same sentence on your blog page.

## How to Connect a Webflow RSS Feed to Social Media

To connect the feed to social media, paste its address into a tool that reads RSS and choose the channels that should get your posts. We'll show this in Capybaroar, because it's our tool and feeds are on every plan. Other services can read the same address. Webflow names Zapier and Mailchimp as examples, so if you already use one of those, start there.

1. Open **Channels**, then the **Feeds** tab, and click **Add feed**.
2. Paste the address under **Feed URL**.
3. Choose the channels. You'll only see the ones that can post text with a link.
4. Write the template, up to 1,000 characters.
5. Under **New items**, choose **Drafts** for now, and press **Add feed**.

Your newest article becomes a draft right away, so you can see what the template makes. The older ones count as already shared, which means a blog with 200 articles won't bury your followers. From then on, Capybaroar checks every 30 minutes and adds up to three new items at a time.

::capy week | Publish in Webflow, see it on your calendar | Each new article becomes a draft or takes the next open slot, and its short link counts the clicks. | /social-media-automation | See RSS feeds

## Social Media Post Templates for Webflow Blog Posts

The most basic template for a new blog post is `{title} {link}`, and a few extra words make it sound much more like a person wrote it. Here are four to try:

::code Post templates for new blog articles
New on the blog: {title} {link}

{summary} We wrote it all down here: {link}

A question we get a lot, answered: {title} {link}

Fresh from the workshop: {title}. {summary} {link}
::end

The same template is used for every article, so avoid words that only fit some of them. "Our new guide" sounds strange above a post about your holiday hours. If you write very different kinds of articles in two Collections, give each its own feed and its own template.

Capybaroar shortens the summary first, and then the title, when the text is too long for one of your channels. If you post to X or Bluesky, where the limits are 280 and 300 characters, a short summary field saves you from cut-off sentences.

## When to Post New Webflow Articles Automatically

You can let new Webflow articles post automatically once three drafts in a row needed no changes. Until then, usually for the first week or two, it helps to open each draft before it goes out. Read the title on its own, and click the link to check that it goes to the live page. It's also a good moment to add a sentence of your own.

When you're ready, press **Edit** on the feed and switch **New items** to **Add to queue**. New articles then take the next free time in your [posting queue](/posting-queue).

Some people prefer to stay on drafts forever, and that's a sensible choice too.

## Webflow RSS Feed Not Working: Common Fixes

When a Webflow RSS feed doesn't work, it's often because the wrong address was pasted or the site wasn't published after a change. Find what you see in the first column:

| What you see | What's usually wrong | What to do |
|---|---|---|
| "That address isn't an RSS or Atom feed" | You pasted the blog page's address | Copy the address from Webflow's RSS settings |
| The feed is empty | The site wasn't published after the switch, or no article is live yet | Publish the site, then add the feed again |
| A new article doesn't show up | The site hasn't been published since, or the 30-minute check hasn't come around yet | Publish, wait an hour, then look at when the feed was last read |
| The summary is missing | The description field in the feed isn't connected | Fix the field in Webflow and publish |
| The post goes to the wrong page | The placeholder domain is still in the address | Replace it with your own domain and add the feed again |

## How Many Social Posts to Share for Each Blog Post

The articles you're proud of deserve two or three more posts after the automatic one, each about one idea from the text. An automatic post tells people the article exists, which is useful, but it's usually over in a day.

A simple plan could look like this:

- **Day 1:** the automatic post with the link.
- **Day 4:** one tip from the article, written out in full, with a picture for Instagram.
- **Day 12:** a question the article answers, so people can join in.
- **After 8 weeks:** the best of those posts again, if it still holds up. We explain how in [recycling your best posts](/blog/evergreen-content-queues-how-to-recycle-your-best-posts).

If you'd like help finding those ideas, see [turning one blog post into 20 social posts](/blog/how-to-use-ai-to-repurpose-one-blog-post-into-20-social-posts). For bigger setups, a developer can use [Webflow's webhooks](https://developers.webflow.com/data/docs/working-with-webhooks), which send a signal when a CMS item is published, together with [our API](/api).

::product arrowsterr | Social posts give a new article its first readers, while a page that ranks on Google or shows up in AI answers keeps finding new ones long after that.

## Conclusion

To share Webflow blog posts to social media, you turn on the RSS feed once, connect it to a tool, and let each new article become a post. A good way to test it is to pick a short article you've been meaning to put up, publish it, and watch your calendar for the draft. It's a nice little moment when it appears by itself. From there, you can keep your energy for the writing.

## FAQ

### Can Webflow post to social media without another tool?
The help page we used describes the feed and names other services that read it. So plan on a second tool that turns the feed into posts.

### Will my old Webflow blog posts be shared too?
In Capybaroar, only the newest one is when you add the feed. If you'd like to bring back older articles, schedule those by hand and give each a fresh first line.

### Can I pause the feed while I redesign my Webflow site?
Yes. Turn off the **Active** switch beside the feed. When you turn it on again, articles from the break are posted up to three at a time, so set it to drafts first if you changed a lot.

### Do automatic posts include my blog post's cover image?
A feed post is text with a link. If you want a large picture, open the draft and add the image before you schedule it.
