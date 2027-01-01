"""Builds one page for each kind of business (/for/restaurants, /for/gyms and the rest) and /industries, which lists them all.

Run by build_tools.py after every other page, so page(), hero(), CLOSE and the shared nav and footer are already loaded. The words are in
industries.py and the made-up businesses in cast.py. Every demo and view on a page stays with that page's own business, except on the
agencies page, which shows several clients. The menu's photos are 96px copies of img/shots/, in public/img/for/.
"""
import html as _h
import sell
from industries import INDUSTRIES
import ai_views as AI

os.makedirs(P + 'for', exist_ok=True)


def changelog():
    """Startups: Claude Code reads the changelog, and the posts land in Capybaroar."""
    k = [('tease', 'x threads', 'Mon, 8:30 AM'), ('why', 'linkedin', 'Wed, 8:30 AM'), ('now', 'x linkedin', 'Fri, 8:30 AM'), ('fun', 'bluesky mastodon', 'Sat, 10:00 AM')]
    chat = AI.chat('claude-code', 'Read CHANGELOG.md, then plan and schedule our launch week.', [('list_channels', '6 channels'), ('create_posts', '4 posts scheduled')], 'Your launch week is scheduled.')
    return f'<span class="a-pair">{chat}{AI.board([(*cast.post(p), x, w, "Scheduled", "y") for p, x, w in k], "One launch, on every network")}</span>'


WIDE = {'plan', 'changelog', 'campaigns'}  # these need the whole width too, like views.SPLIT_OUT


def cards(it):
    """Three views of the app, then three short text cards."""
    out, rest = [], []
    for k, (v, t, p) in enumerate(it['cards']):
        if v.startswith('i-'):
            rest.append(f'<li><span class="hl-i">{ico(v)}</span><h3>{t}</h3><p>{p}</p></li>')
            continue
        view = globals().get(v) if v == 'changelog' else getattr(views, v, None) or getattr(views.T, v)
        cast.use(cast.four(it['biz'])[k + 1] if it.get('mixed') else it['biz'])
        out.append(views.split(t, f'<p>{p}</p>', view, 0, width=3 if k else 6, full=v in WIDE))
    return f'<section id="tour" class="ht v-tour" aria-label="What it does"><div class="wrap"><div class="bt">{"".join(out)}</div><ul class="hli">{"".join(rest)}</ul></div></section>'


def run_by(it):
    """The headline's second line: "run by your" and a chip that turns through the AI apps we have pages for (acts.js)."""
    keys = ('claude-code', 'cursor', 'codex', 'chatgpt', 'github-copilot', 'grok') if it['slug'] == 'startups' else ('chatgpt', 'claude', 'grok', 'perplexity', 'manus')
    a = [AGENT_JSON['agents'][k] for k in keys]
    items = ''.join(f'<i{"" if k else " class=on"}><img src="/img/agents/logos/{x["logo"]}.svg" alt="" width="48" height="48">{x["name"]}</i>' for k, x in enumerate(a))
    return f'<span class="sr">run by {a[0]["name"]}, {a[1]["name"]} and more</span><span class="rot-l" aria-hidden="true">run by your <span class="rot" data-rot>{items}</span></span>'


def ind_head(id_, t):
    return f'<header class="head"><h2 id="{id_}">{t}</h2></header>'


def photo_cards(items):
    """Links to the industry pages, each with its photo."""
    return '<ul class="ind">' + ''.join(f'<li><a href="/for/{x["slug"]}">{views.T.pic(x["pic"])}<b>{x["name"]}{ico("i-arrow")}</b><small>{x["line"]}</small></a></li>' for x in items) + '</ul>'


def ind_body(it):
    key, who = it['biz'], it['who']
    k = [x['slug'] for x in INDUSTRIES].index(it['slug'])
    near = [INDUSTRIES[(k + s) % len(INDUSTRIES)] for s in (1, 4, 6, 9)]
    demo = acts.everything(key=key, one=not it.get('mixed'))
    row = acts.shots() if it.get('mixed') else acts.ideas(key)
    posts = 'Every client, in their own voice' if it.get('mixed') else f'Post ideas for {who}'
    says = ''.join(f'<li><p>{t}</p><button class="g-copy" type="button">{ico("i-copy")}<span>Copy</span></button></li>' for t in it['ask'])
    cast.use(key)
    top = hero('ai', '', f'Social media for {who},', '@@', it['lead'], demo)
    assert '<span class="dim">@@</span>' in top
    return (top.replace('<span class="dim">@@</span>', run_by(it), 1)
            + f'<section class="band-gray" aria-labelledby="posts-title"><div class="wrap">{ind_head("posts-title", posts)}</div>\n{row}\n</section>'
            + cards(it)
            + f'<section aria-labelledby="say-title"><div class="wrap">{ind_head("say-title", "Things you can ask your AI")}<ul class="g-prompts ind-say">{says}</ul></div></section>'
            + sell.networks(__import__("build_recook").NETS)
            + f'<section aria-labelledby="more-title"><div class="wrap">{ind_head("more-title", "More industries")}{photo_cards(near)}<p class="se-go"><a class="btn ghost" href="/industries">See all industries</a></p></div></section>'
            + CLOSE.format(a='Your posts,', b='done for the week.'))


BOTH = [('Will it post without asking me?', 'No. It saves drafts unless you tell it to schedule. You read the posts, change what you like, and approve them.'),
        ('Which networks does it work with?', 'Instagram, TikTok, Facebook, LinkedIn, X, YouTube, Pinterest, Threads, Bluesky and more. YouTube is the one your AI app can&rsquo;t reach, so you make those posts in Capybaroar.')]

for it in INDUSTRIES:
    qs = [(_h.unescape(q), _h.unescape(a)) for q, a in it['faq'] + BOTH]
    who = _h.unescape(it['who'])
    open(P + f'for/{it["slug"]}.html', 'w').write(page(f'/for/{it["slug"]}', 'ai', f'Social media for {who}, run by AI | Capybaroar',
        f'Plan, write and schedule posts for {who} by asking your AI. Works with ChatGPT and Claude, on Instagram, TikTok, Facebook and more. Try it free for 14 days.', ind_body(it), qs))

hub = f'''<section class="hero f-hero">
{recook_parts.BACKDROP}
<div class="wrap hero-text">
<h1>Made for your kind <span class="dim">of business.</span></h1>
<p class="lead">Pick yours, and see what your AI can post for you.</p>
</div>
<div class="wrap">{photo_cards(INDUSTRIES)}</div>
</section>''' + sell.networks(__import__("build_recook").NETS) + CLOSE.format(a='Your posts,', b='done for the week.')
open(P + 'industries.html', 'w').write(page('/industries', 'ai', 'Social media tools for every kind of business | Capybaroar',
    'See how restaurants, gyms, shops, salons, real estate agents, agencies and more run their social media with AI and Capybaroar.', hub, [
        ('What if my business isn’t here?', 'It’ll still work. Tell your AI what you do and who you want to reach, and it plans posts around that.'), *[(_h.unescape(q), _h.unescape(a)) for q, a in BOTH]]))

sm = open(P + 'sitemap.xml').read()
anchor = '  <url><loc>https://capybaroar.com/mcp</loc></url>\n'
assert anchor in sm
add = ''.join(f'  <url><loc>https://capybaroar.com{u}</loc></url>\n' for u in ['/industries'] + [f'/for/{x["slug"]}' for x in INDUSTRIES] if f'capybaroar.com{u}<' not in sm)
open(P + 'sitemap.xml', 'w').write(sm.replace(anchor, anchor + add, 1))
print('industry pages built:', len(INDUSTRIES))
