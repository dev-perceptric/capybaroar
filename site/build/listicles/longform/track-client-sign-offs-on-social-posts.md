---
title: How to Keep Track of Client Sign-Offs on Social Posts
desc: How to track client sign-off on social posts: a record of who approved what and when, a sheet to copy, and messages to send when a client goes silent.
keyword: client sign-off on social posts
tags: agency, approvals, clients, workflow
kind: tutorial
product: libertino
cover: {"type": "analytics", "networks": ["x", "threads", "bluesky", "mastodon"], "mix": true}
publish: 2027-02-13T07:33:00Z
---
With a short record of every client sign-off on social posts, you can see in seconds whether a post is approved, and nobody has to search through a month of messages. That helps most at 8:55, when a post goes out at 9:00 and someone asks, "Did we ever get a yes on this one?"

A sign-off is your client saying that a post can go out as it is. You need to know four things about each one: which version they saw, who said yes, when, and whether anything changed afterward. We'll set up a place for that, then a routine that keeps it up to date.

::answer
Keep one list of posts with a status for each: draft, waiting, changes asked, or approved. For every approval, note the person, the date and the version they saw. If the post changes after that, it goes back to waiting.

- Ask for approvals in one place, on one day a week, with a reply date.
- Agree in writing who can approve, and what happens if nobody answers.
- A scheduler with approvals can hold a post back until someone says yes.
::end

## How to Set Client Approval Rules for Social Posts

Agree with your client on who can approve posts, how they say yes, how long they get and what happens if they don't answer. Sign-offs often get lost because of a rule nobody discussed, and it's easy to assume you both mean the same thing by "looks good". Ten minutes on these five questions is usually enough:

1. **Who can say yes?** Name one person, plus a stand-in for vacations. If two people must agree, decide whose word is final.
2. **What counts as a yes?** Pick one form, such as a click on **Approve** or a reply with the word "approved". A thumbs-up on a chat message is easy to misread.
3. **How long do they get?** Two or three working days suits most teams.
4. **What if there's no answer?** The post can wait, or an agreed backup post can take its place. Choose this now, while everyone is relaxed.
5. **What doesn't need approval?** Comment replies and small typo fixes are common exceptions.

Put the answers in your contract or your welcome email, so you both have them in writing. Here's wording you can adapt:

::copy Client approval rules for a welcome email
Hi [name],

Here's how approvals will work, so posts go out on time and nothing surprises you.

Every [day] we'll send you the posts for the week after. You or [stand-in] can approve them or ask for changes until [day and time].

If a post hasn't been approved by then, we'll hold it back and use one from our agreed list of backup posts.

If we change anything after you've approved it, we'll ask you again. We won't ask about [typos, comment replies].

Does that suit you?
::end

## Where to Track Client Sign-Offs: Email, Sheet or Scheduler

You can track client sign-offs in email, in a shared sheet or in a scheduler with approvals. Each one works for a certain number of clients, so it's fine to begin with the simplest that fits.

| Method | Works well for | Where it gets hard |
|---|---|---|
| Email or chat | One client, a few posts a month | You search old threads, and "yes" may refer to an earlier version |
| A shared sheet | Two to five clients, or posts you publish by hand | Someone has to update it each time |
| Approvals in your scheduler | Several clients, or posts every day | Everyone needs to work in the same tool |

Whichever you choose, it helps to use only one, because with two half-filled records you never know which is right.

## How to Make a Client Sign-Off Sheet for Social Posts

A client sign-off sheet has one row for each post, with its version, reply date, status and the person who decided. It takes about 15 minutes to make, and it's a good place to begin even if you move to a tool later. You can copy these columns into Google Sheets or Excel. The rows are examples.

::code sign-offs.csv
post_id,client,post,channel,publish_date,version,sent_on,reply_by,status,decided_by,decided_on,notes
HB-041,Harbor Bikes,Spring service offer,Instagram,2027-03-09,2,2027-03-02,2027-03-04,Approved,Maya,2027-03-03,
HB-042,Harbor Bikes,Meet the mechanics,LinkedIn,2027-03-10,1,2027-03-02,2027-03-04,Changes asked,Maya,2027-03-03,Use Sam's new job title
HB-043,Harbor Bikes,Lights before clocks change,Facebook,2027-03-11,1,2027-03-02,2027-03-04,Waiting,,,
::end

Three of those columns do most of the work:

- **version** goes up by one whenever the text or the picture changes. An approval belongs to the version it was given for, so if you're on version 3 and the yes was for version 2, you still need a yes.
- **reply_by** lets you sort the list by what's urgent.
- **status** uses only four words: Draft, Waiting, Changes asked and Approved. With more words, people have to stop and think about which one fits.

Try coloring the Waiting rows whose reply date has passed. That way your Monday check is a glance down one column.

## How to Get Client Sign-Off in a Social Media Scheduler

A scheduler with approvals holds each post back until your client says yes. A sheet can tell you that a post isn't approved, but it can't stop that post from going out. In Capybaroar, our own tool, approvals are part of the Pro and Agency plans. Here's how to set them up:

1. Open **Settings**, then **Brands**, and switch on **Posts need approval** for the client.
2. Invite your client under **Settings**, **Members** with the **Client** role. They can see the calendar and approve or reject posts for their own brand, and they don't use up a seat.
   - If they'd prefer not to have a login, choose **Make a review link** in the brand's menu and send them that.
3. Have an editor write and schedule the posts. Each one waits as **In review**, and nothing goes out until someone approves it.
4. When a client presses **Reject**, they're asked what should change. The post goes back to a draft and its author gets an email with the reason.

::note Who skips approval and who can approve
Only posts from people with the **Editor** role wait for approval. Posts by owners and admins skip the step, so have an editor schedule anything the client needs to see. And anyone who has the review link can approve with it. If you need to know exactly which person said yes, give each of them their own Client login.
::end

::capy approvals | Client approval before a post goes out | Posts wait in review until your client approves them, and a rejected post comes back to you with the reason. | /post-approval | See approvals

On the Capybaroar calendar, posts in review are violet and approved ones are yellow, so one look at the week tells you what's still open. If an editor changes a post after it was approved, it goes back to review, so you don't need a column for versions. There's more in [how to build an approval workflow](/blog/social-media-approval-workflow-how-to-set-one-up).

## How to Get Clients to Approve Social Posts on Time

Clients find it easier to approve posts on time when you send one small batch on the same day each week, because they can plan ten minutes for it. Five to seven posts at a time is comfortable for most people. If you send twenty, the message tends to get saved for later, and later may not come.

Busy clients rarely mean to hold you up. Usually the request landed at a bad moment, or it wasn't clear what you wanted from them.

When the reply date is close, a short nudge is enough:

::copy Approval reminder for a client
Hi [name],

[Number] posts are still waiting for your okay, and the first is planned for [day]: [link]

If you only have a minute, please look at the one about [topic], since that date can't move. The others can wait until [day].
::end

::copy Message for a missed approval date
Hi [name],

I haven't heard back about the post for [day], so I've held it and we'll run [backup post] in its place, as we agreed.

It's still ready whenever you'd like it. Shall I move it to [new day]?
::end

That second message works because you agreed on the rule at the start, so nobody is surprised by it.

Once a month, look back over your list for five minutes. If most changes are about tone, the client's voice needs a better description. If most delays come from one person, ask whether someone else could approve the everyday posts.

::product libertino | Posts are only part of what clients sign off on, so if you also collect a yes for designs, videos or whole campaigns, it's nice to keep all of it in one client portal.

## Conclusion

To keep track of client sign-off on social posts, use one list that shows who approved each version and when, and ask again if anything changes. You don't need to go back and record the past. Put next week's posts in the sheet or in the [calendar](/social-media-calendar), send them today, and note each answer as it comes in. By this time next week you'll have a clean record, and you can enjoy your coffee at 8:55.

## FAQ

### How long should I keep a record of client approvals?
Keep it for as long as you work with the client and for some months after, in case a question comes up later. If the client is in a regulated field such as finance or health, ask them what their own rules say.

### Can clients approve social posts without making an account?
Yes, with a Capybaroar review link they can read each post and approve or reject it in the browser. The link works for anyone who has it, so share it with care.

### What if a client approved a post and then says they didn't?
Send them the record in a friendly way, with the date and the version. Then offer to change the post where the network allows it, since the relationship usually matters more than being right.
