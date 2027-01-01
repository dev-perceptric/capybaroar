# Capybaroar for iPhone: plan

Status: approved. The server part and the app (`apps/mobile`) are built and not live. Still open: Apple and Expo accounts, a test on a real iPhone, paying in the app, and hiding or reporting a message in the Inbox.

## What it's for

The app people check between meetings. It opens on what needs them, lets them deal with it in a few taps, and leaves the heavy planning to the web.

It's for small agencies and their clients first (our assumption, to confirm). Approvals are where a phone helps most, and a post that waits for a yes can miss its time.

**It works if** a client can approve a post within a minute of the alert, without help.

## Version 1

| Screen | What people can do |
|---|---|
| **Today** | See posts to approve, posts that failed, accounts to reconnect and new comments, then what goes out next |
| **Approve** | Swipe right to approve, or left to ask for changes with a note. Buttons do the same. Undo for 5 seconds |
| **Inbox** | Read comments and messages, reply, get a suggested reply, like, hide and mark as done |
| **Calendar** | See a day or week, open a post, change its text or time, retry a failed one |
| **New post** | Take or pick a photo or video, write the caption, choose accounts, then schedule, queue or save a draft |
| **More** | Switch workspace and brand, choose alerts, get help, sign out, delete the account |

**Clients** see only Today, Approve and Calendar for their own brands.

**Alerts:** a post to approve, changes asked for, a failed post and an account to reconnect. Each can be turned off, and a tap opens the right screen. Ten failures with one cause send one alert.

### Left for later

The AI agent, picture and video making, analytics, reports, link in bio, bulk upload, connecting a new account, widgets, iPad and Android. Reconnecting an account opens the web page.

YouTube follows the same rule as the API: people can post to it only on the web.

## Ways to build it

| Way | Good | Not so good |
|---|---|---|
| **Expo (React Native)**, our pick | Real iPhone feel, TypeScript like the rest of the code, Android later from the same work, no Mac needed to build | A second app to look after |
| Swift | The best iPhone feel | New language, nothing shared, no Android |
| The website in an app shell | Quickest | Apple can refuse a "repackaged website" (rule 4.2), and swiping feels worse |

It goes in `apps/mobile` in this repo, so it can share types with the server.

## What the server needs first

1. **App sign-in.** Our sign-in for Claude already gives out safe tokens. Add one of our own clients for the iPhone app, with its own `app` scope and an https link back into the app. People sign in on our own page, so passwords, Google, email links and two-step codes all keep working.
2. **Clients allowed in, for approvals only.** Today the API turns clients away. With an `app` token they can read posts in their brands, approve and reject, and nothing else.
3. **Approve and reject in the API.** The logic exists (`approvePost`, `rejectPost`). The repo rule says REST and MCP get the same actions, so decide on purpose: AI apps shouldn't approve posts a person was asked to check. Proposed: `app` tokens only, with the exception written in CLAUDE.md.
4. **Uploads from a phone.** The API takes only links to files. Add the signed upload the web already uses.
5. **Alerts.** A table of devices, and a sender that runs when `post.in_review`, `post.rejected`, `post.failed` or `channel.reconnect` happens. No post text in the alert beyond a short line.
6. **Sign in with Apple** on the sign-in page.

## Apple's rules (read January 1, 2027, guidelines dated October 16, 2026)

- **Payments.** An app may open plans bought on the web if they're also sold inside the app (3.1.3(b)). The exception for free companion apps names VoIP, cloud storage, email and web hosting (3.1.3(f)), so we may not fit it. Plan: no payments in the test version, then Creator and Pro monthly through Apple before the public launch. AI credits aren't sold in the app at first.
- **Sign-in.** Google sign-in means we also need a private option such as Sign in with Apple (4.8). Business apps for existing accounts may be exempt, and adding it is the safer way.
- **Deleting an account** has to work inside the app if people can sign up there (5.1.1(v)). We include it either way.
- **Comments from strangers.** Because the Inbox shows them, add a way to report, hide and block, and a contact link (1.2).
- **AI.** Before the first suggested reply, say that the message goes to Claude and ask for a yes (5.1.2).
- **Alerts** stay optional (4.5.4).

## Order of work

1. **Server:** sign-in, client access, approve and reject, uploads, alerts. Useful on its own, and covered by tests.
2. **First test build:** sign-in, Today, Approve and alerts, on TestFlight (Apple's app for testers) with 3 to 5 agencies.
3. **Second test build:** Inbox, Calendar and New post.
4. **Payments** through Apple, tied to the same plans as Stripe, so nobody pays twice.
5. **App Store:** listing, screenshots, privacy details and review.

Stop after step 2 and look: if testers don't approve from their phones, change the plan before building more.

## Running cost

| | Beta (50 teams) | Growth (500 teams) |
|---|---|---|
| Apple Developer Program ($99 a year) | $8 | $8 |
| Expo builds and alerts (free plan: 15 iPhone builds a month; alert limits, check) | $0 | $0 to $19 |
| Suggested replies | paid by credits | paid by credits |
| **Total a month** | **$8** | **$8 to $27** |

Apple also keeps a share of anything sold in the app: 15% for small businesses that apply, otherwise 30% in the first year (check). On Creator at $29, 15% is $4.35.

## What could go wrong

- **Apple says no the first time.** Common. We send a demo account, a short video and notes on the Inbox safety tools.
- **Someone approves by mistake.** Undo holds the approval on the phone for 5 seconds before it's sent.
- **Paying twice.** The app hides Apple's plans when a workspace already pays through Stripe, and the web does the reverse.

## Needed from the owner

- An Apple Developer account for Perceptric LLC. A company account needs a D-U-N-S number (a free business ID), which can take a while, so start this first.
- Three to five agencies willing to test.
