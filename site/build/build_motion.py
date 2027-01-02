"""Finishes the landing pages, after the other build scripts have run.

- Every closing section becomes the same plain card, keeping the page's own headline and buttons.
- Every page gets /motion.css.
- card() draws the AI chat cards in the list posts (build_listicles.py).

Safe to run more than once. build_home_v2.py runs this at the end. To run it on its own: python3 site/build/build_motion.py
"""
import os, re
HERE = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(HERE, '..', 'public') + os.sep
VER = '7'  # bump when motion.css or motion.js change, so browsers fetch the new files
MARK = '<link rel="stylesheet" href="/motion.css?v=' + VER + '">'
from industries import INDUSTRIES
LANDING = """ai-social-media-agent ai-studio bluesky-scheduler brands-and-teams bulk-scheduling chatgpt claude-code
claude-cowork claude client-reports codex creative-engines cursor discord-message-scheduler facebook-post-scheduler gemini-cli
github-copilot grok instagram-post-scheduler link-in-bio linkedin-post-scheduler manus mastodon-scheduler mcp
media-library n8n perplexity pinterest-pin-scheduler post-approval posting-queue pricing social-media-analytics
social-media-automation social-media-calendar social-media-inbox social-media-scheduler threads-scheduler
tiktok-scheduler windsurf x-post-scheduler youtube-video-scheduler industries integrations""".split() + [f'for/{x["slug"]}' for x in INDUSTRIES]

MIXED = ['instagram', 'linkedin', 'tiktok', 'x', 'facebook', 'threads', 'youtube', 'pinterest', 'bluesky']  # build_listicles.py

# ---------- pieces ----------
def closing(h2, p, cta):
    h2 = re.sub(r'</?span[^>]*>', '', h2)
    cta = re.sub(r'<svg.*?</svg>', '', cta, flags=re.S)
    return (f'<section class="closing" aria-labelledby="closing-title">\n<div class="wrap"><div class="end"><canvas class="px-field" data-kind="band" aria-hidden="true"></canvas><div class="fg on-y" data-fig="capybara" aria-hidden="true"></div>'
            f'<h2 id="closing-title">{h2}</h2><p>{p}</p><div class="cta">{cta}</div></div></div>\n</section>')

def swap_closing(body):
    i = body.find('<section class="closing"')
    if i < 0: return body
    j = body.index('</section>', i) + len('</section>')
    old = body[i:j]
    h2 = re.search(r'<h2[^>]*>(.*?)</h2>', old, re.S).group(1)
    pm = re.search(r'<p>(.*?)</p>', old, re.S); p = pm.group(1) if pm else ''
    cta = re.search(r'<div class="cta">(.*?)</div>', old, re.S).group(1)
    return body[:i] + closing(h2, p, cta) + body[j:]

USED = '<p class="ai-used" data-s><span class="ai-dot"></span><span class="ai-w">Working in Capybaroar</span><span class="ai-k">Used Capybaroar</span><svg class="ai-ok" aria-hidden="true"><use href="#i-check"/></svg></p>'
def win(app, inner):
    logo, name = ('a-chatgpt', 'ChatGPT') if app == 'gpt' else ('a-claude', 'Claude')
    return (f'<div class="ai-stage dots"><div class="ai-win ai-{"gpt" if app=="gpt" else "cl"}"><div class="ai-bar"><svg class="ai-logo" aria-hidden="true"><use href="#{logo}"/></svg>{name}</div>'
            f'<div class="ai-chat">{inner}</div></div></div>')
def card(tag_href, tag_ico, tag, h3, p, app, inner):
    return (f'<article class="ai-card"><div class="ai-copy"><a class="ai-tag" href="{tag_href}"><svg class="ico" aria-hidden="true"><use href="#{tag_ico}"/></svg>{tag}</a>'
            f'<h3>{h3}</h3><p>{p}</p></div>{win(app, inner)}</article>')

def add_assets(doc):
    doc = re.sub(r'<script src="/motion\.js[^>]*></script>\n?', '', doc)
    doc = re.sub(r'<link rel="stylesheet" href="/motion\.css[^>]*>\n?', '', doc)
    return doc.replace('</head>', MARK + '\n</head>', 1)

def page(doc):
    return add_assets(swap_closing(doc))

def run():
    done = 0
    for slug in LANDING:
        f = P + slug + '.html'
        if not os.path.exists(f):
            continue
        s = open(f, encoding='utf-8').read(); t = page(s)
        if t != s:
            open(f, 'w', encoding='utf-8').write(t); done += 1
    f = P + 'index.html'
    s = open(f, encoding='utf-8').read(); t = page(s)
    if t != s:
        open(f, 'w', encoding='utf-8').write(t); done += 1
    print('closing card on', done, 'pages')

if __name__ == '__main__':
    run()
