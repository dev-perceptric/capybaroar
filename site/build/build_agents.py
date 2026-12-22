"""Builds the agent pages: /chatgpt, /claude, /claude-code and one per AI app in site/build/agents/agents.json.

Run by build_tools.py after every other page, so page(), CLOSE and the shared nav and footer are already loaded.
Each page explains how to connect that app with the MCP link and plays a live demo: a replay of a real Blazed Kitty
session (scrape the store, pick photos, match the feed, catch problems, bulk edit, bulk schedule). The demo only shows
real Capybaroar MCP tools (src/lib/api/ops.ts); web.fetch and vision.review stand for the AI app's own tools.

Sources in site/build/agents/:
  agents.json  each app: name, logo, setup steps; plus the app logos and network logos as inline SVG
  body.html    the live demo and the order of the sections, filled per app here. ai_views.py has the hero, the setup steps,
               the tour tiles and the lists of AI apps and networks
  agents.css   every class ag- prefixed and every token --ag- prefixed, so nothing clashes with style.css
  agents.js    the demo and the copy buttons
Pictures live in site/public/img/agents/ (Blazed Kitty product photos, used with the owner's permission).
Running cost: static files only, nothing added to the bill at Beta or Growth."""
import os, re, json, html as H
import ai_views as AI

AG = os.path.join(HERE, 'agents')
AV = '4'  # bump when agents.css or agents.js change, so browsers fetch the new files
ADATA = json.load(open(os.path.join(AG, 'agents.json')))
ABODY = open(os.path.join(AG, 'body.html')).read()
open(P + 'agents.css', 'w').write(open(os.path.join(AG, 'agents.css')).read())
open(P + 'agents.js', 'w').write('const DATA=' + json.dumps({k: v for k, v in ADATA.items() if k != 'plat'}, ensure_ascii=False, separators=(',', ':')) + ';\n' + open(os.path.join(AG, 'agents.js')).read())


def agent_faq(A):
    n = A['name']
    qs = [
        (f'How do I connect Capybaroar to {n}?', f'Open Settings in Capybaroar, then API and MCP, and press New key. Copy the MCP link and add it to {n}. {re.sub("<[^>]+>", "", A["body"])}'),
        ('Is it on every plan?', 'Yes. Every plan includes the MCP link. Plan limits like brands and channels still apply.'),
        (f'Will {n} post without asking me?', 'It saves drafts unless you ask it to schedule or post now. If a brand needs approval, posts wait for an owner, an admin or the client.'),
        ('Does it use my Capybaroar AI credits?', f'Writing in {n} uses {n}. Capybaroar credits are only spent when you make pictures or videos in Capybaroar, or use its own agent.'),
        ('Can it handle hundreds of posts?', 'Yes. It creates up to 25 posts per call, so a month of posts takes a few calls. Each post is checked on its own, so one bad post does not stop the rest.'),
        ('How do I disconnect it?', 'Delete the key in Settings, then API and MCP. The link stops working right away.'),
    ]
    return qs


LEAD = {  # one line for each app, about the way people use that app
    'chatgpt': 'Plan, write and schedule posts in the same chat where you already think things through. ChatGPT does the work, and your calendar fills up.',
    'claude': 'Hand Claude your notes, a link or an idea. It writes posts that sound like you and saves them to your calendar as drafts.',
    'claude-code': 'You just shipped something. Claude Code can read the changelog, write the launch posts and put them on your calendar without leaving the terminal.',
    'claude-cowork': 'Give Cowork a whole job, like a launch with three weeks of posts, and come back to a finished campaign on your calendar.',
    'codex': 'Turn what you just merged into posts. Codex reads the changelog, writes for each network and saves the drafts for you to check.',
    'cursor': 'Your changelog is already open. Ask the agent beside it for launch posts, and they land on your calendar as drafts.',
    'gemini-cli': 'Ask from your terminal. Gemini CLI reads the files in your folder, writes the posts and saves them to your calendar.',
    'github-copilot': 'Stay in VS Code. In Agent mode, Copilot turns your release notes into posts and saves them as drafts for every channel.',
    'windsurf': 'Ask Cascade to turn your latest release into posts. It writes one for each network and saves them to your calendar.',
    'perplexity': 'Perplexity is good at finding out what people ask. Let it turn those answers into posts, ready on your calendar.',
    'manus': 'Give Manus the whole plan as one task. It picks the photos, writes the posts and builds the campaign in Capybaroar.',
    'grok': 'Ask Grok what people are talking about, then have it draft your take and save it to your calendar.',
    'n8n': 'Build it once and let it run. A new product, article or row in a sheet can become a post in your queue.',
}


def agent_hero(key, A):
    n = H.escape(A['name'])
    return f'''<section class="hero f-hero a-hero">
{recook_parts.backdrop()}
<div class="wrap hero-text">
<p class="tag solid a-with">{AI.logo(key)}{n} and Capybaroar</p>
<h1>Run your socials <span class="dim">from {n}</span></h1>
<p class="lead">{LEAD[key]}</p>
<div class="cta"><a class="btn" href="https://app.capybaroar.com/settings?tab=api">Get my MCP link</a><a class="btn ghost" href="#connect-sec">See the setup</a></div>
<p class="note">On every plan. Set up in about two minutes.</p>
</div>
<div class="wrap"><div class="showcase f-show">{recook_parts.SWITCH}<div class="sc-card">{views.hero_views(*AI.hero_for(key))}</div></div></div>
</section>'''


def agent_body(key, A):
    n = H.escape(A['name'])
    b = ABODY.replace('{{V}}', AV).replace('{{NAME}}', n).replace('{{LOGO}}', ADATA['logos'][A['logo']])
    b = b.replace('<div class="agp" id="agp">', f'<div class="agp" id="agp" data-agent="{key}">', 1)
    b = b.replace('{{HERO}}', agent_hero(key, A)).replace('{{SETUP}}', AI.setup(key)).replace('{{EVERY}}', AI.everywhere(key))
    b = b.replace('{{TOUR}}', AI.tour(key, f'Your whole social media job, <span>one chat with {n}.</span>' if key != 'n8n' else 'Everything the app does, <span>from a workflow.</span>',
                                      f'{n} uses the same actions you have in Capybaroar, with the same checks. Here are six things people ask for.'))
    b = b.replace('{{PROMPTS}}', section('prompts', 'i-copy', 'Prompt library', 'Copy a prompt.', f'Paste it into {n}.', 'Swap the words in brackets for your own.', prompt_cards, gray=True))
    b += CLOSE.format(a='Your socials,', b='run from ' + n + '.')
    b += f'\n<script src="/agents.js?v={AV}" defer></script>\n'
    assert '{{' not in b
    return b


AGENT_URLS = []
for key, A in ADATA['agents'].items():
    if A.get('href'):  # a card that points at another page (the general /mcp guide)
        continue
    slug = '/' + key
    n = A['name']
    html = page(slug, 'mcp', f'Schedule social media posts from {n} | Capybaroar',
                f'Connect Capybaroar to {n} with one MCP link. Ask {n} to plan, write, check and schedule posts on Instagram, Pinterest, TikTok, LinkedIn and more. Included on every plan.',
                agent_body(key, A), agent_faq(A))
    open(P + key + '.html', 'w').write(html)
    AGENT_URLS.append(slug)

sm = open(P + 'sitemap.xml').read()
add = ''.join(f'  <url><loc>https://capybaroar.com{u}</loc></url>\n' for u in AGENT_URLS if f'capybaroar.com{u}<' not in sm)
if add:
    anchor = '  <url><loc>https://capybaroar.com/mcp</loc></url>\n'
    assert anchor in sm
    sm = sm.replace(anchor, anchor + add, 1)
    open(P + 'sitemap.xml', 'w').write(sm)
print('agent pages built:', len(AGENT_URLS))
