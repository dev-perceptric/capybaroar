# Blog covers

![24 covers](blog-covers.png)

Every Capybaroar blog post gets one cover: a line scene drawn with [Hairline](https://github.com/lucasmarkes/hairline), the same engine as the figures on our site (`site/public/figures/hairline.js`, MIT). You give a post a type and its logos in a short spec, and the builder draws the rest. That way nobody has to draw a cover or pick colors, and the blog still looks like one set.

## How a cover is made

| File in `site/build` | What it does |
|---|---|
| `covers.json` | One spec per post. For a long-form post, the build copies it from the post's own `cover:` line |
| `cover-kit.mjs` | Draws every object (phone, clock, funnel, shop and about 60 more) with Hairline's geometry, on one camera |
| `cover-art/` | Hairline's own figures, saved as they stand (sieve, vault, laptop, turntable, our capybara and others), plus `glyphs.json`, the outlines for the 3D signs, taken from Inter |
| `cover-scenes.mjs` | Arranges a scene for each type and picks an object from the post's topic |
| `cover-stage.mjs` | Seeds, logos and the calendar floor |
| `covers.mjs` | Renders the files, and writes `cover-alt.json`, the alt text of every cover |

## The rules

1. **Size.** 1200 x 630. The build writes `img/blog/<slug>.webp` at 2400 x 1260 for the post and the blog list, and `img/blog/<slug>.jpg` at 1200 x 630 for `og:image`.
2. **Safe zone.** The scene is centered and scaled to fit 1060 x 540, because X and the blog cards both crop the edges. `covers.mjs` does this for you.
3. **No words.** The title is already on the page. Text inside a scene is gray bars.
4. **Hairline's look.** Dark outlines, one light inner line, rounded corners, solid white plates stacked back to front. Sides are a shade darker than tops, so shapes still read at thumbnail size.
5. **Yellow is the highlight.** Yellow parts are a fill (#FFD202) with a dark line around it. Everything else stays white and gray.
6. **Three grounds.** `paper` (#FAFAFA) for about half the covers, `yolk` (#FFF8D6) for about a third and `sun` (#FFD202) for one in seven. The slug picks one, or set `tone`.
7. **The calendar floor.** Rounded days in weeks of seven lie on the ground, clear in the middle and fuller toward the edges, with a few in yellow. It's the one thing every cover shares.
8. **Logos, never names.** Networks and AI tools come from the homepage sprite. Other tools come from `site/build/cover-logos/<domain>.png` (square, 180px or larger). A logo is never covered: the builder moves things apart until each one is clear.
9. **An object from the topic.** A cafe post gets a cup, a dentist post gets a tooth, a hashtag post gets a #. `cover-scenes.mjs` matches words in the slug (`TOPIC`), and `prop` sets it by hand.

## The types

| Type | For posts like | Fields |
|---|---|---|
| `channel` | How to post on one network | `network` |
| `time` | Best time to post | `network` |
| `size` | Image and video sizes | `network`, `formats` (1 to 3 `[w, h]`), `pick` |
| `calendar` | Planning, content calendars, bulk scheduling | `networks` (up to 5) |
| `agent` | Posting from Claude, ChatGPT or Cursor, MCP, AI writing | `ai` (`claude`, `chatgpt`, `cursor`), `networks` (3) |
| `versus` | One tool vs another | `vs` (domain), `subject` (domain, Capybaroar if you leave it out) |
| `alternatives` | Alternatives to a tool | `subject` (domain), `others` (up to 4 domains) |
| `list` | Best tools roundups | `tools` (up to 5 domains) |
| `inbox` | Comments, DMs, community | `networks` (up to 4) |
| `analytics` | Reports, results, growth | `networks` (up to 3) |
| `news` | Product updates | `network` (optional) |
| `review` | A review of one tool | `tool` (a logo in `cover-logos`, or `capybaroar`) |
| `price` | What one tool costs | `tool` |
| `template` | Templates, prompts, caption ideas | `network` (optional) |
| `thread` | Short posts, hooks, threads | `network` |
| `team` | Approvals, roles, clients | `network` (optional) |
| `funnel` | Leads and sales | `network` or `networks` |
| `growth` | Followers, reach, algorithms | `network` |
| `search` | Finding people, posts or topics | `network` |
| `library` | Media, brand files, Canva | `app` (a logo) or `networks` |
| `flow` | Apps wired together: MCP, API, moving over | `from`, `to` (lists of networks or logos), `via` (the tool in the middle, Capybaroar if you leave it out). When a post is about another company's connection, set `via` to that company |
| `repurpose` | One piece into many | `from`: `text` for an article, otherwise a video |
| `steps` | A plan or a how-to with no network | `network` or `tool` |
| `settings` | Account and profile how-tos | `network` |
| `define` | What a word means | `subject` |

Four extras work on every type:

- `prop` sets the topic object, by its name in `cover-kit.mjs` (`"prop": "house"`).
- `tone` sets the ground: `paper`, `yolk` or `sun`.
- `take` is any number. Change it to get another arrangement, which helps when two covers look alike.
- `bg: "yolk"` makes soft yellow more likely.

Networks: `instagram`, `facebook`, `tiktok`, `linkedin`, `youtube`, `x`, `threads`, `pinterest`, `bluesky`, `mastodon`, `discord`, `telegram`, `wordpress`.

## Make a cover

1. Set the spec. In a long-form post, it's the `cover:` line at the top of the file. For any other post, add it to `site/build/covers.json`:
   ```json
   { "slug": "how-to-schedule-instagram-reels", "type": "channel", "network": "instagram" }
   ```
2. If a tool isn't on file yet, save its square logo as `site/build/cover-logos/<domain>.png`.
3. Render it, then build the site so the page picks up the new alt text:
   ```bash
   node site/build/covers.mjs <slug> <slug>
   ```
   To render all of them, run four parts side by side (`--part 1/4` to `--part 4/4`). That takes a bit over a minute on four cores.
4. Use `/img/blog/<slug>.webp` in the post and the blog list, and `https://capybaroar.com/img/blog/<slug>.jpg` as the post's `og:image`. The build does this for blog posts.

## Running cost

Covers render on a laptop or in CI with Chromium and sharp, which are already installed. They add $0 a month at Beta (50 teams) and $0 at Growth (500 teams). The images add about 170 KB per post on the site's own server.
