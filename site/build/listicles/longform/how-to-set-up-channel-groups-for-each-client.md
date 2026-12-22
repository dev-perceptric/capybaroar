---
title: How to Set Up Channel Groups for Each Client
desc: Save each client's channels as groups and pick them in one click. Learn which groups are worth making, how to name them, and what to do when a client changes.
keyword: channel groups
tags: channel groups, agency, capybaroar, scheduling
kind: tutorial
product: libertino
cover: {"type": "team", "bg": "yolk"}
heroAlt: A post moving from its writer to two teammates who approved it
publish: 2027-02-01T15:37:00Z
---
Ticking the same six channels for the same client, post after post, is a chore you can be done with in about a minute. A channel group remembers the set for you, so next time you pick one name and every box is ticked.

Making a group takes seconds. Deciding which ones to make deserves a little more thought, so we'll do the steps first and then look at the sets that save real time.

::answer
In Capybaroar, open a new post, tick two or more channels in **Channels**, press **Save as group**, give it a name and press **Save**. To use it, open the **Group** menu in any post and choose it. A group can hold channels from one brand, so make separate groups for each client.

- Channel groups are on every plan.
- To change a group, delete it and save a new one. The channels stay connected.
::end

## Save your first group

1. In the brand menu at the top of the sidebar, choose the client. If you have one brand, skip this.
2. Press **New post** on the calendar.
3. Open **Channels** and tick the channels that belong together.
4. Press **Save as group**, type a name of up to 60 characters and press **Save**.

The group is saved even if you close the post. From now on, the **Group** menu sits beside your channels in every new post for that client. Choose a group and its channels are ticked for you. The settings for each one, such as who can watch a TikTok, start at the network's usual values, so you still set those for each post.

## Do you need a group for every client?

It depends on your plan.

**If each client has a brand of their own** (Pro and Agency), you can already tick everything they have with **Select all**. A group called "All channels" adds nothing. What helps is groups for *part* of the list, like the three channels that take video.

**If you're on Solo or Creator**, you have one brand, and your clients' channels all sit in the same list. Here, a full group for each client is the best tidy-up you can do. Pick the group first and you won't have to read through everyone's accounts each time. A group is a shortcut, though, and it doesn't stop anyone from ticking an extra channel, so have a glance at the preview before you schedule.

## Five groups that earn their place

Think about the kinds of posts you make for a client, then ask which channels can take each kind. These come up again and again:

| Group | What goes in it | When you use it |
|---|---|---|
| Video | TikTok, YouTube, Instagram, Facebook | You have a clip. YouTube needs exactly one video, so keep it out of the other groups |
| Quick words | X, Threads, Bluesky, Mastodon | Short news and opinions without a picture |
| Business | LinkedIn profile and LinkedIn Page | Hiring, case studies, company news |
| Pictures | Instagram, Facebook, Pinterest | Product photos and finished work |
| Community | Discord, Telegram, Facebook | News for people who already know you |

You won't need all five. For a restaurant, *Video* and *Pictures* might cover everything. A software company may live in *Business* and *Quick words*.

Sorting by what a channel can accept has a nice side effect. The editor won't let you schedule until every network has what it needs, so a group with only text-friendly channels means you won't be asked for a photo you don't have.

## Names you can read at a glance

A good name says whose group it is and what it's for, with the client first: *Juniper, video*. It helps to keep the client's name even when each client has their own brand. If you ever work with **All brands** selected, five groups that are all called "Video" would be a small puzzle.

Here's how it could look for a freelancer with three clients:

| Client | Groups |
|---|---|
| Juniper Café | *Juniper, pictures* and *Juniper, video* |
| Northside Gym | *Northside, all* and *Northside, video* |
| Harbor Dental | *Harbor, all* |

Harbor Dental has two channels and one kind of post, so one group is plenty. Give a client a second group on the day you notice you're unticking the same boxes every time.

::capy composer | Pick a client's channels in one click | Choose a saved group, write the post once and give any channel its own text before you schedule. | /social-media-scheduler | See the post editor

## Keep groups up to date

Clients add accounts, close them and change their minds. Here's what happens to your groups when they do:

- **They open a new account.** Connect it, then make the group again with the new channel ticked. Press **Manage groups** (the dots beside **Group**) and delete the old one, so nobody picks it by mistake.
- **They close an account.** When you remove the channel from Capybaroar, it leaves every group it was in. There's nothing to clean up.
- **They leave you.** Delete their groups in **Manage groups**. Deleting a group never disconnects a channel, so remember to remove their channels as well.
- **A channel says Reconnect.** The group still works, but posts to that channel won't go out until someone signs in again.

## Use groups when you ask AI to post

Groups save typing in a chat, too. Capybaroar's agent knows them by name, and so do Claude and ChatGPT if you've [connected them](/mcp). You can ask for something like this without listing a single account:

::prompt Fill a week for one group
Write 4 posts for the group "[group name]" about [topic].
Each post should suit every channel in the group. If a network has a shorter limit, give that channel its own text.
Use only these facts: [facts].
Save them as drafts, one a day from [day], at [time].
::end

Groups themselves can only be made in the post editor, so the AI can use yours but can't create one.

## When a group isn't the right tool

A group only decides which channels a post goes to. For other jobs, something else will fit better:

- To follow a launch or a sale across posts, put them in a **campaign**.
- To keep clients from seeing each other, or to limit what an editor can open, you need [separate brands](/blog/how-to-manage-multiple-brands-without-mixing-up-accounts).
- To send different text to each channel in the group, use **Text for** in the post. We walk through that in [one post for every channel](/blog/how-to-schedule-one-post-to-every-channel-with-per-network-edits).

::product libertino | A group keeps a client's accounts together, and the files, tasks and questions around those accounts deserve a tidy place as well.

## Make two groups before your next post

Open your busiest client, think back to their last five posts, and notice which channels kept showing up together. Save that set, then save one more. You'll have the minute back by the end of the week, and it's a small pleasure every time the boxes tick themselves.

## FAQ

### How many channels can a group have?
A group needs at least two channels, and they all have to be from one brand. Most of the useful ones have two to four.

### Can my teammates use the groups I make?
Yes, groups are shared. Owners, admins and editors can make, use and delete them, and an editor sees only the groups for brands they work on.

### Do posts I've already scheduled change if I delete a group?
No. The group only ticks the boxes at the start. Once a post is saved, it has its own list of channels.

### Can one group include two clients?
No, because a post belongs to one brand. If two companies share an owner and often post the same news, make the post for one and then again for the other.
