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
  connect.js, connect.css  the "Connect your AI" pop-up, opened by any link with data-connect
Pictures live in site/public/img/agents/ (Blazed Kitty product photos, used with the owner's permission).
Running cost: static files only, nothing added to the bill at Beta or Growth."""
import os, re, json, html as H
import ai_views as AI

AG = os.path.join(HERE, 'agents')
AV = '5'  # bump when agents.css or agents.js change, so browsers fetch the new files
ADATA = json.load(open(os.path.join(AG, 'agents.json')))
ABODY = open(os.path.join(AG, 'body.html')).read()
open(P + 'agents.css', 'w').write(open(os.path.join(AG, 'agents.css')).read())
open(P + 'agents.js', 'w').write('const DATA=' + json.dumps({k: v for k, v in ADATA.items() if k != 'plat'}, ensure_ascii=False, separators=(',', ':')) + ';\n' + open(os.path.join(AG, 'agents.js')).read())

# The "Connect your AI" pop-up (connect.js and connect.css, loaded by nav.js): the same steps as the pages below. When
# Capybaroar is in an app's directory, change that app's "go" in agents.json to ["Add to Claude", "<listing link>"].
# Bump V at the top of site/public/nav.js when these files or agents.json change.
CX_ORDER = [('Assistants', ['claude', 'chatgpt', 'claude-cowork', 'grok', 'perplexity', 'manus']),
            ('Coding tools', ['claude-code', 'cursor', 'codex', 'github-copilot', 'gemini-cli', 'windsurf']),
            ('Automation', ['n8n', 'mcp'])]
assert sorted(k for _, ks in CX_ORDER for k in ks) == sorted(ADATA['agents'])
CX = {'groups': CX_ORDER, 'logos': ADATA['logos'], 'keys': AI.KEYS, 'prompt': AI.TEACH,
      'apps': {k: {**{f: A[f] for f in ('name', 'logo', 'ink', 'title', 'auth', 'body', 'where', 'code', 'go', 'signin', 'note') if f in A}, 'ask': AI.ask(k), 'page': A.get('href') or '/' + k} for k, A in ADATA['agents'].items()}}
open(P + 'connect.css', 'w').write(open(os.path.join(AG, 'connect.css')).read())
open(P + 'connect.js', 'w').write('var CONNECT=' + json.dumps(CX, ensure_ascii=False, separators=(',', ':')) + ';\n' + open(os.path.join(AG, 'connect.js')).read())


def agent_faq(key, A):
    n = A['name']
    qs = [
        (f'How do I connect Capybaroar to {n}?', AI.how(key)),
        ('Is it on every plan?', 'Yes. Every plan includes the MCP link. Plan limits like brands and channels still apply.'),
        (f'Will {n} post without asking me?', 'It saves drafts unless you ask it to schedule or post now. If a brand needs approval, posts wait for an owner, an admin or the client.'),
        (f'Can {n} use my YouTube channel?', f"No. YouTube stays inside Capybaroar, so {n} can't see your YouTube channel, videos, comments or results, and can't post or reply there. A person on your team reviews every YouTube upload and reply in Capybaroar."),
        ('Does it use my Capybaroar AI credits?', f'Writing in {n} uses {n}. Capybaroar credits are only spent when you make pictures or videos in Capybaroar, or use its own agent.'),
        ('Can it handle hundreds of posts?', 'Yes. It creates up to 25 posts per call, so a month of posts takes a few calls. Each post is checked on its own, so one bad post does not stop the rest.'),
        ('How do I disconnect it?', 'In Capybaroar, open Settings, then API and MCP, and ' + ('remove it from Connected apps. It stops working right away.' if A['auth'] == 'signin' else 'delete the key. The link stops working right away.')),
    ]
    return qs


LEAD = {  # one line for each app, about the way people use that app
    'chatgpt': 'Plan and schedule posts in the chat you already use.',
    'claude': 'Hand Claude an idea, and find the posts on your calendar.',
    'claude-code': 'Turn what you just shipped into launch posts, right from the terminal.',
    'claude-cowork': 'Hand over a whole launch, and come back to a finished campaign.',
    'codex': 'Turn what you just merged into posts for every network.',
    'cursor': 'Your changelog is already open. Ask for the launch posts beside it.',
    'gemini-cli': 'Ask from your terminal, and the drafts land on your calendar.',
    'github-copilot': 'Turn your release notes into posts without leaving VS Code.',
    'windsurf': 'Ask Cascade to turn your latest release into posts.',
    'perplexity': 'Turn the questions people ask into posts that answer them.',
    'manus': 'Give Manus the whole plan, and get a campaign back.',
    'grok': 'See what people are talking about, then post your take.',
    'n8n': 'Build it once, and every new product can become a post.',
}


def agent_hero(key, A):
    n = H.escape(A['name'])
    return f'''<section class="hero f-hero a-hero">
{recook_parts.BACKDROP}
<div class="wrap hero-text">
<p class="tag solid a-with">{AI.logo(key)}{n} and Capybaroar</p>
<h1>Run your socials <span class="dim">from {n}</span></h1>
<p class="lead">{LEAD[key]}</p>
<div class="cta"><a class="btn" href="#connect-sec" data-connect="{key}">Connect {n}</a><a class="btn ghost" href="#connect-sec">See the setup</a></div>
<p class="note">On every plan. Set up in about two minutes.</p>
</div>
<div class="wrap"><div class="showcase f-show">{recook_parts.SWITCH}<div class="sc-card">{views.hero_views(*AI.hero_for(key))}</div></div></div>
</section>'''


def agent_body(key, A):
    n = H.escape(A['name'])
    b = ABODY.replace('{{V}}', AV).replace('{{NAME}}', n).replace('{{LOGO}}', ADATA['logos'][A['logo']])
    b = b.replace('<div class="agp" id="agp">', f'<div class="agp" id="agp" data-agent="{key}">', 1)
    b = b.replace('{{HERO}}', agent_hero(key, A)).replace('{{SETUP}}', AI.setup(key)).replace('{{EVERY}}', AI.everywhere(key))
    b = b.replace('{{TOUR}}', AI.tour(key, f'Ask {n}. <span>See it in Capybaroar.</span>'))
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
                agent_body(key, A), agent_faq(key, A))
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
