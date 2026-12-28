"""Builds /integrations: every network, blog, store and AI app Capybaroar connects to, on one page. Run by build_tools.py after
the industry pages, so page(), CLOSE and the menus are loaded. What's listed comes from integrations.py and agents.json."""
import html as _h
import integrations as IG
import sell

WAYS = [('/social-media-automation', 'i-repeat', 'RSS feeds', 'New articles become posts'), ('/bulk-scheduling', 'i-upload', 'CSV files', 'Hundreds of posts at once'),
        ('/api', 'i-layers', 'REST API and webhooks', 'Build your own connection'), ('/mcp', 'i-bot', 'MCP', 'Any AI app that takes a link')]


def tile(mark, name, line, href='', id_=''):
    t = f'{mark}<span><b>{name}{ico("i-arrow") if href else ""}</b><small>{line}</small></span>'
    return f'<li{f" id={id_}" if id_ else ""}>' + (f'<a href="{href}">{t}</a>' if href else f'<div>{t}</div>') + '</li>'


def group(id_, title, items):
    return f'<div class="ig-g"><h2 id="{id_}">{title} <span class="ig-n">{len(items)}</span></h2><ul class="ig">{"".join(items)}</ul></div>'


nets = [tile(f'<svg class="nl" aria-hidden="true"><use href="#n-{i}"/></svg>', n, d, u) for u, i, n, d in CHANNELS_NAV] + [tile(IG.mark(i, 28), n, d, id_=i) for i, n, d in IG.CHAT]
blogs = [tile(IG.mark(i, 28), n, d, id_=i) for i, n, d in IG.BLOGS]
apps = [tile(m, n, AGENT_ROLE[u[1:]], u) for u, n, m in AGENTS_NAV]
ways = [tile(f'<span class="dd-i">{ico(i)}</span>', n, d, u) for u, i, n, d in WAYS]
assert len(nets) == 14, 'the site says 14 networks'
body = f'''<section class="hero f-hero">
{recook_parts.BACKDROP}
<div class="wrap hero-text">
<h1>Connect every place <span class="dim">you post.</span></h1>
<p class="lead">{len(nets)} networks, {len(blogs)} blogs and stores, and the AI you already use.</p>
<div class="cta"><a class="btn" href="https://app.capybaroar.com/signup">Start free trial</a><a class="btn ghost" href="/pricing">See pricing</a></div>
<p class="note">14 days free. No card needed.</p>
</div>
</section>
<section class="ig-all" aria-label="Integrations"><div class="wrap">
{group('networks', 'Social networks', nets)}
{group('blogs', 'Blogs and stores', blogs)}
{group('ai-apps', 'AI apps', apps)}
{group('ways', 'Bring your posts in', ways)}
</div></section>''' + CLOSE.format(a='Every channel,', b='one calendar.')
qs = [('Do I need to install anything?', 'No. For most networks you sign in and press Allow. Blogs and stores usually ask for a key, and Capybaroar shows you where to copy it.'),
      ('Can my AI post to all of them?', 'Almost. YouTube is the one your AI app can’t reach, so you make those posts in Capybaroar.'),
      ('Does each one count as a connected account?', 'Yes. Every profile, page, blog or store you connect counts as one. Your AI apps don’t count.'),
      ('What if mine isn’t here?', 'Write to hello@capybaroar.com and tell us which one you need. You can also build your own connection with the API.')]
open(P + 'integrations.html', 'w').write(page('/integrations', 'ai', 'Integrations: every network and AI app | Capybaroar',
     'Post to Instagram, TikTok, LinkedIn, YouTube, X, WordPress, Shopify and more from one calendar, with ChatGPT, Claude or the AI you already use.', body, qs))
sm = open(P + 'sitemap.xml').read()
if 'capybaroar.com/integrations<' not in sm:
    open(P + 'sitemap.xml', 'w').write(sm.replace('  <url><loc>https://capybaroar.com/mcp</loc></url>\n', '  <url><loc>https://capybaroar.com/mcp</loc></url>\n  <url><loc>https://capybaroar.com/integrations</loc></url>\n', 1))
print('integrations page built:', len(nets) + len(blogs) + len(apps))
