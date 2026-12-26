"""Landing page parts shared by every feature page and network page. Run from build_pages.py (exec), after its helpers.

- tour(rows): the feature tour as a scrollable zigzag. Rows alternate sides on their own, so every page is symmetric.
- how_band(...): the four steps on a network page, as titles beside a line figure.
- pricing_band(): the four plans at a glance, with a monthly and yearly switch. Prices and limits match src/lib/billing.ts.
- mcp_live(spec): a live demo of an AI app working in Capybaroar, on the agent page. Only real MCP tools are shown
  (src/lib/api/mcp.ts), and every result is something those tools can do.
- landing_parts(slug, key, body): puts the parts into a page body. page() calls it.

Behavior lives in site/public/landing.js and the look in site/public/landing.css (both written by hand).
Running cost: static files only, nothing added to the bill at Beta or Growth."""
import views  # the detailed app views
import build_recook as recook_parts  # line figures, the drifting calendar and the motion switch
import json as _json, os as _os, html as _H

LV = '6'  # bump when landing.css or landing.js change
LANDING_CSS = f'<link rel="stylesheet" href="/landing.css?v={LV}">'
LANDING_JS = f'<script src="/landing.js?v={LV}" defer></script>'
_ALOGOS = _json.load(open(_os.path.join(_os.path.dirname(HOME_BASE), 'agents', 'agents.json')))['logos']


# ---------------------------------------------------------------------------------------------------------------
# 1. Zigzag tour
# ---------------------------------------------------------------------------------------------------------------
def tour(rows, which, widths=None):
    """The feature tour: every row becomes a tile with a detailed view of the app (views.py). which: the page's path, or its views."""
    page = isinstance(which, str)
    return views.tiles(rows, views.VIEWS[which] if page else which, widths or (views.WIDTHS_FOR.get(which) if page else None))


# ---------------------------------------------------------------------------------------------------------------
# 2. How it works
# ---------------------------------------------------------------------------------------------------------------


HOW_FIG = {'sched': 'month', 'inbox': 'bubbles', 'ana': 'bricks', 'bio': 'doors', 'mcp': 'tokens', 'cal': 'month', 'queue': 'domino', 'bulk': 'bricks', 'media': 'doors',
           'auto': 'domino', 'reports': 'bricks', 'teams': 'doors', 'approve': 'bell', 'ai': 'tokens', 'agent': 'capy'}


def how_list(steps):
    lis = ''.join(f'<li><span class="hs-n">{k + 1}</span><div><h3>{t}</h3></div>{ico(i)}</li>' for k, (i, t, d) in enumerate(steps))
    return f'<ol class="hs">{lis}</ol>'


def how_band(a, b, steps, figure):
    """How it works: the headline over a line figure, and the steps beside them."""
    return f'''<section id="how" class="band-gray" aria-labelledby="how-title">
<div class="wrap hs-wrap">
<div class="hs-tx"><h2 id="how-title">{a} <span>{b}</span></h2>
{recook_parts.fig(figure)}</div>
{how_list(steps)}
</div>
</section>'''


# ---------------------------------------------------------------------------------------------------------------
# 3. Pricing
# ---------------------------------------------------------------------------------------------------------------
PLANS = [  # src/lib/billing.ts
    ('solo', 'Solo', 15, 144, '5 channels', 'Start free'),
    ('creator', 'Creator', 29, 276, '10 channels', 'Start free'),
    ('pro', 'Pro', 49, 468, '30 channels', 'Start free'),
    ('agency', 'Agency', 99, 948, '100 channels', 'Start free'),
]


def pricing_band():
    """The four plans at a glance. The full lists are on /pricing."""
    cards = ''
    for (pid, name, m, y, channels, cta), figure in zip(PLANS, recook_parts.PLAN_FIGS):
        hot = pid == 'pro'
        price = (f'<p class="pr-price"><span class="pr-m">${m}<small>/ month</small></span>'
                 f'<span class="pr-y">${y // 12}<small>/ month</small></span></p>'
                 f'<p class="pr-save"><span class="pr-m">Billed monthly</span><span class="pr-y">${y:,} billed yearly</span></p>')
        cards += (f'<article class="pr-card{" pr-hot" if hot else ""}"><div class="pz-fig">{recook_parts.fig(figure)}</div>{"<span class=pr-badge>Most popular</span>" if hot else ""}<h3>{name}</h3><p class="pr-line">{channels}</p>{price}'
                  f'<a class="btn{"" if hot else " ghost"}" href="https://app.capybaroar.com/signup">{cta}</a></article>')
    seg = ('<div class="pr-seg" role="group" aria-label="Billing period"><button type="button" data-per="m" aria-pressed="false">Monthly</button>'
           '<button type="button" class="on" data-per="y" aria-pressed="true">Yearly<em>Save 20%</em></button></div>')
    return f'''<section id="pricing" class="pr-sec band-gray" aria-labelledby="pricing-title">
<div class="wrap">
<header class="head">
<h2 id="pricing-title">Try any plan free <span>for 14&nbsp;days.</span></h2>
</header>
{seg}
<div class="pr-grid" data-per="y">{cards}</div>
<p class="pr-more"><a href="/pricing">Compare every feature{ico("i-arrow")}</a></p>
</div>
</section>'''


# ---------------------------------------------------------------------------------------------------------------
# 4. Live MCP demo
# ---------------------------------------------------------------------------------------------------------------
APPS = [('claude', 'Claude', '<svg class="ml-lg"><use href="#a-claude"/></svg>'),
        ('chatgpt', 'ChatGPT', '<svg class="ml-lg"><use href="#a-chatgpt"/></svg>'),
        ('cursor', 'Cursor', '<svg class="ml-lg"><use href="#a-cursor"/></svg>'),
        ('gemini', 'Gemini', '<span class="ml-lg">' + _ALOGOS['gemini'] + '</span>')]
DAYS5 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']


BG = [(1, 'facebook', 'Weekend hours'), (3, 'youtube', 'Oven tour'), (4, 'pinterest', 'Recipe card')]


def _week(items, state='Draft', cls='', bg=BG):
    cols = ''
    for d, day in enumerate(DAYS5):
        old = ''.join(f'<span class="ml-ev ml-old"><span class="ml-ns">{net(n)}</span><b>{t}</b><em class="badge green">Scheduled</em></span>' for dd, n, t in bg if dd == d)
        its = old + ''.join(f'<span class="ml-ev" data-r><span class="ml-ns">{"".join(net(x) for x in (n if isinstance(n, list) else [n]))}</span><b>{t}</b><em class="badge {cls}">{state}</em></span>'
                      for dd, n, t in items if dd == d)
        cols += f'<div class="ml-col"><small>{day}</small>{its}</div>'
    return f'<div class="ml-week">{cols}</div>'


AGENT_ASK = (  # prompt, tools (name, result), reply, view (label, icon) and the Capybaroar side
    'Plan next week for our 3 clients and save everything as drafts.',
    [('list_brands', '3 brands'), ('list_channels', '9 channels'), ('create_posts', '15 drafts saved')],
    'Done. 15 drafts are on the calendar, 5 for each client.', ('Calendar', 'i-calendar'),
    _week([(0, 'instagram', 'Crumb: rye is back'), (0, 'linkedin', 'Gym: new coach'), (1, 'pinterest', 'Bloom: wedding ideas'), (2, 'tiktok', 'Crumb: shaping'),
           (3, 'youtube', 'Gym: 5 min warmup'), (4, 'instagram', 'Bloom: Friday flowers')]))


def mcp_live(spec):
    prompt, tools, reply, (vlabel, vicon), side = spec
    tabs = ''.join(f'<button type="button" class="ml-tab{" on" if k == 0 else ""}" data-app="{a}" aria-pressed="{"true" if k == 0 else "false"}">{lg}<span>{n}</span><i></i></button>'
                   for k, (a, n, lg) in enumerate(APPS))
    bar_logos = ''.join(f'<span class="ml-who" data-app="{a}"{"" if k == 0 else " hidden"}>{lg}<b>{n}</b></span>' for k, (a, n, lg) in enumerate(APPS))
    tl = ''.join(f'<div class="ml-tool" data-t><span class="ml-st"><span class="ml-spin"></span>{ico("i-check")}</span><code>{t}</code><em>{r}</em></div>' for t, r in tools)
    return f'''<section id="mcp-live" class="ml-sec" aria-labelledby="ml-title">
<div class="wrap">
<header class="head">
<h2 id="ml-title">Or ask your own AI. <span>It happens in Capybaroar.</span></h2>
</header>
<div class="ml-tabs" role="group" aria-label="Pick an AI app">{tabs}</div>
<div class="ml dots" data-ml>
<div class="ml-ai ml-app-claude">
<div class="ml-bar">{bar_logos}<span class="ml-conn">{ico("i-check")}Capybaroar connected</span></div>
<div class="ml-chat">
<p class="ml-me" data-c>{_H.escape(prompt)}</p>
<p class="ml-using" data-c><span class="ai-dot"></span><span class="ml-uw">Working in Capybaroar</span><span class="ml-uk">Used Capybaroar</span></p>
<div class="ml-tools">{tl}</div>
<p class="ml-say" data-c>{_H.escape(reply)}</p>
</div>
<div class="ml-input"><span class="ml-type"></span><span class="ml-send">{ico("i-send")}</span></div>
</div>
<div class="ml-wire" aria-hidden="true"><span class="ml-line"><i class="ml-pulse p1"></i><i class="ml-pulse p2"></i></span><span class="ml-hub">MCP</span></div>
<div class="ml-cap">
<div class="ml-bar"><img src="/icon.svg" alt="" width="18" height="18"><b>Capybaroar</b><span class="ml-view">{ico(vicon)}{vlabel}</span></div>
<div class="ml-body">{side}</div>
<div class="ml-status"><span class="ai-dot"></span><span class="ml-s0">Waiting for your AI</span><span class="ml-s1">Your AI is working</span><span class="ml-s2">Saved</span></div>
</div>
</div>
<div class="ml-foot"><a class="btn" href="/mcp" data-connect>Connect your AI{ico("i-arrow")}</a></div>
</div>
</section>'''


# ---------------------------------------------------------------------------------------------------------------
# 5. Put it together
# ---------------------------------------------------------------------------------------------------------------


def _before_closing(body, part):
    i = body.find('<section class="closing"')
    return body[:i] + part + body[i:] if i >= 0 else body + part


def landing_parts(slug, key, body):
    """Adds the plans to a landing page body, and the live AI demo to the agent page. Blog posts and glossary pages stay as they are."""
    if not ('<section id="tour"' in body or 'id="connect-sec"' in body):
        return body
    if key == 'agent':
        body = _before_closing(body, mcp_live(AGENT_ASK))
    if 'id="pricing"' not in body:
        body = _before_closing(body, pricing_band())
    return body
