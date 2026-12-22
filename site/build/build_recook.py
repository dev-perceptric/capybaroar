"""The homepage's features, line figures and layout. Runs last, from build_home_v2.py, on the finished index.html.

- Hero: two scheduled posts on each side, a calendar drifting behind, and one switch for all motion.
- Networks become one moving row, and every feature gets a tile with a small live view of the app (home_tiles.py).
- The AI section keeps three chat cards. "For builders" and "Who it's for" follow. The MCP setup guide lives on /mcp.
- Pricing keeps the slider and the plans, with a line figure on each plan and each plan's list folded.

Every claim here comes from the app: networks.ts, billing.ts (approvals are on Pro and Agency), bulk.ts, api/events.ts and
/api. Check the code before adding one. The four hero photos are in public/img/photos (Burst, credited in the footer).
Figures are in public/figures (figure.js loads them, home-v3.css colors them).
Change this file and run python3 site/build/build_home_v2.py; index.html is written over on every build.
"""
import os, re
import home_tiles
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, '..', 'public', 'index.html')
VER = '4'  # bump when home-v3.css, views.css or figures/ change, so browsers fetch the new files
ASSETS = f'<link rel="stylesheet" href="/views.css?v={VER}">\n'
FIGURES = f'<script type="module" src="/figures/figure.js?v={VER}"></script>\n'


def ico(name):
    return f'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><use href="#{name}"/></svg>'


def fig(name, cls=''):
    return f'<div class="fg {cls}" data-fig="{name}" aria-hidden="true"></div>'


def photo(name, alt, w, h, cls='', first=False):
    load = 'fetchpriority="high"' if first else 'loading="lazy"'
    return f'<img class="ph {cls}" src="/img/photos/{name}.webp" alt="{alt}" width="{w}" height="{h}" {load}>'


# ---------- Hero ----------
NETS = [('instagram', 'Instagram', '/instagram-post-scheduler'), ('tiktok', 'TikTok', '/tiktok-scheduler'),
        ('youtube', 'YouTube', '/youtube-video-scheduler'), ('facebook', 'Facebook', '/facebook-post-scheduler'),
        ('linkedin', 'LinkedIn', '/linkedin-post-scheduler'), ('x', 'X', '/x-post-scheduler'),
        ('threads', 'Threads', '/threads-scheduler'), ('bluesky', 'Bluesky', '/bluesky-scheduler'),
        ('pinterest', 'Pinterest', '/pinterest-pin-scheduler'), ('mastodon', 'Mastodon', '/mastodon-scheduler'),
        ('discord', 'Discord', '/discord-message-scheduler'), ('telegram', 'Telegram', '/social-media-scheduler'),
        ('wordpress', 'WordPress', '/social-media-scheduler')]


def sheet(only=None):
    """The calendar behind the headline: eight weeks, drawn twice so the drift has no seam. only: one network's posts."""
    weeks = ''
    for r in range(8):
        cells = ''
        for c in range(7):
            k = (r * 5 + c * 3) % 11
            post = ''
            if k in (0, 2, 5, 8):
                net = only or NETS[(r * 7 + c * 4) % len(NETS)][0]
                hot = ' hot' if (r, c) in ((1, 5), (3, 1), (5, 6), (6, 0)) else ''
                post = f'<b class="{hot.strip()}"><svg><use href="#n-{net}"/></svg><u style="width:{44 + (r * 13 + c * 17) % 40}%"></u></b>'
            cells += f'<i><s></s>{post}</i>'
        weeks += f'<div>{cells}</div>'
    return f'<div class="sheet" aria-hidden="true"><div class="sheet-in"><div class="sheet-mv">{weeks}{weeks}</div></div></div>'


def backdrop(only=None):
    """What sits behind a headline on every page that has one: a soft yellow, then the drifting calendar."""
    return '<div class="hero-bg v-bg" aria-hidden="true"></div>\n' + sheet(only)


def post(name, net, when):
    """A post waiting to go out: a photo, its network and its time. Only decoration, so screen readers skip it."""
    return (f'<div class="pt">{photo(name, "", 360, 360, first=True)}'
            f'<p><svg><use href="#n-{net}"/></svg>{when}</p></div>')


SIDES = ('<div class="h-side" aria-hidden="true">'
         + '<div class="h-ps h-pl">' + post('dog', 'instagram', 'Mon 9:00') + post('cake', 'pinterest', 'Tue 12:30') + '</div>'
         + '<div class="h-ps h-pr">' + post('mic', 'youtube', 'Thu 6:00') + post('pineapples', 'tiktok', 'Fri 8:15') + '</div></div>')
SWITCH = ('<button class="h-mo" type="button" data-motion aria-label="Pause motion"><svg viewBox="0 0 24 24" aria-hidden="true">'
          '<g class="on"><rect x="7" y="5.5" width="3.4" height="13" rx="1"/><rect x="13.6" y="5.5" width="3.4" height="13" rx="1"/></g>'
          '<path class="off" d="M8.5 5.8v12.4a.8.8 0 0 0 1.2.7l9.4-6.2a.8.8 0 0 0 0-1.4L9.7 5.1a.8.8 0 0 0-1.2.7z"/></svg></button>')


def row(hidden=False):
    off = ' tabindex="-1"' if hidden else ''
    items = ''.join(f'<li><a href="{h}"{off}><svg aria-hidden="true"><use href="#n-{n}"/></svg>{t}</a></li>' for n, t, h in NETS)
    return f'<ul{" aria-hidden=true" if hidden else ""}>{items}</ul>'


NETROW = f'''<!-- Networks -->
<section id="networks" class="nr" aria-label="Networks">
<p>Write once, and post to the places your people already are</p>
<div class="nr-w"><div class="nr-mv">{row()}{row(True)}</div></div>
</section>'''

# ---------- Every feature, with a small live view of it (home_tiles.py) ----------
tiles = f"""<!-- Every feature -->
<section id="everything" class="band-gray" aria-labelledby="feat-title">
<div class="wrap">
<header class="head">
<p class="tag">{ico("i-grid")}Everything in one place</p>
<h2 id="feat-title">One workspace for all 14 networks. <span>Plan, approve and post together.</span></h2>
</header>
<div class="bt">{home_tiles.html()}
</div>
</div>
</section>"""

# ---------- For builders ----------
CURL = """curl https://app.capybaroar.com/api/v1/posts \\
  -H "Authorization: Bearer cbr_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "channel_ids": ["CHANNEL_ID"],
    "text": "We just shipped the new calendar.",
    "publish_at": "2027-01-12T09:00:00-05:00",
    "mode": "schedule"
  }'"""
build = f"""<!-- For builders -->
<section id="builders" aria-labelledby="build-title">
<div class="wrap bd2">
<div class="bd2-tx">
<p class="tag">{ico("i-link")}For builders</p>
<h2 id="build-title">Build on the same calendar. <span>API, MCP and webhooks.</span></h2>
<p>Your scripts and your AI agents use the same calendar as your team, so everyone sees what's planned. It all comes with every plan.</p>
<dl><div><dt>REST API</dt><dd>Posts, media, queue, inbox and analytics</dd></div><div><dt>MCP server</dt><dd>For Claude, ChatGPT, Cursor and more</dd></div><div><dt>Webhooks</dt><dd>Hear when a post goes out, fails or gets approved</dd></div></dl>
<p class="bd2-go"><a class="btn" href="/api">Read the API docs</a><a class="btn ghost" href="/mcp">Set up MCP</a></p>
</div>
<div class="bd2-code"><p><b>Schedule a post</b><span>cURL</span></p><pre tabindex="0" aria-label="Example request"><code>{CURL.replace('"', "&quot;")}</code></pre><p class="bd2-ok">{ico("i-check-circle")}Goes on your calendar for Jan 12 at 9:00 AM</p></div>
</div>
</section>"""

# ---------- Who it's for ----------
WHO = [
    ('i-user', 'Solo creators', 'Plan weeks of Reels, TikToks and posts in one sitting, or let your agent draft them and fill your queue.', 'See the agent', '/ai-social-media-agent'),
    ('i-layers', 'Founders with a few brands', 'Give each brand its own channels, calendar and voice, and reach all of them from one login.', 'See brands and teams', '/brands-and-teams'),
    ('i-users', 'Agencies and teams', 'Give each person a role, get client approval from a link and send reports with your logo on them.', 'See approvals', '/post-approval'),
    ('i-bot', 'AI builders', 'Connect Claude, ChatGPT or your own code, and let it plan and post through the API or MCP.', 'See the API', '/api'),
]
who = f"""<!-- Who it's for -->
<section id="who" aria-labelledby="who-title">
<div class="wrap">
<header class="head">
<p class="tag">{ico("i-users")}Who it's for</p>
<h2 id="who-title">One tool. <span>However you post.</span></h2>
</header>
<div class="wh-grid">{"".join(f"""
<article class="wh">{ico(i)}<h3>{t}</h3><p>{d}</p><a href="{href}">{link}{ico("i-arrow")}</a></article>""" for i, t, d, link, href in WHO)}
</div>
</div>
</section>"""
PLAN_FIGS = ['month', 'capy', 'bell', 'doors']  # Solo's calendar, Creator's AI helper, Pro's approvals, Agency's clients


# ---------- Assemble ----------
def one(doc, old, new):
    assert doc.count(old) == 1, f'expected once, found {doc.count(old)}: {old[:70]}'
    return doc.replace(old, new)


def section(doc, start):
    """Where the section that opens with this text starts and ends."""
    a = doc.index(start)
    return a, doc.index('</section>', a) + len('</section>')


def recook(doc):
    if '/home-v3.css' in doc:
        return doc
    # hero
    doc = one(doc, '<div class="hero-bg dots" aria-hidden="true"></div>', '<div class="hero-bg" aria-hidden="true"></div>\n' + sheet() + '\n' + SIDES)
    doc = one(doc, '<div class="showcase" id="features">', '<div class="showcase" id="features">\n' + SWITCH)
    # the AI section keeps three cards: plan a week, make pictures, see what's working
    a, b = section(doc, '<section id="ai"')
    ai = doc[a:b]
    cards = re.findall(r'<!-- \d [^>]*-->\n<article class="ai-card">.*?</article>', ai, re.S)
    assert len(cards) == 6, f'expected six AI cards, found {len(cards)}'
    g0, g1 = ai.index(cards[0]), ai.index(cards[5]) + len(cards[5])
    ai = ai[:g0] + '\n\n'.join(cards[i] for i in (0, 3, 2)) + ai[g1:]
    ai = one(ai, '<div class="ai-grid">', '<div class="ai-grid three">')
    # networks and the setup guide make room for the row and the features
    a2, _ = section(doc, '<!-- Networks -->')
    _, b2 = section(doc, '<section id="mcp"')
    doc = doc[:a] + NETROW + '\n\n' + tiles + '\n\n' + ai + '\n\n' + build + '\n\n' + who + '\n\n' + doc[a2:a2] + doc[b2:].lstrip('\n')
    # pricing
    a, b = section(doc, '<section id="pricing"')
    pr = doc[a:b].replace('<section id="pricing" class="band-gray"', '<section id="pricing"')
    pr, n = re.subn(r'<p class="plus">(.*?)</p>\n(<ul class="checks pfeats">.*?)\n</article>', r'<details class="pz-more"><summary>\1</summary>\2</details>\n</article>', pr, flags=re.S)
    assert n == 4, f'expected four plans, found {n}'
    figs = iter(PLAN_FIGS)
    pr, n = re.subn(r'<div class="pz-scene">.*?</div>(?=\n<p class="price">)', lambda m: '<div class="pz-fig">' + fig(next(figs)) + '</div>', pr, flags=re.S)
    assert n == 4, f'expected four plan scenes, found {n}'
    i, j = pr.index('<div class="pz-every">'), pr.index('<p class="v2-compare">')
    doc = doc[:a] + pr[:i] + pr[j:] + doc[b:]
    # closing
    a = doc.index('<footer class="foot">')
    z = doc.rindex('</div>', a, doc.index('</footer>', a))
    doc = doc[:z] + ('<p class="foot-ph">Some photos are from <a href="https://burst.shopify.com" rel="nofollow noopener" target="_blank">Burst</a>.</p>\n') + doc[z:]
    # files
    doc = doc.replace('</head>', ASSETS + f'<link rel="stylesheet" href="/home-v3.css?v={VER}">\n</head>', 1)
    doc = re.sub(r'/(motion|home)\.css\?v=(\d+)', r'/\1.css?v=\2h', doc)
    doc = re.sub(r'/(site|motion)\.js\?v=(\d+)', r'/\1.js?v=\2h', doc)  # both answer the motion switch
    return one(doc, '</body>', FIGURES + '</body>')


PLAIN = '<div class="hero-bg dots" aria-hidden="true"></div>'
SYMBOLS = {}
SOFT = '<div class="hero-bg v-bg" aria-hidden="true"></div>'
DOC_FIGS = {'api': 'tokens', 'security': 'doors', 'privacy': 'doors', 'terms': 'bricks', 'data-deletion': 'bell', 'subprocessors': 'domino'}
HUBS = {'tools': 'tokens', 'blog': 'bubbles', 'social-media-terms': 'bricks'}


def finish(slug, doc):
    """Every other page: the soft headline background, a line figure where it fits, the shared files and one motion switch.
    Safe to run again, because pricing, api and the legal pages are written by hand and keep what they got last time."""
    if slug in HUBS and 'v-bg' not in doc:
        doc = doc.replace(PLAIN, SOFT, 1)
        doc = re.sub(r'(<div class="wrap hero-text">\n)', lambda m: m.group(1) + fig(HUBS[slug], 'hb-fg') + '\n', doc, count=1)
    if slug in DOC_FIGS and 'doc-fg' not in doc:
        doc = doc.replace('<h1', fig(DOC_FIGS[slug], 'doc-fg') + '\n<h1', 1)
    doc = doc.replace(PLAIN, SOFT)
    # the menu is shared, but hand-written pages carry their own small icon list: add the ones they lack
    have, need = set(re.findall(r'<symbol[^>]* id="([^"]+)"', doc)), sorted(set(re.findall(r'href="#([ina]-[a-z0-9-]+)"', doc)))
    add = ''.join(SYMBOLS[k] for k in need if k not in have and k in SYMBOLS)
    if add:
        i = doc.index('<symbol') if '<symbol' in doc else -1
        doc = doc[:i] + add + doc[i:] if i > 0 else doc.replace('<body>', '<body>\n<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + add + '</svg>', 1)
    if 'data-fig=' not in doc and 'v-bg' not in doc:
        return doc
    if 'data-fig=' in doc and 'data-motion' not in doc:
        a = doc.index('<div class="foot-base">') + len('<div class="foot-base">')
        doc = doc[:a] + SWITCH.replace('class="h-mo"', 'class="h-mo ft-mo"') + doc[a:]
    doc = re.sub(r'<link rel="stylesheet" href="/views\.css[^>]*>\n|<script type="module" src="/figures/figure\.js[^>]*></script>\n', '', doc)
    doc = doc.replace('</head>', ASSETS + '</head>', 1)
    return doc.replace('</body>', FIGURES + '</body>', 1) if 'data-fig=' in doc else doc


def run():
    s = open(PAGE, encoding='utf-8').read()
    t = recook(s)
    open(PAGE, 'w', encoding='utf-8').write(t)
    print('homepage recooked:', len(t), 'bytes')
    import glob
    root, k = os.path.dirname(PAGE), 0
    SYMBOLS.update((re.search(r' id="([^"]+)"', x).group(1), x) for x in re.findall(r'<symbol.*?</symbol>', t, re.S))
    for f in sorted(glob.glob(root + '/**/*.html', recursive=True)):
        if f == PAGE:
            continue
        s = open(f, encoding='utf-8').read()
        t = finish(os.path.relpath(f, root)[:-5], s)
        if t != s:
            open(f, 'w', encoding='utf-8').write(t); k += 1
    print('other pages finished:', k)


if __name__ == '__main__':
    run()
