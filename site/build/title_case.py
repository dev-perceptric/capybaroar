#!/usr/bin/env python3
"""Puts the title and every ## heading of the long-form posts in Title Case, the way the list posts have them.

  python3 site/build/title_case.py [slug ...]        rewrite the posts (all of them without a slug)

Words that already have a capital inside (LinkedIn, TikTok, iPhone, API) stay as they are.

build_home_v2.py also calls run() at the end of a build, which does the same for the <title>, og:title and
twitter:title of every page. Blog posts are left out: their titles are written in Title Case already."""
import glob, html, os, re, sys
LF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'listicles', 'longform')
SMALL = set('a an the and but or nor for so yet as at by in of off on per to via vs with from into onto over than'.split())
PHRASAL = re.compile(r'(?:log|sign|check|opt|fill|plug)(?:s|ing)?$', re.I)


def title_case(t):
    parts = re.split(r'(\s+)', t)
    words = [i for i, w in enumerate(parts) if w.strip()]
    out = []
    for i, w in enumerate(parts):
        if i not in words:
            out.append(w)
            continue
        core = re.sub(r"^[\"'(\[*`]+|[\"')\]*`:,.?!]+$", '', w)
        first = i == words[0] or i == words[-1] or parts[i - 2].rstrip()[-1:] in (':', '?', '.') if i >= 2 else True
        if not core or re.search(r'[A-Z]', core[1:]) or re.search(r'\d', core) or '/' in core or '`' in w:
            out.append(w)  # a brand, an acronym, a number or code
        elif core.lower() in SMALL and not first and not (core.lower() in ('in', 'on', 'off') and PHRASAL.match(parts[i - 2])):
            out.append(w.replace(core, core.lower()))
        else:
            new = '-'.join(p if k and p.lower() in SMALL else p[:1].upper() + p[1:] for k, p in enumerate(core.split('-')))
            out.append(w.replace(core, new, 1))
    return ''.join(out)


def page_title(t):
    """Title Case for a page's meta title. It only adds capitals, so "A to Z" stays as it was written."""
    parts = [re.sub(r'\b([A-Z]{2,}-)([a-z])', lambda m: m[1] + m[2].upper(), title_case(p)) for p in t.split(' | ')]  # AI-Generated
    return ''.join(a if a.isupper() else b for a, b in zip(t, ' | '.join(parts)))


def run():
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public')
    fix = lambda m: m[1] + html.escape(page_title(html.unescape(m[2]))) + m[3]
    n = 0
    for f in sorted(glob.glob(root + '/**/*.html', recursive=True)):
        if os.path.relpath(f, root).startswith('blog' + os.sep):
            continue
        s = open(f, encoding='utf-8').read()
        t = re.sub(r'(<title>)([^<]*)(</title>)', fix, s, count=1)
        t = re.sub(r'(<meta (?:property="og:title"|name="twitter:title") content=")([^"]*)(")', fix, t)
        if t != s:
            open(f, 'w', encoding='utf-8').write(t)
            n += 1
    print('meta titles set in Title Case:', n)


if __name__ == '__main__':
    n = 0
    for p in ([os.path.join(LF, s + '.md') for s in sys.argv[1:]] or sorted(glob.glob(LF + '/*.md'))):
        s = open(p, encoding='utf-8').read()
        code = [m.span() for m in re.finditer(r'^::(?:copy|prompt|code)\b.*?^::end$', s, re.S | re.M)]
        inside = lambda m: any(a <= m.start() < b for a, b in code)
        t = re.sub(r'^(title: |## )(.+)$', lambda m: m[0] if inside(m) or m[2] == 'FAQ' else m[1] + title_case(m[2]), s, flags=re.M)
        if t != s:
            open(p, 'w', encoding='utf-8').write(t)
            n += 1
    print('title case set in', n, 'posts')
