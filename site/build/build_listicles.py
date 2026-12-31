"""Builds the blog listicles under /blog/<slug>, the blog index and their sitemap entries.

Run by build_tools.py after every other page, so the shared nav, footer and page() helper are already loaded.
Data lives in site/build/listicles/: tools.json (each tool's address), facts.json (features copied from each vendor's
own pages, with the date), pricing.json (each tool's plans in one format), g2.json (G2 scores) and posts/*.py (one file
per post, POST = {...}). Each post runs: header, intro, "What is", "Why", the list with a Quick Match quiz, entries
(Rating, Overview, Pros, Cons, Pricing), recap table, conclusion, FAQ, CTA blocks and related posts.
Screenshots come from site/build/shots.mjs, covers from site/build/covers.mjs."""
import os, re, json, glob, html as H

LX = os.path.join(HERE, 'listicles')
FACTS = json.load(open(os.path.join(LX, 'facts.json')))
COVER_ALT = json.load(open(os.path.join(HERE, 'cover-alt.json')))  # what each cover shows, written by covers.mjs
POSTS = []
for f in sorted(glob.glob(os.path.join(LX, 'posts', '*.py'))):
    ns = {}
    exec(open(f).read(), ns)
    ns['POST'].setdefault('items', [])
    POSTS.append(ns['POST'])
exec(open(os.path.join(HERE, 'build_longform.py')).read())  # guides, tutorials, reviews and templates: listicles/longform/*.md
POSTS += lf_load()
POSTS.sort(key=lambda p: p.get('order', 99))

# Scheduled posts: a post with 'publish': '2026-12-02T14:37:00Z' stays off the site (page, blog index, sitemap,
# related posts) until that time. .github/workflows/publish-posts.yml (publish_due.py) waits for each post's time, then
# rebuilds and deploys. CAPY_NOW (an ISO time) overrides the clock for checking a schedule.
from datetime import datetime, timezone
NOW = datetime.fromisoformat(os.environ['CAPY_NOW'].replace('Z', '+00:00')) if os.environ.get('CAPY_NOW') else datetime.now(timezone.utc)


def publish_at(p):
    return datetime.fromisoformat(p['publish'].replace('Z', '+00:00')) if p.get('publish') else None


ALL_POSTS = POSTS
POSTS = [p for p in ALL_POSTS if not publish_at(p) or publish_at(p) <= NOW]
_due = {p['slug'] for p in POSTS}
for _p in ALL_POSTS:
    if _p['slug'] not in _due and os.path.exists(P + 'blog/' + _p['slug'] + '.html'):
        os.remove(P + 'blog/' + _p['slug'] + '.html')
_live = {p['slug'] for p in POSTS}
LIVE_PATHS = {f"/{p.get('section', 'blog')}/{p['slug']}" for p in POSTS}
_wait = sorted((q['publish'], q['slug']) for q in ALL_POSTS if q['slug'] not in _live)
print(f'scheduled: {len(_wait)}', '| next: ' + ', '.join(f'{s} at {t}' for t, s in _wait[:5]) if _wait else '')

# Capybaroar's own screens, from the app, for its entry in each list.
APP_SHOTS = {
    'calendar': ('/img/calendar.webp', 2304, 1440, 'The Capybaroar calendar with a month of posts across channels'),
    'composer': ('/img/composer.webp', 1600, 1114, 'Writing one post for Instagram, LinkedIn and Facebook in Capybaroar'),
    'inbox': ('/img/inbox.webp', 1600, 1173, 'The Capybaroar inbox with comments from several networks'),
    'agent': ('/img/agent.webp', 1600, 1020, 'The Capybaroar agent planning a week of LinkedIn posts'),
    'analytics': ('/img/analytics.webp', 1600, 1506, 'Capybaroar analytics with reach, engagement and the best time to post'),
    'approvals': ('/img/approvals.webp', 1600, 1328, 'A client approving a post in Capybaroar'),
    'week': ('/img/calendar-week.webp', 1600, 1240, 'A week of scheduled posts in Capybaroar'),
}
MONTH = 'November 2026'
SECTIONS = {'blog': 'Blog', 'articles': 'Articles'}  # a post's 'section' picks its folder: /blog/<slug> (default) or /articles/<slug>


def sec(p):
    return p.get('section', 'blog')


def cover_of(p):
    """The covers.json spec for a post: its slug plus the scene in its 'cover' field."""
    return {'slug': p['slug'], **p['cover']}


def esc(s):
    return H.escape(str(s), quote=True)


def logo(tid, size=28):
    if tid == 'capybaroar':
        return f'<img class="lx-logo" src="/icon.svg" alt="" width="{size}" height="{size}">'
    return f'<img class="lx-logo" src="/img/blog/logos/{tid}.png" alt="" width="{size}" height="{size}" loading="lazy">'


def shot(tid, kind):
    f = FACTS[tid]
    if tid == 'capybaroar':
        src, w, h, alt = APP_SHOTS[kind]
        addr, cap = 'app.capybaroar.com', alt + '.'
    else:
        src, w, h = f'/img/blog/shots/{tid}-{kind}.webp', 1440, 900
        page_name = 'pricing page' if kind == 'pricing' else 'Google Play page' if 'play.google.com' in f.get('home', '') else 'homepage'
        alt = f"{f['name']}'s {page_name}"
        addr = f['pricing' if kind == 'pricing' else 'home'].replace('https://', '').replace('www.', '').rstrip('/')
        cap = f"{f['name']}'s {page_name}, {f.get('captured', MONTH)}."
    return (f'<figure class="lx-shot"><div class="lx-bar" aria-hidden="true"><i></i><i></i><i></i><span>{esc(addr)}</span></div>'
            f'<img src="{src}" width="{w}" height="{h}" alt="{esc(alt)}" loading="lazy" decoding="async"><figcaption>{esc(cap)}</figcaption></figure>')


def cell(v):
    return esc(v) if v else '<span class="no">&ndash;</span>'


# ---------- links inside the copy ----------
# Capybaroar's own pages, linked where Capybaroar is reviewed (its item, the intro and the bottom line).
CAPY_LINKS = [
    (r'\bAI agent\b|\bagent\b', '/#agents'), (r'\bMCP server\b|\bMCP\b', '/mcp'), (r'\bREST API\b', '/api'),
    (r'\binbox\b', '/social-media-inbox'), (r'\banalytics\b', '/social-media-analytics'), (r'\b[Ll]ink in bio\b', '/link-in-bio'),
    (r'\bcalendar\b', '/social-media-scheduler'), (r'\b(?:Creator|Pro|Agency)(?= (?:is|costs|plan)\b)', '/pricing'),
    (r'\bCapybaroar\b', '/'),
]
NET_LINKS = [(r'\b' + n + r'\b', u) for u, _, n, _ in CHANNELS_NAV if n != 'X'] + [(r'\bX \(Twitter\)', '/x-post-scheduler')]
# Other lists, linked when the copy names their topic.
POST_LINKS = [
    (r'\bBuffer alternatives?\b', 'buffer-alternatives'), (r'\bHootsuite alternatives?\b', 'hootsuite-alternatives'),
    (r'\bSprout Social alternatives?\b', 'sprout-social-alternatives'), (r'\bBuffer vs\.? Hootsuite\b', 'buffer-vs-hootsuite'),
    (r'\bfree plans?\b', 'free-social-media-management-tools'), (r'\bagenc(?:y|ies)\b', 'social-media-tools-for-agencies'),
    (r'\bsmall business(?:es)?\b', 'social-media-tools-for-small-business'), (r'\bAI\b', 'ai-social-media-scheduling-tools'),
]
TAG = re.compile(r'(<[^>]+>)')


def autolink(html, rules, used, skip_href=None):
    """Links the first match of each rule in text that isn't already a link, a heading or a tag.
    Matches never overlap and never start or end inside a hyphenated word."""
    out, in_a, in_h = [], 0, 0
    for part in TAG.split(html):
        if part.startswith('<'):
            t = part.lower()
            in_a += 1 if t.startswith('<a ') or t == '<a>' else -1 if t.startswith('</a') else 0
            in_h += 1 if re.match(r'<h[1-6]\b', t) else -1 if re.match(r'</h[1-6]', t) else 0
            out.append(part)
            continue
        if in_a > 0 or in_h > 0 or not part.strip():
            out.append(part)
            continue
        spans = []
        for rx, href in rules:
            if href in used or href == skip_href:
                continue
            for m in re.finditer(rx, part):
                a, b = m.span()
                if (a > 0 and part[a - 1] in '-/#@') or (b < len(part) and part[b] == '-'):
                    continue
                if any(a < y and x < b for x, y, _ in spans):
                    continue
                spans.append((a, b, href))
                used.add(href)
                break
        for a, b, href in sorted(spans, reverse=True):
            part = part[:a] + f'<a href="{href}">{part[a:b]}</a>' + part[b:]
        out.append(part)
    return ''.join(out)


UTM = '?utm_source=article'
SIGNUP_URL = 'https://app.capybaroar.com/signup' + UTM
VALUE = 'Every social channel, one calendar'
UPDATED = '2026-11-23'
UPDATED_TEXT = 'November 23, 2026'
YEAR = '2027'
G2 = json.load(open(os.path.join(LX, 'g2.json')))
PRICING = json.load(open(os.path.join(LX, 'pricing.json')))


def utm(href):
    """Adds the article UTM to links that point at Capybaroar itself."""
    if href.startswith('/') and not href.startswith(('/blog', '/articles')) or href.startswith('https://capybaroar.com') or href.startswith('https://app.capybaroar.com'):
        base, _, frag = href.partition('#')
        if 'utm_source=' not in base:
            base += ('&' if '?' in base else '?') + 'utm_source=article'
        return base + ('#' + frag if frag else '')
    return href


def brand_links(html):
    return re.sub(r'href="([^"]+)"', lambda m: f'href="{utm(m.group(1))}"', html)


def stars(n):
    return '⭐' * n


def rating(p, k, tid):
    """Brand and the post's 2 best-known leaders get 5 stars; everyone else gets their G2 score rounded."""
    g = G2.get(tid) or {}
    score = g.get('score')
    top = tid == 'capybaroar' or tid in p.get('leaders', [])
    if tid == 'capybaroar':
        return f'{stars(5)} <span class="lx-g2">New on G2</span>'
    if tid not in G2:  # G2 not checked for this tool yet: claim nothing
        return f'{stars(5) if top else ""}<span class="lx-g2">G2 score not checked</span>'
    if score is None:
        return f'{stars(5) if top else ""}<span class="lx-g2">Not yet rated on G2</span>'
    n = 5 if top else max(1, min(5, int(score + 0.5)))
    reviews = f', {g["reviews"]:,} reviews' if g.get('reviews') else ''
    return f'{stars(n)} <a class="lx-g2" href="{esc(g["url"])}" rel="nofollow noopener" target="_blank">{score:.1f}/5 on G2{reviews}</a>'


def price_lines(it):
    return it.get('pricing') or PRICING[it['id']]['lines']


def start_price(it):
    return it.get('start') or PRICING[it['id']]['start']


def ul(items, cls):
    return f'<ul class="{cls}">' + ''.join(f'<li>{x}</li>' for x in items) + '</ul>'


def item(p, k, it):
    f = FACTS[it['id']]
    tid = it['id']
    overview, pros, cons = it['overview'], list(it['pros']), list(it['cons'])
    if tid == 'capybaroar':
        overview = brand_links(autolink(overview, CAPY_LINKS + NET_LINKS, set()))
        pros = [brand_links(x) for x in pros]
    return f'''<section class="lx-item" id="{tid}" aria-labelledby="{tid}-h">
<h3 id="{tid}-h">{logo(tid, 32)}<span>{k}. {esc(f["name"])}</span></h3>
{shot(tid, it.get("shot", "home"))}
<p class="lx-field"><b>Rating:</b> {rating(p, k, tid)}</p>
{overview}
<p class="lx-label"><b>Pros:</b></p>
{ul(pros, "lx-pros")}
<p class="lx-label"><b>Cons:</b></p>
{ul(cons, "lx-cons")}
<p class="lx-label"><b>Pricing:</b></p>
{ul([esc(x) for x in price_lines(it)], "lx-price")}
{agent_card(p) if tid == "capybaroar" else ""}
</section>'''


def what(p):
    w = p['what']
    checks = ''.join(f'<li>✅ {x}</li>' for x in w['bullets'])
    return (f'<h2 id="what">{esc(p["whatH2"])}</h2>\n<p><b>{w["def"]}</b></p>\n{w["body"]}\n'
            f'<p>Most {p.get("noun", "tools")} include:</p><ul class="lx-checks">{checks}</ul>\n<p>{w["close"]}</p>')


def why(p):
    w = p['why']
    li = ''.join(f'<li><b>{a}:</b> {b}</li>' for a, b in w['bullets'])
    return f'<h2 id="why">{esc(p["whyH2"])}</h2>\n{w["lead"]}\n<ul class="lx-why">{li}</ul>'


def quiz(p):
    """Quick Match: 4 questions, each answer gives a point to some tools; the most points wins, list order breaks ties."""
    order = [it['id'] for it in p['items']]
    qs = ''
    for n, q in enumerate(p['quiz'], 1):
        opts = ''.join(f'<label><input type="radio" name="q{n}" value="{" ".join(ids)}"><span>{esc(lbl)}</span></label>' for lbl, ids in q['options'])
        qs += f'<fieldset><legend>{n}. {esc(q["q"])}</legend>{opts}</fieldset>'
    names = {i: FACTS[i]['name'] for i in order}
    data = json.dumps({'order': order, 'names': names}, separators=(',', ':'))
    return (f'<h3 id="quick-match">{esc(p["quizH3"])}</h3>\n'
            f'<form class="lx-quiz" data-quiz=\'{data}\' onsubmit="return false">{qs}'
            f'<p class="lx-quiz-out" aria-live="polite">Answer all 4 questions to see your match.</p></form>')


TOC_JS = '''<script>(function(){
var d=document.querySelector('.lx-toc details');if(d&&matchMedia('(max-width:1100px)').matches)d.open=false;
var links=[].slice.call(document.querySelectorAll('.lx-toc a[href^="#"]')),by={},on=null;
if(!links.length||!('IntersectionObserver' in window))return;
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;if(on)on.classList.remove('on');on=by[e.target.id];on.classList.add('on')})},{rootMargin:'-15% 0px -75% 0px'});
links.forEach(function(a){var t=document.getElementById(a.getAttribute('href').slice(1));if(t){by[t.id]=a;io.observe(t)}});
})();</script>'''


QUIZ_JS = '''<script>(function(){
document.querySelectorAll('.lx-quiz').forEach(function(f){
var d=JSON.parse(f.getAttribute('data-quiz')),out=f.querySelector('.lx-quiz-out'),n=f.querySelectorAll('fieldset').length;
f.addEventListener('change',function(){
var picked=f.querySelectorAll('input:checked');if(picked.length<n)return;
var s={};d.order.forEach(function(id){s[id]=0});
picked.forEach(function(i){i.value.split(' ').forEach(function(id){if(id in s)s[id]++})});
var best=d.order[0];d.order.forEach(function(id){if(s[id]>s[best])best=id});
out.innerHTML='Your match: <a href="#'+best+'">'+d.names[best]+'</a>. Jump to its review below.';
});});
})();</script>'''


def recap(p):
    rows = ''
    for k, it in enumerate(p['items'], 1):
        f = FACTS[it['id']]
        tid = it['id']
        href = utm('https://capybaroar.com/') if tid == 'capybaroar' else f['home']
        rel = '' if tid == 'capybaroar' else ' rel="nofollow noopener" target="_blank"'
        st = (re.match(r'⭐+', rating(p, k, tid)) or [None])[0] or '&ndash;'
        rows += (f'<tr><th scope="row"><a href="{esc(href)}"{rel}>{logo(tid, 20)}<span>{esc(f["name"])}</span></a></th>'
                 f'<td>{st}</td><td>{esc(it["best"])}</td><td>{esc(start_price(it))}</td></tr>')
    one = p.get('noun', 'tools').removesuffix('s')
    return (f'<h2 id="recap">{esc(p["recapH2"])}</h2>\n'
            f'<div class="scroll"><table class="cmp lx-cmp"><caption class="sr">Recap of every {one}</caption><thead><tr>'
            f'<th scope="col">{one.capitalize()}</th><th scope="col">Rating</th><th scope="col">Best feature</th><th scope="col">Starting price</th>'
            f'</tr></thead><tbody>{rows}</tbody></table></div>\n'
            f'<p class="lx-try"><b><a href="{SIGNUP_URL}">👉 Try Capybaroar free for 14 days</a></b></p>')


def faq(p):
    qa = ''.join(f'<h3>{esc(q)}</h3>\n<p>{a}</p>\n' for q, a in p['faqs'])
    return f'<h2 id="faq">Frequently Asked Questions</h2>\n{qa}'


# The landing pages' parts (build_motion.py): the closing card and the AI chat cards.
import importlib.util as _ilu
_spec = _ilu.spec_from_file_location('build_motion', os.path.join(HERE, 'build_motion.py'))
MO = _ilu.module_from_spec(_spec)
_spec.loader.exec_module(MO)
SPRITE_NETS = ['instagram', 'tiktok', 'linkedin', 'youtube', 'facebook', 'x', 'threads', 'pinterest', 'bluesky', 'mastodon', 'discord']
NET_NAMES = {'instagram': 'Instagram', 'tiktok': 'TikTok', 'linkedin': 'LinkedIn', 'youtube': 'YouTube', 'facebook': 'Facebook', 'x': 'X',
             'threads': 'Threads', 'pinterest': 'Pinterest', 'bluesky': 'Bluesky', 'mastodon': 'Mastodon', 'discord': 'Discord'}


def post_nets(p):
    """The networks a post is about, from its cover; mixed networks when it covers them all."""
    c = p.get('cover', {})
    nets = [n for n in (c.get('networks') or [c.get('network')]) if n in SPRITE_NETS]
    return nets or MO.MIXED


def agent_card(p):
    """The card in Capybaroar's entry: Claude drafts a week of posts in Capybaroar."""
    nets = post_nets(p)
    names = [NET_NAMES[n] for n in dict.fromkeys(nets)][:3]
    where = names[0] if len(names) == 1 else ', '.join(names[:-1]) + ' and ' + names[-1]
    titles = ['Launch day is here', 'How we feed the starter', 'Meet our bakers', 'Behind the oven', 'Weekend bake list']
    week = ''.join(f'<li data-s><small>{d}</small><svg class="v2-net" aria-hidden="true"><use href="#n-{nets[i % len(nets)]}"/></svg><span>{t}</span><em class="v2-state s-mute">Draft</em></li>'
                   for i, (d, t) in enumerate(zip(['Mon', 'Tue', 'Wed', 'Thu', 'Fri'], titles)))
    html = MO.card(utm('/ai-social-media-agent'), 'i-spark', 'AI agent', 'Ask once. Get a week of posts.',
                   'Tell the agent, Claude or ChatGPT what you want. Capybaroar drafts the week and puts every post on your calendar for you to review.', 'cl',
                   f'<p class="ai-me" data-s>Plan next week\'s {where} posts about our new day bag and save them as drafts.</p>{MO.USED}'
                   f'<p class="ai-say" data-s>Done. 5 drafts are on your Capybaroar calendar for next week. Nothing goes live until you approve it.</p><ul class="ai-week">{week}</ul>')
    html = html.replace('</p></div>', f'</p><a class="btn sm lx-shine" href="{SIGNUP_URL}">Try it free for 14 days<svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg></a></div>', 1)
    return f'<div class="lx-agent">{html}</div>'


def ready(p):
    nets = SPRITE_NETS
    chips = ''.join(f'<span class="lx-r-chip"><svg aria-hidden="true"><use href="#n-{n}"/></svg>{NET_NAMES[n]}</span>' for n in nets)
    return f'''<aside class="lx-ready" aria-labelledby="ready-h">
<div class="lx-r-main">
<span class="lx-r-logo"><img src="/icon.svg" alt="" width="56" height="56"><i aria-hidden="true"></i></span>
<div class="lx-r-text"><h2 id="ready-h">Ready to use Capybaroar?</h2><p>{VALUE}. Plan, write and schedule posts to 14 networks. Try it free for 14 days, no card needed.</p></div>
<a class="btn lx-shine" href="{SIGNUP_URL}">Start free<svg class="ico" aria-hidden="true"><use href="#i-arrow"/></svg></a>
</div>
<div class="lx-r-tick" aria-hidden="true"><div class="lx-r-track">{chips}</div></div>
</aside>'''


def closing_card(p):
    cta = f'<a class="btn" href="{SIGNUP_URL}">Start free</a><a class="btn ghost" href="{utm("/pricing")}">See pricing</a>'
    return MO.closing('Every social channel, <span>one calendar</span>',
                      'Bring Instagram, TikTok, LinkedIn, Facebook and 10 more networks into one calendar. Your AI agent drafts the week, and you approve it.',
                      cta)


def related_posts(p):
    if p.get('longform'):
        picked = lf_related(p)
    else:
        mine = {i['id'] for i in p['items']}
        scored = [(len(mine & {i['id'] for i in q['items']}) / max(1, len(mine | {i['id'] for i in q['items']})), q.get('order', 99), q) for q in POSTS if q is not p and not q.get('longform')]
        picked = [q for _, _, q in sorted(scored, key=lambda x: (-x[0], x[1]))[:6]]
    li = ''.join(f'<li><a href="/{sec(q)}/{q["slug"]}"><img src="/img/blog/{q["slug"]}.webp" width="2400" height="1260" alt="{esc(q["title"])} cover image" loading="lazy"><span>{esc(q["title"])}</span></a></li>' for q in picked)
    return f'<section class="lx-related" aria-labelledby="related"><div class="wrap"><h2 id="related">Related Posts</h2><ul class="lx-more">{li}</ul></div></section>'


def toc(p):
    rows = [('what', p['whatH2']), ('why', p['whyH2']), ('list', p['listH2'])]
    rows += [(it['id'], f'{k}. {FACTS[it["id"]]["name"]}') for k, it in enumerate(p['items'], 1)]
    rows += [('recap', 'Recap Table'), ('conclusion', 'Conclusion'), ('faq', 'Frequently Asked Questions'), ('closing-title', VALUE), ('related', 'Related Posts')]
    li = ''.join(f'<li{" class=\"sub\"" if a in {i["id"] for i in p["items"]} else ""}><a href="#{a}">{esc(b)}</a></li>' for a, b in rows)
    return f'<aside class="lx-toc"><details open><summary>Jump to</summary><nav aria-label="Jump links"><ol>{li}</ol></nav></details></aside>'


# ---------- people lists (a roundup of people to follow, not tools) ----------
# A post with 'people': '<file>.json' reads site/build/listicles/people/<file>.json: [{name, category, known_for,
# platforms, x, linkedin, site}], every entry checked against a public source. 'groups' sets the order of the
# categories and a short intro for each. No quiz, ratings or prices.
def slugify(s):
    return re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')


def people_of(p):
    if '_people' not in p:
        p['_people'] = json.load(open(os.path.join(LX, 'people', p['people'])))
    return p['_people']


def people_list(p):
    ppl, out, k = people_of(p), [], 0
    for label, lead in p['groups']:
        rows = ''
        for x in [x for x in ppl if x['category'] == label]:
            k += 1
            links = []
            if x.get('linkedin'):
                links.append(f'<a href="{esc(x["linkedin"])}" rel="nofollow noopener" target="_blank">LinkedIn</a>')
            if x.get('x'):
                links.append(f'<a href="https://x.com/{esc(x["x"])}" rel="nofollow noopener" target="_blank">@{esc(x["x"])}</a>')
            links.append(f'<a href="{esc(x["site"])}" rel="nofollow noopener" target="_blank">Website</a>')
            rows += f'<tr><td>{k}</td><th scope="row">{esc(x["name"])}</th><td>{esc(x["known_for"])}</td><td>{" · ".join(links)}</td></tr>'
        out.append(f'<h3 id="{slugify(label)}">{esc(label)}</h3>\n<p>{lead}</p>\n<div class="scroll"><table class="cmp lx-cmp lx-people"><caption class="sr">{esc(label)}</caption>'
                   f'<thead><tr><th scope="col">#</th><th scope="col">Name</th><th scope="col">Known for</th><th scope="col">Follow</th></tr></thead><tbody>{rows}</tbody></table></div>')
    css = ('<style>@media(max-width:700px){.lx-people{min-width:0!important;width:100%}.lx-people tbody{display:block}.lx-people thead{display:none}.lx-people tr{display:grid;grid-template-columns:2.2em minmax(0,1fr);'
           'column-gap:4px;padding:12px 8px}.lx-people td,.lx-people th{display:block;padding:2px 0;border:0;white-space:normal;min-width:0}'
           '.lx-people td:first-child{grid-row:span 3}.lx-people th{font-weight:600}}</style>')
    return css + '\n'.join(out)


def toc_people(p):
    rows = [('what', p['whatH2']), ('why', p['whyH2']), ('list', p['listH2'])]
    rows += [(slugify(g), g) for g, _ in p['groups']]
    rows += [('how', p['howH2']), ('conclusion', 'Conclusion'), ('faq', 'Frequently Asked Questions'), ('closing-title', VALUE), ('related', 'Related Posts')]
    subs = {slugify(g) for g, _ in p['groups']}
    li = ''.join(f'<li{" class=\"sub\"" if a in subs else ""}><a href="#{a}">{esc(b)}</a></li>' for a, b in rows)
    return f'<aside class="lx-toc"><details open><summary>Jump to</summary><nav aria-label="Jump links"><ol>{li}</ol></nav></details></aside>'


LIST_PRODUCTS = json.load(open(os.path.join(HERE, 'listicles/list_products.json')))


def family_card(p):
    """The sister product a list introduces, if it has one: listicles/list_products.json, {slug: [product, sentence]}."""
    x = LIST_PRODUCTS.get(p['slug'])
    return lf_leaf('product', f'{x[0]} | {x[1]}', p) if x else ''


def wordcount(html):
    return len(re.sub(r'<[^>]+>', ' ', html).split())


# The filter on the index. Definitions sit with the guides, and pricing pages with the reviews.
INDEX_KIND = {'definition': 'guide', 'pricing': 'review'}
INDEX_KINDS = [('', 'All'), ('list', 'Tool lists'), ('guide', 'Guides'), ('tutorial', 'How-tos'), ('review', 'Reviews'), ('template', 'Templates')]


def kind_filter(cs):
    have = {k for k, _ in INDEX_KINDS if k and any(f'data-k="{k}"' in c for c in cs)}
    if len(have) < 2:
        return ''
    b = ''.join(f'<button type="button" value="{k}" aria-pressed="{"false" if k else "true"}">{name}</button>' for k, name in INDEX_KINDS if not k or k in have)
    return f'<div class="lx-kinds" role="group" aria-label="Kind of article">{b}</div>'


def card(p, slug, n):
    """One card on the blog index: cover, date, read time, title, summary and how many tools it compares."""
    day = publish_at(p) or datetime.fromisoformat(UPDATED)
    mins = max(1, round(p['_words'] / 230))
    noun = 'people' if p.get('people') else p.get('noun', 'tools')
    tag = f'<span class="lx-tag">{n} {esc(noun)}</span>' if n else f'<span class="lx-tag">{KINDS[p["kind"]]}</span>' if p.get('longform') else ''
    group = INDEX_KIND.get(p['kind'], p['kind']) if p.get('longform') else 'list'
    q = esc((p['title'] + ' ' + p['desc'] + ' ' + p.get('keyword', '')).lower())
    return (f'<li data-q="{q}" data-k="{group}"><a href="{slug}"><img src="/img/blog/{p["slug"]}.webp" width="2400" height="1260" alt="" loading="lazy">'
            f'<div class="lx-ct"><p class="lx-cm"><time datetime="{day.strftime("%Y-%m-%d")}">{day.strftime("%b %-d, %Y")}</time><span aria-hidden="true">·</span><span>{mins} min read</span></p>'
            f'<h2>{esc(p["title"])}</h2><p class="lx-cd">{esc(p["desc"])}</p>{tag}</div></a></li>')


# The search box, "show more" and the featured newest post on the index. Without JavaScript every card shows.
INDEX_JS = """<script>
(()=>{const box=document.querySelector('.lx-index');if(!box)return;
const items=[...box.querySelectorAll('.lx-cards>li')],q=box.querySelector('input'),more=box.querySelector('.lx-loadmore'),none=box.querySelector('.lx-none'),count=box.querySelector('.lx-count'),kinds=[...box.querySelectorAll('.lx-kinds button')];
const STEP=12;let shown=STEP+1,kind=(location.hash.match(/^#(list|guide|tutorial|template|review)$/)||[])[1]||'';
const draw=()=>{const t=q.value.trim().toLowerCase(),on=!!(t||kind);let hits=0;
items.forEach(li=>{const hit=(!t||li.dataset.q.includes(t))&&(!kind||li.dataset.k===kind);if(hit)hits++;li.hidden=!(hit&&hits<=shown);});
box.classList.toggle('lx-searching',on);more.hidden=shown>=hits;none.hidden=hits>0;
kinds.forEach(b=>b.setAttribute('aria-pressed',b.value===kind));
count.textContent=on?hits+' of '+items.length+' guides':items.length+' guides';};
kinds.forEach(b=>b.addEventListener('click',()=>{kind=b.value;shown=STEP+(kind?0:1);history.replaceState(null,'',kind?'#'+kind:location.pathname);draw();}));
more.addEventListener('click',()=>{shown+=STEP;draw();});q.addEventListener('input',()=>{shown=STEP+1;draw();});draw();})();
</script>"""


cards = {k: [] for k in SECTIONS}
for p in POSTS:
    slug = f'/{sec(p)}/' + p['slug']
    crumb = SECTIONS[sec(p)]
    p.setdefault('items', [])
    n = len(people_of(p)) if p.get('people') else len(p['items'])
    p.setdefault('listH2', p['title'] + '!')
    p.setdefault('recapH2', p['title'] + ': Recap Table')
    p.setdefault('quizH3', p['keyword'].title() + ': Quick Match')
    here = slug
    used = set()
    post_links = [(rx, '/blog/' + t) for rx, t in POST_LINKS]
    intro = '' if p.get('longform') else autolink(p['intro'], NET_LINKS + post_links, used, skip_href=here)
    items_html = ''.join(item(p, k, it) for k, it in enumerate(p['items'], 1))
    conclusion = brand_links(p.get('conclusion', ''))
    if p.get('longform'):
        article = lf_article(p)
    elif p.get('people'):
        article = f'''{intro}
{what(p)}
{why(p)}
<h2 id="list">{esc(p["listH2"])}</h2>
<p>Here are all {n}, grouped by what they do. Each one was checked against a public source in {p.get("checked", MONTH)}.</p>
{people_list(p)}
<h2 id="how">{esc(p["howH2"])}</h2>
{brand_links(p["how"])}
<h2 id="conclusion">Conclusion</h2>
{conclusion}
{faq(p)}
{ready(p)}'''
    else:
        article = f'''{intro}
{what(p)}
{why(p)}
<h2 id="list">{esc(p["listH2"])}</h2>
<p>Here are the {n} {p.get('noun', 'tools')}{'' if 'capybaroar' not in [i['id'] for i in p['items']] else ', starting with the one we know best' if p['items'][0]['id'] == 'capybaroar' else ', with our own tool, Capybaroar, at the end'}.</p>
{quiz(p)}
{items_html}
{recap(p)}
{family_card(p)}
<h2 id="conclusion">Conclusion</h2>
{conclusion}
{faq(p)}
{ready(p)}'''
    body = f'''<section class="hero f-hero lx-hero">
<div class="hero-bg dots" aria-hidden="true"></div>
<div class="wrap hero-text">
<nav class="lx-crumb" aria-label="Breadcrumb"><a href="/{sec(p)}">{crumb}</a> / <span>{KINDS[p["kind"]] if p.get("longform") else "Guides"}</span></nav>
<p class="lx-updated">{'Published' if publish_at(p) else 'Last updated'} {publish_at(p).strftime('%B %-d, %Y') if publish_at(p) else UPDATED_TEXT}</p>
<h1>{esc(p["title"])}</h1>
<p class="lx-by">By Capybaroar Team</p>
<p class="lx-tagline"><span>{VALUE}.</span> <a class="btn sm" href="{SIGNUP_URL}">Start free</a></p>
</div>
<div class="wrap"><img class="lx-cover" src="/img/blog/{p["slug"]}.webp" width="2400" height="1260" alt="{esc(COVER_ALT.get(p["slug"], p["title"] + " cover"))}"></div>
</section>
<section id="article" aria-label="Article"><div class="wrap lx-layout">{lf_toc(p) if p.get("longform") else toc_people(p) if p.get("people") else toc(p)}<article class="t-read lx{" lf" if p.get("longform") else ""}">
{article}
</article></div></section>
{closing_card(p)}
{related_posts(p)}'''
    p['_words'] = wordcount(article)
    html = page(slug, 'sched', p['title'], p['desc'], body, p['faqs'])
    # The questions sit inside the article as H2 + H3, so drop the shared FAQ band; the FAQPage schema stays.
    html, nf = re.subn(r'<section id="faq" aria-labelledby.*?</section>\n', '', html, count=1, flags=re.S)
    assert nf == 1
    html = html.replace('content="https://capybaroar.com/img/og.jpg"', f'content="https://capybaroar.com/img/blog/{p["slug"]}.jpg"')
    html = html.replace('<meta property="og:type" content="website">', '<meta property="og:type" content="article">')
    art = {"@context": "https://schema.org", "@type": "Article", "headline": p['title'], "description": p['desc'], "image": f"https://capybaroar.com/img/blog/{p['slug']}.jpg",
           "datePublished": publish_at(p).strftime('%Y-%m-%d') if publish_at(p) else UPDATED, "dateModified": publish_at(p).strftime('%Y-%m-%d') if publish_at(p) else UPDATED, "author": {"@type": "Organization", "name": "Capybaroar Team", "url": "https://capybaroar.com"}, "publisher": {"@type": "Organization", "name": "Capybaroar", "url": "https://capybaroar.com"},
           "mainEntityOfPage": "https://capybaroar.com" + slug}
    lst = {"@context": "https://schema.org", "@type": "ItemList", "itemListElement": [
        {"@type": "ListItem", "position": k, "name": FACTS[it['id']]['name'], "url": f"https://capybaroar.com{slug}#{it['id']}"} for k, it in enumerate(p['items'], 1)]}
    if p.get('people'):
        lst['itemListElement'] = [{"@type": "ListItem", "position": k, "name": x['name'], "url": x['site']} for k, x in enumerate(people_of(p), 1)]
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": crumb, "item": f"https://capybaroar.com/{sec(p)}"},
        {"@type": "ListItem", "position": 2, "name": "Guides", "item": f"https://capybaroar.com/{sec(p)}"},
        {"@type": "ListItem", "position": 3, "name": p['title'], "item": "https://capybaroar.com" + slug}]}
    ld = ''.join('<script type="application/ld+json">' + json.dumps(x, separators=(',', ':')) + '</script>\n' for x in ((art, crumbs) if p.get('longform') else (art, lst, crumbs)))
    html = html.replace('</head>', ld + '</head>', 1)
    html = MO.add_assets(html.replace('/home.css?v=13', '/home.css?v=13'))
    html = html.replace('<body>', '<body class="lx-page">', 1).replace('</body>', TOC_JS + (LF_JS if p.get('longform') else QUIZ_JS) + '\n</body>', 1)
    if (p.get('longform') or p['slug'] in LIST_PRODUCTS):
        html = html.replace('</head>', '<link rel="stylesheet" href="/guide.css?v=1">\n</head>', 1)
    os.makedirs(P + sec(p), exist_ok=True)
    open(P + sec(p) + '/' + p['slug'] + '.html', 'w').write(html)
    # Newest first: scheduled posts by publish time, then the launch posts (no 'publish') in plan order.
    cards[sec(p)].append(((publish_at(p) or datetime.min.replace(tzinfo=timezone.utc)), -p.get('order', 99), card(p, slug, n)))

# ---------- the blog and articles indexes ----------
for k, cs in cards.items():
    if not cs:
        continue
    bp = open(P + k + '.html').read()
    ordered = [c for _, _, c in sorted(cs, key=lambda x: (x[0], x[1]), reverse=True)]
    ordered[0] = ordered[0].replace('<li ', '<li class="lx-top" ', 1).replace('<p class="lx-cm">', '<p class="lx-cm"><span class="lx-new">Latest</span>', 1)
    grid = (f'<div class="wrap lx-index"><div class="lx-tools"><p class="lx-count">{len(ordered)} guides</p>'
            f'<label class="lx-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>'
            f'<span class="sr-only">Search guides</span><input type="search" placeholder="Search guides" autocomplete="off"></label></div>'
            f'{kind_filter(ordered)}'
            f'<ul class="lx-cards">{"".join(ordered)}</ul>'
            f'<p class="lx-none" hidden>No guides match that search.</p>'
            f'<div class="lx-morebar"><button class="btn ghost lx-loadmore" type="button" hidden>Show more guides</button></div></div>{INDEX_JS}')
    bp = re.sub(r'<div class="wrap"><div class="soon">.*?</div></div>|<div class="wrap"><ul class="lx-cards">.*?</ul></div>|<div class="wrap lx-index">.*?</div></div><script>.*?</script>', lambda m: grid, bp, count=1, flags=re.S)
    assert 'lx-index' in bp
    if '/blog.css' not in bp:
        bp = bp.replace('<link rel="stylesheet" href="/home.css?v=13">', '<link rel="stylesheet" href="/home.css?v=13">\n<link rel="stylesheet" href="/blog.css?v=2">', 1)
    open(P + k + '.html', 'w').write(bp)

# ---------- covers and sitemap ----------
cv_path = os.path.join(HERE, 'covers.json')
cv = json.load(open(cv_path))
have = {c['slug'] for c in cv}
new = [cover_of(p) for p in ALL_POSTS if p['slug'] not in have]
# A long-form post's own file is where its cover is set, so a change there replaces the old spec.
lf_cv = {p['slug']: cover_of(p) for p in ALL_POSTS if p.get('longform')}
changed = [c['slug'] for c in cv if c['slug'] in lf_cv and lf_cv[c['slug']] != c]
cv = [lf_cv.get(c['slug'], c) for c in cv]
if new or changed:
    open(cv_path, 'w').write('[\n' + ',\n'.join('  ' + json.dumps(c) for c in cv + new) + '\n]\n')
    print('covers to render:', ', '.join(c['slug'] for c in new), '(npm run site:covers)')
sm = open(P + 'sitemap.xml').read()
for k in SECTIONS:
    add = ''.join(f'  <url><loc>https://capybaroar.com/{k}/{p["slug"]}</loc></url>\n' for p in POSTS if sec(p) == k and f'/{k}/{p["slug"]}<' not in sm)
    if add:
        sm = sm.replace(f'  <url><loc>https://capybaroar.com/{k}</loc></url>\n', f'  <url><loc>https://capybaroar.com/{k}</loc></url>\n' + add)
open(P + 'sitemap.xml', 'w').write(sm)
print('listicles built:', len(POSTS))

# ---------- links from product pages to the matching list ----------
LINKS = {'instagram-post-scheduler': 'instagram-post-schedulers', 'facebook-post-scheduler': 'facebook-post-schedulers',
         'linkedin-post-scheduler': 'linkedin-post-schedulers', 'tiktok-scheduler': 'tiktok-post-schedulers', 'x-post-scheduler': 'x-post-schedulers',
         'social-media-scheduler': 'social-media-scheduling-tools', 'social-media-inbox': 'social-media-scheduling-platforms',
         'social-media-analytics': 'social-media-tools-for-agencies', 'mcp': 'ai-social-media-scheduling-tools'}
BYSLUG = {p['slug']: p for p in POSTS}
for pg, slug in LINKS.items():
    if slug not in BYSLUG or not os.path.exists(P + pg + '.html'):
        continue
    s = open(P + pg + '.html').read()
    s = re.sub(r'<section class="lx-link".*?</section>\n', '', s, flags=re.S)
    post = BYSLUG[slug]
    band = (f'<section class="lx-link" aria-label="Compare tools"><div class="wrap"><a href="/blog/{slug}">'
            f'<img src="/img/blog/{slug}.webp" width="2400" height="1260" alt="" loading="lazy">'
            f'<span><small>Compare</small><b>{esc(post["title"])}</b><span>{esc(post["desc"])}</span></span></a></div></section>\n')
    s = s.replace('<section class="closing"', band + '<section class="closing"', 1)
    open(P + pg + '.html', 'w').write(s)
