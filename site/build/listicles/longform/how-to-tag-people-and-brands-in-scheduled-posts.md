---
title: How to Tag People and Brands in Scheduled Posts
desc: Can you tag people in scheduled posts? See which tags work on Instagram, LinkedIn, X and more, which ones to add by hand, and how to check each name.
keyword: tag people in scheduled posts
tags: tagging, mentions, scheduling, instagram, linkedin
kind: guide
product: arrowsterr
cover: {"type": "team", "network": "linkedin"}
publish: 2027-03-06T14:03:00Z
---
You can tag people in scheduled posts, and brands too, and have those tags work when the post goes live. It takes a little care, because some tags arrive as links and others arrive as plain text.

It mostly depends on the network, and LinkedIn is the one that surprises people. Here's how each network behaves, and a small routine that keeps your tags working.

::answer
To tag someone in a scheduled post, type their exact @username in the text. That works for X posts and Instagram captions. On LinkedIn, a typed @name can show up as plain text, because the tag only links when your tool lets you pick the person's account.

- Photo tags and Instagram collaborators are separate features. Many people add those in the app after the post is live.
- Open the post once it's out, and check that each name is a link.
::end

## Can You Tag People in Scheduled Posts?

Yes, you can mention people in scheduled X posts and Instagram captions by typing their @username, while LinkedIn tags, photo tags and collaborators depend on your scheduling tool. People say "tag" for all of these, so here's how each one works:

| What you want | What it does | In a scheduled post |
|---|---|---|
| Mention | Puts a linked @name in your text | Works on X and in Instagram captions. On LinkedIn it depends on the tool |
| Photo tag | Attaches a name to a spot in the picture | Only if your tool has it. Otherwise, add it in the app |
| Collaborator | Shows one Instagram post on both profiles | Instagram lets tools invite up to 3. Otherwise, invite them in the app |

[Capybaroar](/social-media-scheduler) is our own scheduler, and it covers the first row. The **Mention** button puts an @ at your cursor and you type the handle. It doesn't add photo tags or invite collaborators, so those two stay a job for the Instagram app.

## Can You Tag People in Scheduled Instagram Posts?

Yes, a scheduled Instagram caption can hold up to 20 @mentions when it's sent by a scheduling tool, along with 2,200 characters. [Instagram's documentation](https://developers.facebook.com/docs/instagram-platform/instagram-graph-api/reference/ig-user/media/) says that going over those limits returns an error, which means the post won't go out at all. Twenty sounds like plenty until you're thanking everyone at an event, so count them if you're writing a long thank-you.

Photo tags need a position as well as a name, because the tag sits on a certain part of the picture. That's why a scheduler needs a special screen for them, and why typing the handle in the caption won't create one.

If you'd like the post to appear on the other person's profile too, you want a collaborator. We explain that in [how to add a collaborator on Instagram](/blog/add-collaborator-on-instagram).

## How to Tag People and Companies in Scheduled LinkedIn Posts

On LinkedIn, a typed @name in a scheduled post can show up as plain text, because a real tag has to be connected to the person's account. LinkedIn stores a tag as a hidden ID for that person or company. [Its developer guide](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/little-text-format?view=li-lms-2026-10) also says the text of the tag has to match the account's name exactly, capital letters included, or it shows as plain text. So when a tool only sends the letters "@Fernway Bakery", LinkedIn sees some letters and no link.

You have two good ways around it:

1. **Schedule that post on LinkedIn itself.** Its own scheduler uses the normal post box, where you can choose the real account while you write. Our guide to [scheduling LinkedIn posts](/blog/how-to-schedule-linkedin-posts) has the steps.
2. **Schedule it in your tool and add the tag afterwards.** Write the company's name without the @, so the post reads well either way. When it's live, open it on LinkedIn, edit the text and pick the account.

In Capybaroar, the @ you type for LinkedIn goes out as text, so the second way is the one to use. It takes a minute, and it's worth it when the person you're naming matters to you.

::note Forgotten tags in a scheduled LinkedIn Page post
LinkedIn's help says the content of a [scheduled Page post](https://www.linkedin.com/help/linkedin/answer/a548192) can't be edited. If you forgot a tag, you'll need to delete the scheduled post and make a new one, so it's nicer to check the names before you book it.
::end

## How to Tag People in Scheduled X, Mastodon and Bluesky Posts

X, Mastodon and Bluesky all need the person's exact handle, and each one has a detail to watch.

**X** turns @username into a link when the @ is at the start or comes after a space. With longer posts, it helps to know that [X's help page](https://help.x.com/en/using-x/mentions-and-replies) says a mention placed after the first 280 characters doesn't notify the account. If you have Premium and write long, put the names near the top. On a normal post, every mention you type counts toward your 280 characters.

**Mastodon** has people on many servers, so use the full handle, server included. Only the username part counts toward your character limit.

**Bluesky** needs the full handle too. Capybaroar sends Bluesky handles as plain text for now, so if you want the other person to get a notification, post that one in the Bluesky app.

For Threads, Facebook, TikTok, YouTube and Pinterest, we couldn't find a clear official rule about handles sent by scheduling tools. Try one, look at the live post, and you'll know how it behaves for your account.

## How to Tag the Right Accounts in Scheduled Posts

To tag the right accounts every time, keep a list of handles and check each tag once the post is live. Say you run a small music venue and you announce three bands a week. Looking up each handle every time gets old fast, and one wrong letter tags a stranger, so a small list saves you from both.

1. **Keep a handle list.** Copy each handle from the person's profile, because names that look right often have an extra dot or number.
2. **Ask first when it's personal.** A band expects to be tagged. A customer in the background of your photo may not.
3. **Give each network its own version.** The same venue can be @bluedoor on X and @thebluedoorlive on Instagram. In Capybaroar, the **Text for** menu gives one channel its own text, so each handle goes to the right place.
4. **Schedule for a time when you're around,** so you can check the tags and answer if they reply.
5. **Look at the live post.** Click each name. If it opens the right profile, you're done.

Here's a layout for the list. You can paste it into any spreadsheet:

::code Handle list for tagging (handle-list.csv)
Name,Instagram,X,LinkedIn page,OK to tag?,Notes
Blue Door Band,@bluedoorband,@bluedoorband,https://www.linkedin.com/company/example,Yes,Ask before using live photos
::end

And a message for the times you'd like to ask:

::copy Message to ask someone before you tag them
Hi [name], we're posting about [what the post is about] on [day], and we'd love to tag you.

Here's the photo and the text: [link or draft]

Is [@handle] the right account? And is there anything you'd like us to change before it goes up?
::end

::capy composer | Use the right handle on every network | Write the post once, then give Instagram, X and LinkedIn their own text, so each one carries the name people use there. | /social-media-scheduler | See the post editor

## How to Tag a Brand in a Sponsored Post

In a sponsored post, tag the brand and also say clearly that it's an ad, because a tag by itself doesn't tell people that you were paid or got something for free. In the US, the [FTC's guidance](https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking) says that tagging a brand is an endorsement but isn't a disclosure, so you still need clear words such as "Ad" near the start.

Some networks have a setting for this as well. In Capybaroar you'll find **Paid partnership** for X and **Promotional content** for TikTok. The FTC says those built-in labels aren't enough alone, so use both the setting and your own words. Rules differ by country, so it's a good idea to look up yours.

## When Should You Not Tag Someone in a Post?

It's best not to tag someone who has nothing to do with your post. Tags feel friendly when the person is part of the story, and they feel like spam when someone is tagged only to get their attention. X goes further and [doesn't allow automated, unsolicited mentions](https://help.x.com/en/rules-and-policies/x-automation), so please don't use a scheduler for that.

It also helps to leave out handles of accounts you haven't looked at lately. People change names, and an old handle can end up belonging to someone else.

::checklist Before you schedule a post with tags
- Each handle was copied from the profile, and it's the right network's version
- The people in it are part of the story, and they'd be happy to be named
- Instagram captions have 20 mentions or fewer
- On X, the names are inside the first 280 characters
- LinkedIn names still read well as plain text
- Paid or gifted posts say so near the start
::end

::product arrowsterr | People you tag may look you up, and this shows what Google and AI assistants tell them about you when they do.

## Conclusion

Tagging people in scheduled posts mostly takes an exact handle and a quick look at the live post, with some extra care on LinkedIn.

To try it, pick a post you already have planned, one that mentions a supplier, a customer or a friend's business. Add their handle, schedule it for a time when you're at your desk, and click the name once it's live. After you've done that on each network you use, you'll know how tags behave for your account, and the other person will probably be glad you thought of them.

## FAQ

### Do people get notified when a scheduled post tags them?
If the name became a real link, networks usually treat it like any other mention. On X, that only holds for names within the first 280 characters.

### Can I tag someone in a scheduled Instagram Story?
In the app, Instagram's help page says you can mention up to 20 people in each photo or video of a Story. Through scheduling tools it varies, and Capybaroar sends a Story without mention stickers.

### Can I tag people in the first comment of a scheduled post?
You can type handles there. The first comment is posted right after your main post, and it's a nice place for credits that would make the caption long.

### Does tagging a big brand get me more reach?
None of the network pages we read promise that. The best result usually comes when the brand is truly part of your post and decides to share it.
