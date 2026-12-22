"""The homepage's people, line figures and shorter layout. Runs last, from build_home_v2.py, on the finished index.html.

- Hero: two scheduled posts on each side, a calendar drifting behind, and one switch for all motion. No line figures here:
  the capybara sits over the photo wall and the desk calendar over the plans.
- Networks become one moving row. The AI section keeps three chat cards, and the MCP setup guide lives on /mcp.
- "Built for you" and "Plan, post, reply" come back as photo cards and figure cards. A moving wall of photos shows who posts.
- Pricing keeps the slider and the plans, with each plan's list folded. The feature grid under it is covered above.

Photos are in public/img/photos (Burst, credited in the footer). The people in them aren't customers, so the
page never gives them a name or a quote. Figures are in public/figures (figure.js loads them, home-v3.css colors them).
Change this file and run python3 site/build/build_home_v2.py; index.html is written over on every build.
"""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, '..', 'public', 'index.html')
VER = '1'  # bump when home-v3.css or figures/ change, so browsers fetch the new files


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


def sheet():
    """The calendar behind the headline: eight weeks, drawn twice so the drift has no seam."""
    weeks = ''
    for r in range(8):
        cells = ''
        for c in range(7):
            k = (r * 5 + c * 3) % 11
            post = ''
            if k in (0, 2, 5, 8):
                net = NETS[(r * 7 + c * 4) % len(NETS)][0]
                hot = ' hot' if (r, c) in ((1, 5), (3, 1), (5, 6), (6, 0)) else ''
                post = f'<b class="{hot.strip()}"><svg><use href="#n-{net}"/></svg><u style="width:{44 + (r * 13 + c * 17) % 40}%"></u></b>'
            cells += f'<i><s></s>{post}</i>'
        weeks += f'<div>{cells}</div>'
    return f'<div class="sheet" aria-hidden="true"><div class="sheet-in"><div class="sheet-mv">{weeks}{weeks}</div></div></div>'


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

# ---------- Built for you ----------
WHO = [
    ('podcaster', 'A woman in headphones laughing into a podcast microphone', 760, 680, 'i-user', 'Creators', 'Post every day without living on your phone.',
     'See your best times from your own results, and make pictures and short videos as you go.', 'See AI Studio', '/ai-studio'),
    ('agency', 'Two women laughing over a laptop in a meeting room', 760, 680, 'i-users', 'Agencies', 'Every client in one calendar, with their own brand.',
     'Your clients approve posts from a link, so they never need another account.', 'See brands and teams', '/brands-and-teams'),
    ('cafe', 'A café owner in an apron, smiling with her arms crossed', 760, 680, 'i-spark', 'Small business', 'A week of posts from one message.',
     "Tell the agent what's new, and it writes a week of drafts for you to check.", 'See the agent', '/ai-social-media-agent'),
    ('team', 'A team planning around a table full of laptops and charts', 760, 680, 'i-layers', 'Teams', 'Launches your whole team can work on.',
     'Give each person a role, and keep every launch post together in one campaign.', 'See approvals', '/post-approval'),
]
WALL = [
    [('bakery', 'instagram', 'Bakeries'), ('talk', 'youtube', 'Podcasters'), ('barber', 'tiktok', 'Barbers'), ('photographer', 'pinterest', 'Photographers'),
     ('burger', 'facebook', 'Restaurants'), ('fitness', 'instagram', 'Fitness studios'), ('music', 'tiktok', 'Musicians'), ('poodle', 'threads', 'Pet shops'),
     ('artist', 'bluesky', 'Designers')],
    [('coffee', 'instagram', 'Coffee shops'), ('streamer', 'discord', 'Streamers'), ('boutique', 'facebook', 'Boutiques'), ('skate', 'tiktok', 'Skaters'),
     ('makeup', 'youtube', 'Makeup artists'), ('dinner', 'instagram', 'Caterers'), ('concert', 'x', 'Event teams'), ('travel', 'pinterest', 'Travel creators'),
     ('skincare', 'threads', 'Skincare brands')],
]


def wall_row(items, hidden=False):
    lis = ''.join(f'<li>{photo(p, "", 440, 550)}<span><svg aria-hidden="true"><use href="#n-{n}"/></svg>{t}</span></li>' for p, n, t in items)
    return f'<ul{" aria-hidden=true" if hidden else ""}>{lis}</ul>'


wall = '<div class="wl">' + ''.join(f'<div class="wl-mv">{wall_row(w)}{wall_row(w, True)}</div>' for w in WALL) + '</div>'
who = f'''<!-- Built for you -->
<section id="who" aria-labelledby="who-title">
<div class="wrap">
<header class="head">
<p class="tag">{ico("i-users")}Built for you</p>
<h2 id="who-title">One tool. <span>However you post.</span></h2>
</header>
<div class="wh-grid">{"".join(f"""
<article class="wh">{photo(p, alt, w, h)}<div class="wh-tx"><p class="wh-k">{ico(i)}{k}</p><h3>{t}</h3><p>{d}</p><a href="{href}">{link}{ico("i-arrow")}</a></div></article>""" for p, alt, w, h, i, k, t, d, link, href in WHO)}
</div>
</div>
{fig("capy", "sec-fg wl-fg")}
<h3 class="wl-t">For whatever you bake, film, play or sell</h3>
{wall}
</section>'''

# ---------- Plan, post, reply ----------
DO = [
    ('domino', 'Posting queue', 'Set your times once', 'Each new post takes the next open time, so your week keeps filling up.', '/posting-queue'),
    ('bubbles', 'Inbox', 'Every comment in one list', 'Answer comments and mentions without switching apps. You can start from a suggested reply.', '/social-media-inbox'),
    ('bell', 'Approvals', 'A clear yes before it goes out', "A post that's waiting for approval stays put until your client or teammate says yes.", '/post-approval'),
    ('tokens', 'Analytics', 'Know your best times', 'Compare reach and engagement for every channel, so you know what to make more of.', '/social-media-analytics'),
    ('doors', 'Link in bio', 'One page for every link', 'Send people to your shop, your videos and your latest posts, and see what they tap.', '/link-in-bio'),
    ('bricks', 'API and MCP', 'Build on top of it', 'Connect your own tools with the REST API, webhooks and MCP. They come with every plan.', '/api'),
]
does = f'''<!-- Plan, post, reply -->
<section id="everything" class="band-gray" aria-labelledby="feat-title">
<div class="wrap">
<header class="head">
<p class="tag">{ico("i-grid")}Everything in one place</p>
<h2 id="feat-title">Plan, post, reply. <span>Then see what worked.</span></h2>
</header>
<div class="do-grid">{"".join(f"""
<a class="do" href="{href}">{fig(f)}<span class="do-tx"><small>{k}</small><b>{t}</b><span>{d}</span></span></a>""" for f, k, t, d, href in DO)}
</div>
</div>
</section>'''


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
    # networks and the setup guide make room for the row, the people and the figures
    a2, _ = section(doc, '<!-- Networks -->')
    _, b2 = section(doc, '<section id="mcp"')
    doc = doc[:a] + NETROW + '\n\n' + ai + '\n\n' + who + '\n\n' + does + '\n\n' + doc[a2:a2] + doc[b2:].lstrip('\n')
    # pricing
    a, b = section(doc, '<section id="pricing"')
    pr = doc[a:b].replace('<section id="pricing" class="band-gray"', '<section id="pricing"')
    pr, n = re.subn(r'<p class="plus">(.*?)</p>\n(<ul class="checks pfeats">.*?)\n</article>', r'<details class="pz-more"><summary>\1</summary>\2</details>\n</article>', pr, flags=re.S)
    assert n == 4, f'expected four plans, found {n}'
    pr = one(pr, '<header class="head">\n<p class="tag">', '<header class="head">\n' + fig('month', 'sec-fg') + '\n<p class="tag">')
    i, j = pr.index('<div class="pz-every">'), pr.index('<p class="v2-compare">')
    doc = doc[:a] + pr[:i] + pr[j:] + doc[b:]
    # questions and closing
    mail = '<a href="mailto:hello@capybaroar.com">hello@capybaroar.com</a>.</p>\n'
    a, b = section(doc, '<section id="faq"')
    doc = doc[:a] + one(doc[a:b], mail, mail + photo('pug', 'A pug with its paws on a laptop', 860, 688, 'faq-ph') + '\n') + doc[b:]
    doc = one(doc, '<div class="cx-text"><div>', '<div class="cx-text"><div><div class="cx-crew">' + photo('selfie', 'A man and his grandma smiling for a selfie', 240, 240)
              + fig('capy', 'yl') + photo('friends', 'Friends laughing at a phone together', 240, 240) + '</div>')
    a = doc.index('<footer class="foot">')
    z = doc.rindex('</div>', a, doc.index('</footer>', a))
    doc = doc[:z] + ('<p class="foot-ph">Some photos are from <a href="https://burst.shopify.com" rel="nofollow noopener" target="_blank">Burst</a>. '
                     'The people in them aren\'t Capybaroar customers or staff.</p>\n') + doc[z:]
    # files
    doc = doc.replace('</head>', f'<link rel="stylesheet" href="/home-v3.css?v={VER}">\n</head>', 1)
    doc = re.sub(r'/(site|motion)\.js\?v=(\d+)', r'/\1.js?v=\2h', doc)  # both answer the motion switch
    return one(doc, '</body>', f'<script type="module" src="/figures/figure.js?v={VER}"></script>\n</body>')


def run():
    s = open(PAGE, encoding='utf-8').read()
    t = recook(s)
    open(PAGE, 'w', encoding='utf-8').write(t)
    print('homepage recooked:', len(t), 'bytes')


if __name__ == '__main__':
    run()
