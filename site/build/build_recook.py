"""Shared parts of the marketing site, and the last pass over every page. Run from build_home_v2.py.

- NETS: the networks on the homepage.
- fig() and BACKDROP: the line figures (public/figures) and the soft headline background.
- finish(): gives every other page the background, a figure where it fits, and the shared files.

"""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, '..', 'public', 'index.html')
VER = '11'  # bump when home-v3.css, views.css or figures/ change, so browsers fetch the new files
ASSETS = f'<link rel="stylesheet" href="/views.css?v={VER}">\n'
FIGURES = f'<script type="module" src="/figures/figure.js?v={VER}"></script>\n'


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
        ('discord', 'Discord', '/discord-message-scheduler'), ('telegram', 'Telegram', '/social-media-scheduler'),
        ('wordpress', 'WordPress', '/social-media-scheduler')]


BACKDROP = '<div class="hero-bg v-bg" aria-hidden="true"></div>'  # the soft yellow behind every headline


SITE = {'style.css': '10', 'home.css': '14', 'nav.js': '5', 'site.js': '4'}  # bump one when that file changes


def shared(doc):
    """Every page asks for the same version of the shared files, and has no motion switch: nothing moves."""
    for f, v in SITE.items():
        doc = re.sub(r'/' + re.escape(f) + r'\?v=\d+', f'/{f}?v={v}', doc)
    doc = re.sub(r'<aside class="promo".*?</aside>\n?|<script src="/promo\.js[^>]*></script>\n?', '', doc, flags=re.S)
    return re.sub(r'<button class="h-mo[^>]*>.*?</button>', '', doc, flags=re.S)


def home(doc):
    """The homepage: the shared views and figures."""
    doc = doc.replace('</head>', ASSETS + '</head>', 1)
    return doc.replace('</body>', FIGURES + '</body>', 1)


PLAIN = '<div class="hero-bg dots" aria-hidden="true"></div>'
SYMBOLS = {}
DOC_FIGS = {'api': 'tokens', 'security': 'doors', 'privacy': 'doors', 'terms': 'bricks', 'data-deletion': 'bell', 'subprocessors': 'domino'}
HUBS = {'tools': 'tokens', 'blog': 'bubbles', 'social-media-terms': 'bricks'}


def finish(slug, doc):
    """Every other page: the soft headline background, a line figure where it fits, and the shared files.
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
    doc = re.sub(r'<link rel="stylesheet" href="/views\.css[^>]*>\n|<script type="module" src="/figures/figure\.js[^>]*></script>\n', '', doc)
    doc = doc.replace('</head>', ASSETS + '</head>', 1)
    return doc.replace('</body>', FIGURES + '</body>', 1) if 'data-fig=' in doc else doc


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
