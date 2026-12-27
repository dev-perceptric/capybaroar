"""Builds the pages that sell: site/public/index.html, pricing.html and creative-engines.html. Each is the shell of
site/build/home-base.html (icons, header, footer) around a <main> from sell.py. The other builders read and refresh
home-base.html, so run this one last. It then adds the motion layer (build_motion.py) and finishes every page (build_recook.py)."""
import html as H
import json
import os
import re
import build_motion
import build_recook
import sell
import views

HERE = os.path.dirname(os.path.abspath(__file__))
P = os.path.join(HERE, '..', 'public') + os.sep
BASE = open(os.path.join(HERE, 'home-base.html'), encoding='utf-8').read()

SHEETS = '<link rel="stylesheet" href="/style.css?v=6">\n<link rel="stylesheet" href="/home.css?v=13">\n<link rel="stylesheet" href="/home-v3.css?v=' + build_recook.VER + '">\n' + sell.CSS
APP = {"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Capybaroar", "applicationCategory": "BusinessApplication", "operatingSystem": "Web",
       "url": "https://capybaroar.com/", "description": "Social media run by your AI: ask ChatGPT, Claude or our own agent, and posts are written and scheduled to 14 networks for your approval.",
       "publisher": {"@type": "Organization", "name": "Perceptric", "email": "hello@capybaroar.com"},
       "offers": [{"@type": "Offer", "name": p['name'], "price": str(p['price']), "priceCurrency": "USD"} for p in sell.PLANS]}


def faq_ld(items):
    return {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": H.unescape(q), "acceptedAnswer": {"@type": "Answer", "text": H.unescape(re.sub('<[^>]+>', '', a))}} for q, a in items]}


def build(name, title, desc, main, ld):
    """One page: the shared shell with its own head and <main>."""
    s = BASE
    url = 'https://capybaroar.com/' + ('' if name == 'index' else name)
    t, d = H.escape(title), H.escape(desc)
    s = re.sub(r'<title>.*?</title>', lambda m: f'<title>{t}</title>', s, count=1)
    for key, value in (('name="description"', d), ('property="og:url"', url), ('property="og:title"', t), ('property="og:description"', d), ('name="twitter:title"', t), ('name="twitter:description"', d)):
        s, n = re.subn(rf'(<meta {key} content=")[^"]*', lambda m: m.group(1) + value, s, count=1)
        assert n == 1, key
    s = s.replace('<link rel="canonical" href="https://capybaroar.com/">', f'<link rel="canonical" href="{url}">', 1)
    a, b = s.index('<link rel="stylesheet" href="/style.css'), s.index('</head>')
    s = s[:a] + SHEETS + ''.join(f'<script type="application/ld+json">{json.dumps(x, separators=(",", ":"))}</script>\n' for x in ld) + s[b:]
    a, b = s.index('<main id="main">') + len('<main id="main">'), s.index('</main>')
    s = s[:a] + '\n' + main + '\n' + s[b:]
    s = s.replace('</body>', sell.JS + '</body>', 1)
    open(P + name + '.html', 'w', encoding='utf-8').write(s)


claude = '<svg class="nl"><use href="#a-claude"/></svg>'
low = sell.PLANS[0]['price']
build('index', 'Capybaroar: let AI run your entire social media',
      f'Works with your ChatGPT or Claude. Say what you want, and your posts are written, scheduled to 14 networks and ready for your approval. 14 days free, then from ${low} a month.',
      sell.home_main(build_recook.SIDES, build_recook.NETROW, views.plan(ai=claude, who='Claude')), [APP, faq_ld(sell.HOME_FAQ)])
build('pricing', f'Pricing: your whole social media from ${low} a month | Capybaroar',
      'Three plans: ' + ', '.join(f'{p["name"]} ${p["price"]} for {p["accounts"]} accounts' for p in sell.PLANS) + '. Works with your ChatGPT or Claude. 14 days free, no card needed.',
      sell.pricing_main(), [APP, faq_ld(sell.PRICING_FAQ)])
build('creative-engines', f'{sell.COUNT} AI creative engines, pay as you go | Capybaroar',
      f'Make pictures, videos, voiceovers, music and brand graphics for your posts with {sell.COUNT} AI engines. Pay only for what you make, from {sell.usd(sell.lowest("image"))} a picture.',
      sell.engines_main(), [faq_ld(sell.ENGINES_FAQ)])
print('built the homepage, pricing and creative engines')

build_motion.run()
build_recook.run()
