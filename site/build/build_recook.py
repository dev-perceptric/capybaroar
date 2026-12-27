"""Shared parts of the marketing site, and the last pass over every page. Run from build_home_v2.py.

- SIDES and NETROW: the scheduled posts beside the homepage's headline, and the moving row of networks.
- fig(), BACKDROP and SWITCH: the line figures (public/figures), the soft headline background and the motion switch.
- finish(): gives every other page the background, a figure where it fits, the shared files and one motion switch.

The four hero photos are in public/img/photos (Burst, credited in the footer).
"""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, '..', 'public', 'index.html')
VER = '6'  # bump when home-v3.css, views.css or figures/ change, so browsers fetch the new files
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


BACKDROP = '<div class="hero-bg v-bg" aria-hidden="true"></div>'  # the soft yellow behind every headline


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
<p>One message reaches everywhere your customers are</p>
<div class="nr-w"><div class="nr-mv">{row()}{row(True)}</div></div>
</section>'''

CREDIT = '<p class="foot-ph">Some photos are from <a href="https://burst.shopify.com" rel="nofollow noopener" target="_blank">Burst</a>.</p>\n'


def home(doc):
    """The homepage: the photo credit in the footer, and the shared views and figures."""
    if 'foot-ph' in doc:
        return doc
    a = doc.index('<footer class="foot">')
    z = doc.rindex('</div>', a, doc.index('</footer>', a))
    doc = doc[:z] + CREDIT + doc[z:]
    doc = doc.replace('</head>', ASSETS + '</head>', 1)
    return doc.replace('</body>', FIGURES + '</body>', 1)


PLAIN = '<div class="hero-bg dots" aria-hidden="true"></div>'
SYMBOLS = {}
DOC_FIGS = {'api': 'tokens', 'security': 'doors', 'privacy': 'doors', 'terms': 'bricks', 'data-deletion': 'bell', 'subprocessors': 'domino'}
HUBS = {'tools': 'tokens', 'blog': 'bubbles', 'social-media-terms': 'bricks'}


def finish(slug, doc):
    """Every other page: the soft headline background, a line figure where it fits, the shared files and one motion switch.
    Safe to run again, because pricing, api and the legal pages are written by hand and keep what they got last time."""
    if slug in HUBS and 'v-bg' not in doc:
        doc = doc.replace(PLAIN, BACKDROP, 1)
        doc = re.sub(r'(<div class="wrap hero-text">\n)', lambda m: m.group(1) + fig(HUBS[slug], 'hb-fg') + '\n', doc, count=1)
    if slug in DOC_FIGS and 'doc-fg' not in doc:
        doc = doc.replace('<h1', fig(DOC_FIGS[slug], 'doc-fg') + '\n<h1', 1)
    doc = doc.replace(PLAIN, BACKDROP)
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
    t = home(s)
    open(PAGE, 'w', encoding='utf-8').write(t)
    print('homepage finished:', len(t), 'bytes')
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
