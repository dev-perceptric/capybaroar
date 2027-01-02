"""Shared parts of the marketing site, and the last pass over every page. Run from build_home_v2.py.

- NETS: the networks on the homepage.
- fig() and BACKDROP: the line figures (build/pixels/figures.ts) and the rising field of plus marks.
- finish(): gives every other page the background, a figure where it fits, and the shared files.

"""
import os, re
import integrations
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, '..', 'public', 'index.html')
VER = '14'  # bump when home-v3.css, views.css, pixel.css or pixels/ change, so browsers fetch the new files
ASSETS = f'<link rel="stylesheet" href="/views.css?v={VER}">\n'
PIXELS = f'<link rel="stylesheet" href="/pixel.css?v={VER}">\n<script type="module" src="/pixels/pixels.js?v={VER}"></script>\n'


def ico(name):
    return f'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><use href="#{name}"/></svg>'


def fig(name, cls=''):
    return f'<div class="fg {cls}" data-fig="{name}" aria-hidden="true"></div>'


# ---------- Hero ----------
NETS = [('instagram', 'Instagram', '/instagram-post-scheduler'), ('tiktok', 'TikTok', '/tiktok-scheduler'),
        ('youtube', 'YouTube', '/youtube-video-scheduler'), ('facebook', 'Facebook', '/facebook-post-scheduler'),
        ('linkedin', 'LinkedIn', '/linkedin-post-scheduler'), ('x', 'X', '/x-post-scheduler'),
        ('threads', 'Threads', '/threads-scheduler'), ('bluesky', 'Bluesky', '/bluesky-scheduler'),
        ('pinterest', 'Pinterest', '/pinterest-pin-scheduler'), ('mastodon', 'Mastodon', '/mastodon-scheduler'),
        ('discord', 'Discord', '/discord-message-scheduler'), *((i, n, integrations.link(i)) for i, n in integrations.EXTRA.items())]


BACKDROP = '<canvas class="px-field" data-kind="rise" aria-hidden="true"></canvas>'  # the plus marks behind every headline
DOTS = 'M0 0h1v1H0zM2 2h1v1H2z'  # what the figures are filled with, the same as the app's components/Dither.tsx
DITHER = '<svg id="dither-defs" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + ''.join(
    f'<pattern id="{i}" width="4" height="4" patternUnits="userSpaceOnUse">' + (f'<path fill="{p}" d="M0 0h4v4H0z"/>' if p else '') + f'<path fill="{k}"' + (f' fill-opacity="{o}"' if o else '') + f' d="{DOTS}"/></pattern>'
    for i, p, k, o in (('dither', '#ffd202', '#d9a800', ''), ('dither-soft', '#fff', '#e6b800', ''), ('dither-shade', '', '#130f0c', '.34'),
                       ('dither-white', '#fff', '#e6b800', ''), ('dither-white-soft', '#ffe680', '#fff', ''), ('dither-white-shade', '', '#262209', '.4'))) + '</defs></svg>'
WORD = '<div class="foot-word"><canvas class="px-field" data-kind="word" aria-hidden="true"></canvas></div>'


SITE = {'style.css': '12', 'home.css': '15', 'nav.js': '6', 'site.js': '4', 'chat.js': '1', 'guide.css': '2', 'blog.css': '3'}  # bump one when that file changes


def shared(doc):
    """Every page asks for the same version of the shared files, and has no motion switch: nothing moves."""
    for f, v in SITE.items():
        doc = re.sub(r'/' + re.escape(f) + r'\?v=\d+', f'/{f}?v={v}', doc)
    doc = re.sub(r'(<script src="/nav\.js[^>]*></script>)(?!\n<script src="/chat\.js)', r'\1\n<script src="/chat.js?v=1" defer></script>', doc)
    doc = re.sub(r'<aside class="promo".*?</aside>\n?|<script src="/promo\.js[^>]*></script>\n?', '', doc, flags=re.S)
    doc = re.sub(r'<button class="h-mo[^>]*>.*?</button>', '', doc, flags=re.S)
    return pixels(doc)


def pixels(doc):
    """Every page: the pixel look's sheet and script (last, so they win), the dot patterns, and the name under the footer."""
    doc = re.sub(r'<link rel="stylesheet" href="/pixel\.css[^>]*>\n?|<script type="module" src="/(?:pixels/pixels|figures/figure)\.js[^>]*></script>\n?|<svg id="dither-defs".*?</svg>\n?', '', doc, flags=re.S)
    doc = re.sub(r'<div class="foot-word">.*?</div>\n?', '', doc, flags=re.S)
    doc = re.sub(r'<div class="hero-bg[^>]*></div>', BACKDROP, doc)
    doc = re.sub(r'data-fig="(\w+)"', lambda m: f'data-fig="{NEW.get(m.group(1), m.group(1))}"', doc)
    doc = doc.replace('</head>', PIXELS + '</head>', 1)
    doc = re.sub(r'(<body[^>]*>\n?)', lambda m: m.group(1) + DITHER + '\n', doc, count=1)
    return doc.replace('</footer>', WORD + '\n</footer>', 1)


NEW = {'capy': 'capybara', 'tokens': 'keyboard', 'doors': 'vault', 'bricks': 'stack', 'bell': 'drawer', 'domino': 'branches', 'bubbles': 'riffle'}  # what the hand-written pages called their figures

def home(doc):
    """The homepage: the shared views and figures."""
    return doc.replace('</head>', ASSETS + '</head>', 1)


PLAIN = '<div class="hero-bg dots" aria-hidden="true"></div>'
SYMBOLS = {}
DOC_FIGS = {'api': 'keyboard', 'security': 'vault', 'privacy': 'vault', 'terms': 'stack', 'data-deletion': 'drawer', 'subprocessors': 'branches'}
HUBS = {'tools': 'keyboard', 'blog': 'riffle', 'social-media-terms': 'stack'}


def finish(slug, doc):
    """Every other page: the rising plus marks, a line figure where it fits, and the shared files.
    Safe to run again, because pricing, api and the legal pages are written by hand and keep what they got last time."""
    if slug in HUBS and 'hb-fg' not in doc:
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
    if 'data-fig=' not in doc and BACKDROP not in doc:
        return doc
    doc = re.sub(r'<link rel="stylesheet" href="/views\.css[^>]*>\n', '', doc)
    return doc.replace('</head>', ASSETS + '</head>', 1)


def run():
    s = open(PAGE, encoding='utf-8').read()
    t = shared(home(s))
    open(PAGE, 'w', encoding='utf-8').write(t)
    print('homepage finished:', len(t), 'bytes')
    import glob
    root, k = os.path.dirname(PAGE), 0
    SYMBOLS.update((re.search(r' id="([^"]+)"', x).group(1), x) for x in re.findall(r'<symbol.*?</symbol>', t, re.S))
    for f in sorted(glob.glob(root + '/**/*.html', recursive=True)):
        if f == PAGE:
            continue
        s = open(f, encoding='utf-8').read()
        t = shared(finish(os.path.relpath(f, root)[:-5], s))
        if t != s:
            open(f, 'w', encoding='utf-8').write(t); k += 1
    print('other pages finished:', k)


if __name__ == '__main__':
    run()
