# Capybaroar

Schedule posts to every social channel from one calendar. Our own code on the Omniscient stack (Next.js, Supabase, Fly). No Postiz code: each channel is written from that network's official API docs.

## Look
- The calm style shared with Claritia and Omniscient (Claritia's `docs/brand.md` version 4, `/home/user/claritia-main/docs/brand.md` in sessions with that repo): Inter 13px, a 4px grid, plain grays for text. A light gray shell (`shell`) with the sidebar sitting on it (no panel) and the page as ONE white raised panel: a white header bar (`Page`: 52px, 15px title, the section's tabs as chips beside the title, actions on the right), then a `paper` work area where white cards sit on ring shadows. Use the tokens in `src/app/globals.css`, never a hex. No gradients, no emoji.
- Corners grow with the size of the thing: `rounded-sm` 6px (tags, menu rows), `rounded-md` 8px (inputs, tabs), `rounded-lg` 12px (cards, menus, panels), `rounded-xl`/`rounded-2xl` 16px (stat cards, dialogs, sheets). Buttons, chips, switches and segmented controls are pills (`rounded-full`). Raised things carry a ring shadow for their kind instead of a border (`shadow-card`/`shadow-rest`, `shadow-hover`, `shadow-chip`, `shadow-pill`, `shadow-outline`, `shadow-input`, `shadow-focus`, `shadow-primary`, `shadow-picked`, `shadow-menu`, `shadow-modal`); dividers inside them stay `line` hairlines. Never a dark frame.
- The one primary action is a dark gray pill (`brand`, #333333) with white text.
- Yellow is the one accent, Zite's palette (`signal`): #FFD202 fill, #E6BD00 ring and hover, #FFF6C7 and #FFFCED soft fills, #262209 ink on yellow (`on-signal`). It marks the open sidebar item's icon, today, picked chips, tabs and options (`bg-signal-soft` + `shadow-picked`), focus, switches and the inbox count, about 5% of a screen. Yellow is always a fill with ink on it: never yellow text or icons on white, never white text on yellow. `yolk` names still work and point to the same yellow.
- A record's state is a `Badge` (6px tag, soft fill, deep text, no frame). Section labels are gray Inter (`label-mono`); mono is only for code, keys and ids.
- Shared parts only (`src/components/ui.tsx`): `Page`, `Button`/`LinkButton`, `IconButton`/`IconLink`, `Chip`, `Field`, `Input`, `TextArea`, `TabNav`, `Segmented`, `Badge`, `Panel`, `CardHead`, `Rows`/`Row`, `PaneHead`, `CopyField`, `StatCards`, `Empty`, `ErrorNote`, `Loading`, `boxClass`/`bareArea` for a text box with a toolbar; `Modal`/`Sheet` (`Overlay.tsx`), `Select`, dialogs (`Dialogs.tsx`), `ToolIntro` (a line break in its title turns the rest gray), `Loader`, `ChannelFace` (`NetworkLogo.tsx`), `Photo` (any picture of a person or account: networks' picture links expire, so it falls back to initials); `MenuButton`/`MenuItem`/`SplitButton` (`Menu.tsx`), `RowIcon`, `FieldIcon` (`fieldIcons.tsx`).
- Show the decision, fold the defaults. A screen has one primary action; its variants sit in the arrow beside it (`SplitButton`: Schedule, then Add to queue, Post now, Save draft). A row shows at most one button, for what needs doing now; the rest go in its "..." menu (`MenuButton`). Network settings with a good default are marked `more` in `networks.ts` and wait under More options.
- Icons carry what repeats: menu items, tabs, field labels and settings rows have one, and a filter with nothing picked is only its icon (`Select` with `rest`, the value that means nothing is picked). An icon with no word beside it always has a tooltip and a label (`IconButton`). On a phone a page header's buttons drop their words (`max-sm:sr-only`).
- Once a post is out, it shows on a copy of its network's own page (`network/NetworkPage.tsx`): menu, post, buttons and replies, in the network's look (its colors are hexes on purpose, like the device previews). Everything on it is real; what we don't know (followers, badges, trends, other people's posts) is left out, never made up. Network buttons that do nothing sit in `Decor`. Capybaroar's own controls stay in the top bar (`PublishedBar`). A new network gets a page or a skin there.
- The one exception is "Go viral" (`viral.ts`, `viralMode.ts`): made-up likes and capybara comments, just for fun. It's off until someone presses it, says it's made up while it's on, and stays in that person's browser: never for clients, and never in the Numbers menu, analytics, reports or the API.
- Quiet when all is well: no tag for a healthy channel, a zero or an unset limit. A missing field is named when someone tries to post, and that takes them to it.
- No `<select>`, `window.prompt`, `window.confirm` or `window.alert`.
- Picking from a list that can grow (channels, groups, brands, campaigns, models, kinds) is a dropdown: `Select` for one, `MultiSelect` for several. Never a row of chips.
- Networks show their logo (`NetworkLogo`), with the name as the label.

## Copy
- Working screens: labels, buttons and real errors only. Explain once, on a tool's first screen (`ToolIntro`).
- Titles, section headings, field labels and empty states are professional nouns: "Performance by format", not "What works"; "No open conversations", not "All answered". Buttons and menu items that do something keep their verb ("Create key"). Errors say "Unable to …". No chatty lines.
- No blank space: a page uses its width (`max-w-[1320px]`), cards side by side end on the same line, filters sit in the header bar, and an empty list or chart is one line (`Empty small`), never an empty box.

## Rule: every build includes its running cost
- State what a feature adds to the monthly bill at Beta (50 teams) and Growth (500 teams). Mark unconfirmed prices "check".

## Automations
- A canvas, like Omniscient's workflows: a trigger (comment, mention, message, published post, engagement milestone), then steps and branches. `058_automations.sql`; `src/lib/automationRules.ts` and `automationTree.ts` (pure: the shape, what works where, how a run moves); `src/lib/automations.ts` (the engine); `src/components/automation/` (canvas, panels, runs).
- The draft saves by itself; Turn on and Publish changes put a version live, and a run stays on the version it started on. What's missing shows only when someone turns it on (`problems`), never on the canvas.
- Nothing goes out twice: one run per comment and per person on a post, one automatic reply per comment, and every send is written to `automation_sends` first. A failed step ends its run and shows why. At most 30 sends an hour a channel; comments over 24 hours old, or from before it was switched on, start nothing. Pausing stops the runs under way.
- X is left out (each reply costs money and needs X's approval). Facebook and Instagram messages need `META_MESSAGING=1`. Email the team goes to owners and admins and needs `SMTP_HOST`. App only: not in the REST API or MCP.

## API and MCP
- The REST API (`/api/v1`) and the MCP server (`/api/mcp`, and `/api/mcp/<key>` for apps that take only a link) run the same actions (`src/lib/api/ops.ts`). Add a feature to both or to neither.
- Every write goes through `savePost`, so the API keeps the app's checks: limits, settings, media, plan, brands and approvals.
- Keys (`009_api.sql`) are stored as a hash, shown once, and act as the person who made them, checked on every request. 120 requests a minute per key.
- Input is checked in `src/lib/api/input.ts` and the protocol in `src/lib/api/mcp.ts`, both pure and covered by `tests/api.test.ts`.
- Anything the server fetches or calls for people (webhook URLs, links to upload from) goes through `src/lib/api/fetchSafe.ts`: public internet only, checked on the IP it connects to. Never call a person's URL with plain `fetch`.
- Webhooks (`020_webhooks.sql`, `src/lib/webhooks.ts`) have their own deliveries table and loop, so a slow URL never holds up publishing. `emit()` never throws. Rules (signature, retries, turning off) are in `src/lib/api/hookRules.ts`, covered by `tests/webhooks.test.ts`.

## Warm voice for everything people read

This covers articles, blog posts, landing pages, docs, help text, emails, social posts, release notes and any other prose for readers. Buttons, labels and short UI text keep this file's copy rules, and they stay kind and respectful too.

- Write like a friendly expert helping a smart beginner. Readers should feel welcome, respected and helped, and never lectured or rushed.
- Speak to the reader as "you" and use contractions (you're, it's, don't). Use plain 9th grade words, and explain any term a beginner might not know the first time it shows up.
- Mix short and longer sentences, so the writing flows and explains why. Where another rule here asks for short sentences, mix lengths in prose instead.
- Give every tip a reason in the same or next sentence: "Put easy questions first, so people build momentum before the harder ones." Never write two or more bare commands in a row.
- Offer advice gently with "try", "it helps to", "a good rule is" or "you'll usually want". Keep firm wording for steps that truly must happen.
- Keep linking words such as "so", "that way", "for example" and "here's why". Cut stiff ones such as "Furthermore" and "Moreover".
- Keep honest hedges ("usually", "often", "in most cases") when they're true.
- Say kindly when a step is tricky or slow, and describe mistakes with care ("It's easy to...", "A common slip is..."). Never scold, mock or talk down to the reader.
- Be fair to other companies and say what they do well.
- Open with what the reader will gain. End with one helpful next step and a friendly closing line.
- Avoid "not X, Y" and "X, not Y" patterns, groups of three used for rhythm, the word "quietly", hype words (delve, unlock, leverage, seamless, robust, game-changer, supercharge), chatbot lines ("Great question", "Let's dive in"), sarcasm, "obviously", "simply", ALL CAPS and stacked exclamation points.
- Before you finish, reread the piece as a new reader would. Rewrite any line that sounds cold, bossy or scolding, and check that every fact, number, link and heading is still there.

## Article headings are plain labels, with a few natural questions

This covers every H2 and H3 in articles: blog posts, guides, comparisons, alternatives, reviews, pricing posts, free-tool guides and help articles. Landing pages, product pages and UI text keep their own rules. Clio's and Zapier's articles both work this way.

- Use a question only where a reader would naturally ask one: What is X? Why is X important? How does X work? Is X worth it? How much does X cost? Which should you choose? That's usually 1 to 4 in an article, mostly near the top.
- Name everything else plainly: "Lead capture best practices", "Common lead capture mistakes", "Types of lead capture", "The 8 best Typeform alternatives in 2026", "When to stay with Mailchimp".
- In comparisons, name the topic: "Semrush vs Ahrefs keyword research", "Semrush vs Ahrefs pricing". In reviews and pricing posts, name the part or the plan: "Ahrefs Lite plan ($129 a month)".
- Under a "how to" or "mistakes" section, let each H3 say the advice or the mistake itself: "Fix links that point to dead pages", "Treating estimates as exact".
- Put the article's keyword, or a close form of it, in a few main headings, where it reads naturally. Repeating it is fine.
- Plain is right. Never reword a heading to sound fresh or clever, and never write about searchers or the article itself ("Why people look for...", "How we chose...").
- Answer or explain the heading in the first sentence or two under it. If the section covers something else, change the heading. Under a label, don't open with "Yes" or "No", because nobody asked a question.
- FAQ entries are always questions, and none of them repeats a heading.

| Don't write | Write |
|---|---|
| What are the best practices for lead capture? | Lead capture best practices |
| What are common robots.txt mistakes? | Common robots.txt mistakes |
| Semrush vs Ahrefs: which is better for keyword research? | Semrush vs Ahrefs keyword research |
| How people look for a lawyer | Keyword research for law firms |
| Summary: best GEO tools | The best GEO tools |
| How we chose the best GEO tools | What makes the best GEO tool? |

Numbered points ("1. Keep the form short"), step names ("Step 2: ...") and "How to ..." headings are fine. Keep the site's usual capitalization. This rule wins over any skill or guide that asks for all-question, benefit-led or clever article headings.

## Make articles interesting to read

Headings stay plain (see the rule above). The interest goes in the text under them. These habits come from studying a law firm SEO guide by Clio, a legal software company, that explains a dry topic well. We borrow its methods and never its sentences.

- **Open with the reader's goal and what's at stake.** Say what they want and what happens without it, then list what they'll be able to do by the end ("By the end of this guide, you'll know how to...").
- **Answer first, then add the interesting part.** Start each section with a straight answer, then give the catch, the reason or the exception.
- **Follow one example the whole way.** Pick one realistic reader, such as a three-lawyer family firm in Tucson, and bring them back in most sections. Say it's made up the first time.
- **Get inside someone's head.** Write out the questions their customer is silently asking, in that person's own words: "Can I afford this? Will they call me back?"
- **Compare new ideas to everyday things.** One short comparison per hard idea is plenty: "A backlink works a bit like a referral from another lawyer."
- **Ask the reader's next question for them.** A line like "So how do you pick the first page?" carries people from one section to the next. Use it a few times per article.
- **Put numbers in the reader's world.** "$30,000 a year" becomes real as "six extra clients at $5,000 each". Name the source of every outside number.
- **Show the thing.** Give a real title tag, a message to copy or a before and after. If a paragraph has only advice in it, add an example.
- **Drop tips where they're needed.** A short "Tip:" with one useful detail beats a list of tips at the end.
- **Say the honest part.** Tell people what's slow, what may not work and when they don't need this at all. It's often the line they remember.
- **Offer the fork in the road.** Say who can do it alone, who should get help, and which warning signs to look for when hiring.
- **Keep paragraphs to one to three sentences,** and let an aside in brackets sound like a person now and then.

Interest never comes from made-up facts, quotes, clients or results. It also doesn't need hype, worn phrases ("a marathon, not a sprint"), jokes about people or a long story before the answer.

| Flat | Interesting |
|---|---|
| Reviews are important for local rankings. | Two firms sit side by side on the map. One has 4 reviews and the other has 60. Which one would you call first? |
| SEO takes several months. | Plan for several months. That's hard when the bill arrives every month, so agree now on what you'll check at day 30, 60 and 90. |
| Practice area pages should be detailed. | Someone facing a custody hearing wants to know what happens next. Tell them, in order, and your page has already helped. |

Before you finish, read the first two sentences of every section. If a reader could guess them without opening the article, add an example, a number or the honest catch.

### List posts and reviews

These come from studying Zapier's list of IT automation software. A brand's own list-post rules win where they differ.

- **Have a point of view.** Say who would love this tool, who would get annoyed with it, and what surprised you. A page of features leaves the reader to work that out alone.
- **Only claim what really happened.** Write "we tested" when someone on the team used it. Otherwise say how you looked: help docs, demo videos, plan pages, user reviews. Zapier's writer admits which way it was, and it makes the rest easier to trust.
- **Open every entry differently.** Start with a first impression, a moment the reader knows, an everyday comparison or the one thing that sets it apart. Then read all the first sentences in a row. If they all say "X is a tool that...", rewrite them.
- **Show one job from start to finish.** Follow one request, order or prompt through the tool, so people can picture using it.
- **Give every drawback a consequence.** "Slack alerts start on Pro" becomes "Slack alerts start on Pro, so on Starter someone has to remember to log in."
- **Compare the entries with each other by name.** "It costs more than Otterly.ai, and you get unlimited seats for it" helps more than two separate descriptions.
- **Say early where our own product stops.** Name the job it doesn't do before you list the ones it does.
- **Explain each thing you judged by the headache it prevents.** "Ease of use" means little until you say what happens when a team gives up on a new tool.
- **Keep the parts the same and the prose different.** Every entry gets a picture, short pros and cons, a few short paragraphs and the price. The order never changes, so people can skim, and the writing does.
- **Go easy on jokes.** One light comparison every few entries is plenty, and it should explain something.
