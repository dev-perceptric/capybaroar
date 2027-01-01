# Site builder

The marketing site in `site/public` is plain HTML. These scripts generate most of it from shared parts, so every page keeps the same nav, footer and look.

Rebuild everything (Python 3, no packages needed):

```
npm run site:build
python3 site/build/build_home_v2.py
```

The first runs `build_tools.py`, which runs the others in order. The second builds the homepage, `/pricing` and `/creative-engines` and finishes every page. The output goes straight into `site/public`. Check it with `git diff`, then deploy from `site/` with `fly deploy`.

| File | Builds |
|---|---|
| `sell.py`, `sell.json` | The homepage, `/pricing` and `/creative-engines`. Plans, credit packs and engines are in `sell.json`; `tests/site.test.ts` checks the engines and packs against the app. Never show what one picture or video costs in credits; the app shows it. What a whole pack makes is on `/pricing`, as "about" numbers from `makes()`. Model logos are in `public/img/models/` (from @lobehub/icons-static-svg, MIT). The look is in `public/sell.css` |
| `build_pages.py` | The nav and footer on every page, where every network, AI app and feature shows its logo or icon, the 5 feature pages (`/social-media-scheduler`, `/social-media-inbox`, `/social-media-analytics`, `/link-in-bio`, `/mcp`) and the sitemap |
| `acts.py` | The AI demos: someone asks ChatGPT, Claude or the agent, and it happens in Capybaroar beside the chat. `stage()` opens the homepage and the feature, network and AI app pages (`HEROES` says which scene), `cards()` is the homepage's cards, `how()` the three steps, `engines()` the demo on `/creative-engines`, `phones()` the one on `/link-in-bio`, `wall()` and `drift()` the moving rows of logos, and `shots()` the row of posts. Scenes are written finished; `public/acts.js` plays them, with a pause button, and leaves them finished for people who turn motion off. Only show what `src/lib/api/mcp.ts` can do, and never YouTube. The look is in `public/acts.css`. `acts.js` also plays the app views part by part (`data-acts="play"`), raises cards on scroll and stops the moving rows on hover. All motion on the site goes through it |
| `cast.py` | The eleven made-up businesses in the demos and app views (shoes, a gym, a restaurant, travel, plants, furniture, a record label, clothing, a savings app, and homes and hair for the industry pages), with their posts, pictures and words. `PAGES` says which business a page starts with, and each card on a page shows another one. Never build a page around one kind of business. Pictures are in `public/img/shots/` (Unsplash, free license) |
| `landing.py` | Run from `build_pages.py`. The feature cards (a heading, one line and one view from `views.py`) and the numbered steps on the network pages. The first three features get a picture, the rest are text cards. The look is in `public/sell.css` |
| `views.py` | The detailed app views in the tour tiles and page heroes. `VIEWS` says which view goes with each tour row, `HEROES` which ones a page opens with. The styles are in `public/views.css`, shared with the homepage |
| `ai_views.py` | `/mcp`, the AI app pages and the "your own AI" part of `/ai-social-media-agent`: the ask in each app's own window (`KIND`: chat, terminal, editor or workflow), the tour tiles (`TILES`), the setup steps and the row of AI apps. Only name tools that exist in `src/lib/api/mcp.ts`. The styles start with `a-` in `public/views.css` |
| `agents/connect.js`, `agents/connect.css` | The "Connect your AI" pop-up. `build_agents.py` writes them to `public/` with the setup steps from `agents/agents.json`, the same steps as the app pages. Any link with `data-connect="claude"` (or no name, for the whole list) opens it, and `public/nav.js` loads it on the first click; bump `V` there when the steps change. Once an app lists Capybaroar in its directory, point that app's `go` at the listing |
| `build_channels.py` | The 11 network pages (`/facebook-post-scheduler` and the rest), `/blog` and `/tools` |
| `build_industries.py`, `industries.py` | The 12 industry pages (`/for/restaurants` and the rest) and `/industries`. The words are in `industries.py`, the menu reads its list from there too, and each page's made-up business is in `cast.py`. The menu's photos are 96px copies in `public/img/for/` |
| `build_tools.py` | The free tools under `/tools/` and the `/tools` index |
| `tools_text.py`, `tools_plan.py`, `tools_media.py`, `tools_more.py` | The content of each tool page: the tool, the guide and the FAQ |
| `build_motion.py` | Runs last, from `build_home_v2.py`. Adds `/motion.css` to every landing page, the plain closing card and three AI chat cards on each network page |
| `build_recook.py` | Runs after everything else, from `build_home_v2.py`. The line figures. The feature views are in `home_tiles.py`. Look in `public/home-v3.css` |
| `build_recook.py`, `finish()` | A last pass over every other page: the pixel look (`public/pixel.css`, `public/pixels/pixels.js`), a line figure on the hubs, API and legal pages, the shared `views.css`, and any menu icon a hand-written page lacks. Safe to run again |
| `pixels/` | The moving parts, in TypeScript: `entry.ts` (fields of plus marks, figures, the closing capybara), `hero.ts` (the homepage's opening scene) and `figures.ts` (every line figure). They share `src/lib/pixels.ts` and `src/vendor/hairline` with the app. After a change, run `npm run site:pixels`, then bump `VER` in `build_recook.py` |
| `hairline.js` | The older copy of Hairline that `cover-kit.mjs` draws blog covers with |
| `emoji/` | Emoji data from emojibase-data 18.0.0 (MIT, see `emoji/LICENSE`) |

`site/build/home-base.html` is the source for the parts other pages copy (the sprite of icons and logos, the header, the footer and the live scenes). `build_home_v2.py` turns it into the live homepage, `site/public/index.html`, so run it last and edit the homepage's sections in `sell.py`. The tools' behavior lives in `site/public/tools/tools.js` and the site's shared behavior in `site/public/site.js` and `site/public/nav.js`.

Facts on the network pages come from the app (`src/lib/networks.ts` and `src/lib/providers/*`). When a network changes there, update `build_channels.py` and the network tables in `build_pages.py` to match.
