---
title: How to Send Client Approval Requests for Social Media Posts
desc: How to send client approval requests as soon as a post is ready: set them up without tags, choose a client login or a review link, and copy the reminders.
keyword: client approval requests
tags: approvals, agency, client management, capybaroar
kind: tutorial
product: libertino
cover: {"type": "team"}
publish: 2027-02-05T17:29:00Z
---
Client approval requests can go out the moment a post is finished, without you writing "could you take a look?" for the third time today. Setting them up takes one switch and one decision about how your client signs off, plus a couple of polite messages for the days they forget.

Some teams look for this as a tag: mark a post "for review", and a rule emails the client. Capybaroar, our own scheduler, has no post tags or rules like that. It uses the moment your editor presses **Schedule** as the signal, so there's no tag for anyone to forget.

::answer
Switch on **Posts need approval** for the client's brand in Capybaroar. When an editor schedules a post for that brand, it goes to **In review** and the client gets an email, if you've invited them with the **Client** role. If they use a review link without an account, you send them the link yourself.

- Approvals are part of [Pro and Agency](/pricing), from $49 a month. Clients don't take a seat.
- Posts written by owners and admins skip review, so write as an editor.
::end

## How Client Approval Requests Work in Capybaroar

In Capybaroar, a client approval request starts when an editor schedules a post, and the client's answer moves the post on. If you've used tags for this in another tool, here's how each one carries over:

| The tag you had in mind | What does the job in Capybaroar |
|---|---|
| "Still writing" | Save it as a draft. Nobody is asked |
| "Internal check" | Keep it as a draft and put it in a campaign with that name, so your lead can filter for it |
| "Ready for client" | An editor presses **Schedule**. The post turns violet and the request goes out |
| "Changes needed" | The client presses **Reject** and writes what to change. The writer gets an email |
| "Approved" | The client presses **Approve**. The post is booked for its time |

Because your client's click does the moving, you won't have to read "looks good!" in an email and then go and change a label.

## How to Set Up Approval Requests for a Client

To set up approval requests, switch on **Posts need approval** for the client's brand and then add the client as an approver. It takes about ten minutes, and you'll need to be an owner or admin.

1. Make sure the client has their own brand, with their channels in it. If everything's in one brand, approvals would switch on for all of it.
2. Open **Settings**, then **Brands**, and switch on **Posts need approval** in the client's row.
3. Open **Settings**, then **Members**, and check that everyone who writes for this client has the **Editor** role.
4. Add your client, with one of the two options in the next section.
5. Have an editor schedule one test post for next week, and watch it turn violet on the calendar.

::note If you're the owner and write the posts yourself
Many small agencies are one person, and that person is the owner. Owner posts skip approval, so your client would never be asked. A practical way around it is to invite a second email address of your own as an **Editor** and write this client's posts from there. Pro and Agency have unlimited seats, so it doesn't cost extra.
::end

## Client Login vs Review Link for Approvals

With a client login, Capybaroar emails the client about each post, and with a review link, you send the request yourself. Both let the client approve or reject, so think about the person you're asking before you choose.

| | Client login | Review link |
|---|---|---|
| Needs an account | Yes, and it's free for them | No |
| Gets an email for each post | Yes | No, you send the link |
| What they see | Their brand's whole calendar, including drafts | Only the posts waiting for approval |
| Who can use it | The person you invited | Anyone who has the link |
| Best for | Someone who approves every week | A busy owner who hates passwords |

**For a login:** in **Members**, press **Invite**, type their email, choose **Client**, tick their brand and press **Invite**. They have 7 days to accept.

**For a link:** in **Brands**, open the menu in the client's row, press **Make a review link**, then **Copy review link**. There's one link for each brand, and it keeps working, so your client can bookmark it. If it ends up with the wrong people, press **Turn off review link** and make a new one.

::capy approvals | Clients approve posts without an account | They open one link, see each post the way it'll look on every network, and press Approve or Reject. | /post-approval | See client approvals

## Approval Request Email Templates for Clients

A good approval request says how many posts there are, when the first goes out, and how long it'll take. With a review link, your own message is the request, so it's worth getting right. Try sending a week at a time, because four posts feel like a two-minute job, and twenty feel like homework.

::copy First approval request to a client
Hi [name],

[Number] posts for next week are ready for you: [review link]

It should take about [number] minutes. Press Approve if you're happy, or Reject and tell us what to change. There's no login.

The first one goes out on [day] at [time], so an answer by [day] would be great.
::end

::copy Approval reminder for a client
Hi [name],

A quick nudge about the posts for next week. [Number] are still waiting, and the first is planned for [day].

If you only have a minute, look at the one about [topic], since that has [the new price / a customer's name] in it. The link again: [review link]
::end

::copy Message when an approval is almost too late
Hi [name],

The post for [today / tomorrow] is still waiting for your okay, so it won't go out unless we hear from you.

I'll move it to [new day] for now, so there's no rush. If [colleague] could approve while you're away, tell me and I'll set them up.
::end

After you send that last message, drag the post to the new day on your calendar. If an old post is approved after its time has passed, it goes out right then, which might be eleven at night.

## How to Avoid Slow Client Approvals

You can avoid many slow client approvals by agreeing on a few rules before the first post. Delays often come from things nobody talked about, so one short chat at the start helps.

::checklist Approval rules to agree on with each client
- Who approves, and who steps in when they're on vacation
- How many working days they need
- What they're checking: facts and prices, or every word
- What you'll do if a date passes without an answer
- Which posts don't need approval, if any
::end

Agreeing on what they're checking can speed things up a lot. "Please check the prices and names, and leave the style to us" gives a client permission to be quick. You'll find more on this in our guide to [setting up a social media approval workflow](/blog/social-media-approval-workflow-how-to-set-one-up).

## How to Send Approval Updates to Your Project Tool

You can send approval updates to a project board with webhooks, which are small messages Capybaroar sends to a web address of your choice. You'll need someone who's comfortable with code, or an automation tool that can receive them.

1. Open **Settings**, then **API and MCP**, and press **Add webhook**.
2. Paste the address your tool gives you.
3. Tick **A post waits for approval**, **A post was approved** and **A post was sent back**.
4. Copy the secret, which is shown once, and press **Send a test**.

When a post is sent back, the message includes the client's comment, so it can turn up as a task for the writer.

::product libertino | Approvals are one of many things a client waits for or has to answer, and they're easier to follow when the rest of the project is in one place too.

## Conclusion

Client approval requests are easier for everyone when scheduling a post is all it takes to send one, or when a short message comes with the review link. Before you bring a client in, make a review link for your own brand and open it on your phone. Approve one post and reject another. You'll know exactly what your client is about to see, and you'll be able to say "it takes ten seconds" because you've watched it happen.

## FAQ

### Can I request client approval on some posts and not others?
The switch covers a whole brand. If a post doesn't need the client, an owner or admin can schedule it, since theirs go straight through.

### Does the client see what the post will look like before approving?
Yes. Each post comes with a preview for every network it's going to, so they judge the finished thing.

### Can the client edit a post during approval?
No. They approve it, or reject it with a note, and your team makes the change. That way there's only one version.

### Is there a record of who approved each post?
Yes. Each post shows the decision, who made it and when. If it came through the link, it says **Review link**, so use logins when you need a person's name on it. We cover this more fully in [keeping track of client sign-offs](/blog/track-client-sign-offs-on-social-posts).
