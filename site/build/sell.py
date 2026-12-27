"""The pages that sell: the homepage, /pricing and /creative-engines, and the plan cards every other landing page shows.

- Plans, packs and engines live in sell.json. tests/site.test.ts checks the engines and packs against the app
  (src/lib/genRules.ts, src/lib/creditRules.ts), so a price here is always the price people pay.
- home_main(), pricing_main() and engines_main() return each page's <main>. build_home_v2.py puts them in the shared shell.
- plan_cards() is also used by landing.py on the feature and network pages.

Every claim comes from the app. Before adding one, check networks.ts, billing.ts and api/mcp.ts. Two limits to keep in mind:
YouTube can't be used by AI apps, and DMs work on Instagram, Facebook and Mastodon only.
The look is in public/sell.css. The plan cards' switch and steppers are in public/sell.js.
The homepage stays simple on purpose: one idea in each section, and nothing moves.
The plan and credits picked on a card go to sign-up in the link (?plan=pro&billing=year&credits=1000), and Billing in the app
starts from them (src/lib/planPick.ts).
Running cost: static files only, nothing added to the bill at Beta or Growth."""
import json
import os
import home_tiles as T

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(HERE, 'sell.json'), encoding='utf-8'))
PLANS, PACKS, GROUPS, FREE = DATA['plans'], DATA['packs'], DATA['groups'], DATA['free']
TEN = next(p for p in PACKS if p['price'] == 10)
ENGINES = [e for g in GROUPS for e in g['engines']]
COUNT = len(ENGINES)
V = '5'  # bump when sell.css or sell.js change
CSS = f'<link rel="stylesheet" href="/sell.css?v={V}">\n'
JS = f'<script src="/sell.js?v={V}" defer></script>\n'
SIGNUP = 'https://app.capybaroar.com/signup'
CTA = 'Start free trial'
NOTE = '14 days free. No card needed.'

# The networks an AI app can post to (networks.ts), then YouTube, which only people can post to.
AI_NETS = [('instagram', 'Instagram'), ('tiktok', 'TikTok'), ('facebook', 'Facebook'), ('linkedin', 'LinkedIn'), ('x', 'X'), ('threads', 'Threads'),
           ('pinterest', 'Pinterest'), ('bluesky', 'Bluesky'), ('mastodon', 'Mastodon'), ('discord', 'Discord'), ('telegram', 'Telegram'), ('wordpress', 'WordPress')]


def ico(name):
    return f'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><use href="#{name}"/></svg>'


def net(name):
    return f'<svg class="nl" aria-hidden="true"><use href="#n-{name}"/></svg>'


def fig(name):
    return f'<div class="fg" data-fig="{name}" aria-hidden="true"></div>'


def usd(credits):
    """What these credits cost at the usual rate, in dollars, rounded up to the cent."""
    cents = -(-credits * PACKS[0]['price'] * 100 // PACKS[0]['credits'])
    return f'${cents / 100:,.2f}'


def lowest(kind):
    return min(e['credits'] for g in GROUPS if g['kind'] == kind for e in g['engines'])


def head(a, b, line=''):
    return f'<h2>{a}{' ' + b if b else ''}</h2>' + (f'<p>{line}</p>' if line else '')


# ---------------------------------------------------------------------------------------------------------------
# Plans
# ---------------------------------------------------------------------------------------------------------------


def about(n):
    """Rounded down to two figures, as the app does (packWorth.ts): 166 is about 160."""
    step = 10 ** max(0, len(str(int(n))) - 2)
    return int(n // step * step)


def pictures(credits):
    return about(credits / next(e['credits'] for e in ENGINES if e['id'] == 'flux-2-pro'))


def rows():
    """What each plan has: Creator's card lists it all, and each one after it only what it adds."""
    logos = ''.join(f'<li title="{t}">{net(n)}<span class="sr">{t}</span></li>' for n, t in AI_NETS)
    return {
        'creator': [
            ('i-send', f'Your AI posts everywhere<ul class="sp-nets">{logos}</ul>', 'Ask in ChatGPT, Claude or Capybaroar. You can post to YouTube too, from the calendar.'),
            ('i-reply', 'Answers your DMs and comments', 'DMs on Instagram, Facebook and Mastodon. Comments on those, and on Threads, X, LinkedIn Pages and Bluesky.'),
            ('i-image', f'<a href="/creative-engines">{COUNT} creative engines</a>', f'Pay as you go for pictures, videos and voices. A picture starts at {usd(lowest("image"))}.'),
            ('i-calendar', 'Unlimited posts', 'Schedule as far ahead as you like.'),
            ('i-chart', 'Analytics for your networks', 'Instagram, Facebook, YouTube, LinkedIn, X, Threads, Pinterest, Bluesky and Mastodon.'),
        ],
        'pro': [
            ('i-check-circle', 'Client approvals', 'Clients say yes or no to each post before it goes out.'),
            ('i-file', 'Reports for your clients', 'Send results as a link or a PDF, or have them emailed every week or month.'),
        ],
        'agency': [
            ('i-tag', 'Your logo on reports', 'Your logo and color, so reports look like they came from you.'),
            ('i-shield', 'A credit limit for each brand', 'So one busy client can&rsquo;t use up everyone&rsquo;s credits.'),
        ],
    }


def row(icon, text, tip):
    name = text.split('<ul')[0]
    if name.startswith('<a'):
        name = name.split('>')[1].split('<')[0]
    return f'<li>{ico(icon)}<span>{text}</span><button type="button" class="sp-i" aria-label="More about: {name}"><span role="tooltip">{tip}</span></button>{ico("i-check")}</li>'


def many(n, one, more):
    return f'Unlimited {more}' if n is None else f'{n} {one if n == 1 else more}'


def plan_cards():
    out, below, has = '', None, rows()
    for p in PLANS:
        hot = p['id'] == 'pro'
        out += f'''<article class="sp{' sp-hot' if hot else ''}" data-plan="{p['id']}" data-month="{p['price']}" data-year="{p['yearly']}">
<h3>{p['name']}{'<em>Recommended</em>' if hot else ''}</h3>
<p class="sp-price">$<b data-price>{p['price']}</b><small>/ month</small></p>
<p class="sp-year"><span data-bill>Billed monthly after your trial</span></p>
<a class="btn{'' if hot else ' ghost'}" href="{SIGNUP}?plan={p['id']}">Try 14 days free{ico('i-arrow')}</a>
<p class="sp-big">{p['accounts']} connected accounts</p>
<div class="sp-cr"><p><b data-cr>{FREE} free AI credits</b><small data-cr-sub>Pay as you go from ${PACKS[0]['price']}</small></p><span class="sp-step" hidden><button type="button" data-step="-1" aria-label="Fewer credits"></button><button type="button" data-step="1" aria-label="More credits"></button></span></div>
<p class="sp-who"><span>{ico('i-users')}{many(p['people'], 'person', 'people')}</span><span>{ico('i-layers')}{many(p['brands'], 'brand', 'brands')}</span></p>
{f'<p class="sp-plus">Everything in {below}, plus:</p>' if below else ''}
<ul class="sp-list">{''.join(row(*x) for x in has[p['id']])}</ul>
</article>'''
        below = p['name']
    packs = json.dumps([[p['credits'], p['price']] for p in PACKS], separators=(',', ':'))
    return f'''<div class="sp-all" data-plans data-free="{FREE}" data-packs="{packs}">
<div class="sp-sw" role="group" aria-label="Billing" hidden><button type="button" data-bill-by="month" aria-pressed="true">Monthly</button><button type="button" data-bill-by="year" aria-pressed="false">Yearly<em>Save 20%</em></button></div>
<div class="sp-grid">{out}</div>
<aside class="sp-more"><div><b>More than {PLANS[-1]['accounts']} accounts?</b><p>Tell us how many, and we&rsquo;ll work out a plan with you.</p></div><a class="btn" href="mailto:hello@capybaroar.com?subject=More%20accounts">Talk to us{ico('i-arrow')}</a></aside>
</div>'''


PLAN_NOTE = '<p class="sp-note">Write with your own ChatGPT or Claude, with nothing extra to pay us for it. AI credits are pay as you go, and what you don&rsquo;t use rolls over to next month.</p>'


def plans_section(title=('Simple pricing', '')):
    return f'''<section id="pricing" class="band-gray" aria-label="Pricing">
<div class="wrap">
<header class="head">{head(*title)}</header>
{plan_cards()}
{PLAN_NOTE}
</div>
</section>'''


# ---------------------------------------------------------------------------------------------------------------
# Homepage sections
# ---------------------------------------------------------------------------------------------------------------
READY = [('instagram', 'Rye is back. Fresh from the oven at 9, gone by noon.', 'loaf'),
         ('linkedin', 'We spent two months on one loaf. Here is what changed.', 'shape'),
         ('x', 'New rye. Friday, 9 AM. The first loaf comes out at 8:58.', 'shelf')]


def hero():
    posts = ''.join(f'<li>{T.pic(p)}<span><b>{net(n)}{dict(AI_NETS)[n]}</b>{t}</span></li>' for n, t, p in READY)
    return f'''<section class="hm">
<div class="wrap hm-in">
<div class="hm-tx">
<h1>Let AI run your entire social&nbsp;media.</h1>
<p class="lead">Tell ChatGPT or Claude what you want. Capybaroar writes the posts, schedules them and waits for your approval.</p>
<div class="cta"><a class="btn" href="{SIGNUP}">{CTA}</a><a class="btn ghost" href="#pricing">See pricing</a></div>
<p class="note">{NOTE}</p>
</div>
<div class="hm-pic" aria-hidden="true">
<p class="hm-me">We launch our rye bread on Friday. Post it everywhere at 9 AM.</p>
<div class="hm-card"><p><b>Ready for your approval</b><span>Fri, 9:00 AM</span></p><ul>{posts}</ul><p><span>and {len(AI_NETS) - len(READY)} more networks</span><span class="btn sm">Approve all</span></p></div>
</div>
</div>
</section>'''


def networks(nets):
    """Every network, standing still. `nets` is build_recook.NETS."""
    return f'''<section id="networks" class="hn" aria-label="Networks">
<div class="wrap"><ul>{''.join(f'<li><a href="{h}">{net(n)}{t}</a></li>' for n, t, h in nets)}</ul></div>
</section>'''


def jobs():
    items = [('/ai-social-media-agent', 'bubbles', 'Writes your posts', 'A caption for each network, from one message.'),
             ('/social-media-calendar', 'month', 'Posts on time', 'Plan a week or a month, and it goes out by itself.'),
             ('/social-media-inbox', 'bell', 'Answers people', 'Comments and DMs land in one list, with replies drafted for you.'),
             ('/creative-engines', 'tokens', 'Makes pictures and videos', f'{COUNT} creative engines. Pay only for what you make, from {usd(lowest("image"))}.')]
    return f'''<section id="features" aria-label="What it does">
<div class="wrap">
<header class="head">{head('Your social media, handled', '')}</header>
<ul class="hj">{''.join(f'<li><a href="{u}"><span class="hj-art">{fig(f)}</span><h3>{t}</h3><p>{d}</p></a></li>' for u, f, t, d in items)}</ul>
</div>
</section>'''


def how():
    steps = [('Connect your accounts', 'Sign in to each network once.'),
             ('Add Capybaroar to your AI', 'Paste one link into ChatGPT or Claude. No AI app? Use the agent inside Capybaroar.'),
             ('Say what you want', 'Approve the posts, and they go out on time.')]
    links = ''.join(f'<li>{net(n)}<span><b>{who}</b><small>{dict(AI_NETS)[n]}</small></span><em>{ico("i-check")}Connected</em></li>' for n, who in
                    (('instagram', 'leafandloaf'), ('facebook', 'Leaf &amp; Loaf'), ('tiktok', 'leafandloaf'), ('linkedin', 'Leaf &amp; Loaf')))
    return f'''<section id="how" aria-label="How it works">
<div class="wrap">
<div class="hh">
<div class="hh-tx">{head('Set up in 3 steps', '')}
<ol>{''.join(f'<li><h3>{t}</h3><p>{d}</p></li>' for t, d in steps)}</ol>
<a class="btn" href="{SIGNUP}">{CTA}</a></div>
<div class="hh-pic" aria-hidden="true"><div class="ha"><p><b>Channels</b></p><ul>{links}</ul></div></div>
</div>
</div>
</section>'''


def results():
    return f'''<section id="results" aria-label="Analytics">
<div class="wrap">
<div class="hh hh-flip">
<div class="hh-tx">{head('See what works', '')}
<p>Your best posts and your best times, for every network that shares its numbers. Then ask for more like them.</p>
<a class="btn ghost" href="/social-media-analytics">See analytics</a></div>
<div class="hh-pic" aria-hidden="true">{T.analytics()}</div>
</div>
</div>
</section>'''


def engines_band():
    cards = ''.join(f'<li>{ico(g["icon"])}<h3>{g["title"]}</h3><b>from {usd(lowest(g["kind"]))}</b></li>' for g in GROUPS)
    return f'''<section id="engines" aria-label="Creative engines">
<div class="wrap">
<header class="head">{head(f'{COUNT} creative engines', '', 'Pay as you go, only for what you make. Unused credits roll over to next month.')}</header>
<ul class="se-list">{cards}</ul>
<p class="se-go"><a class="btn ghost" href="/creative-engines">See every price</a></p>
</div>
</section>'''


def faq(items):
    rows = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>\n' for q, a in items)
    return f'''<section id="faq" aria-labelledby="faq-title">
<div class="wrap faq-wrap">
<header class="head">
<h2 id="faq-title">Frequently asked questions</h2>
<p>Something else? Write to <a href="mailto:hello@capybaroar.com">hello@capybaroar.com</a>.</p>
</header>
<div class="faq">
{rows}</div>
</div>
</section>'''


def closing(a, b):
    """build_motion.py turns this into the card every page ends with."""
    return f'''<section class="closing" aria-labelledby="closing-title">
<div class="wrap"><div class="closing-card"><div><h2 id="closing-title">{a} {b}</h2><p>{NOTE}</p></div>
<div class="cta"><a class="btn" href="{SIGNUP}">{CTA}</a><a class="btn ghost" href="https://app.capybaroar.com/login">Log in</a></div></div></div>
</section>'''


Q_ASK = ('Will AI post without asking me?', 'No. Posts are saved as drafts for you to approve, unless you tell your AI to schedule them.')
Q_PLAN = ('Which ChatGPT or Claude plan do I need?', 'Claude works on every plan, Free included. OpenAI lists custom connections for ChatGPT Business, Enterprise and Edu, so you may not see the option on other plans. If you don&rsquo;t use either, Capybaroar has its own agent, which runs on pay-as-you-go credits.')
Q_NETS = ('Where can it post?', 'Instagram, TikTok, Facebook, LinkedIn profiles and Pages, X, Threads, Pinterest, Bluesky, Mastodon, Discord, Telegram and WordPress. You can post to YouTube too, from the calendar. AI apps can&rsquo;t use your YouTube channel, so a person on your team sends those.')
Q_DMS = ('Which DMs and comments can it answer?', 'DMs on Instagram, Facebook and Mastodon. Comments and replies on Instagram, Facebook, Threads, X, LinkedIn Pages, Bluesky and Mastodon.')
Q_PAYG = ('What does pay as you go mean?', f'Writing with your own AI costs nothing extra. When you want a picture, a video or a voiceover, you use credits: a picture starts at {usd(lowest("image"))}. You see the price first, and you get credits back if something fails. Credits you don&rsquo;t use roll over to next month, for up to 12 months. <a href="/creative-engines">See every price</a>.')
Q_FREE = ('Is there a free plan?', f'No. You get 14 days free without a card. After that, plans start at ${PLANS[0]["price"]} a month.')
Q_CANCEL = ('Can I cancel anytime?', 'Yes, from Settings, Billing. Your plan stays active to the end of the period you paid for.')
Q_ACCOUNT = ('What counts as a connected account?', 'One profile or page you post to: an Instagram account, a Facebook Page, a LinkedIn profile and so on.')
Q_MORE = ('What else is different between plans?', 'People, brands and approvals. Creator has 1 brand and 3 people. Pro has 5 brands, unlimited people, client approvals and reports. Agency has unlimited brands, and reports with your own logo.')
Q_STATS = ('Which networks have analytics?', 'Instagram, Facebook, YouTube, LinkedIn, X, Threads, Pinterest, Bluesky and Mastodon. TikTok, Discord, Telegram and WordPress don&rsquo;t send us post numbers.')

HOME_FAQ = [Q_ASK, Q_PLAN, Q_NETS, Q_PAYG, Q_CANCEL]
PRICING_FAQ = [Q_FREE, Q_PLAN, Q_PAYG, Q_ACCOUNT, Q_MORE, Q_STATS, Q_DMS, Q_CANCEL]
ENGINES_FAQ = [
    ('What is a credit?', f'It&rsquo;s how you pay for anything the engines make. {PACKS[0]["credits"]:,} credits cost ${PACKS[0]["price"]}, so 1 credit is 1 cent. The ${PACKS[-1]["price"]} pack is 20% off.'),
    ('Do unused credits roll over?', 'Yes. Credits you buy roll over from month to month, for up to 12 months. Add $1 or more when you need to. On a paid plan, you can also turn on automatic top-ups with a monthly limit.'),
    ('What if something fails?', 'You get the credits back.'),
    ('Which engine should I pick?', 'You don&rsquo;t have to. Describe what you want, and Capybaroar picks the engine that fits. You can change it before you press the button.'),
    ('Can I use the engines from ChatGPT or Claude?', 'From ChatGPT, yes: ask for a picture or a video, and it lands in your post. Signing in from Claude covers posts, comments and results. To make pictures there too, connect Claude with a private MCP link, or make them in Capybaroar.'),
    ('Can I try them first?', f'Yes. The 14-day trial comes with {FREE} free credits, enough for about {pictures(FREE)} pictures. You can buy more during the trial, and you&rsquo;ll need a plan to keep using them after it.'),
]


def home_main(nets):
    return '\n\n'.join([hero(), networks(nets), jobs(), how(), results(), plans_section(), faq(HOME_FAQ), closing('Your next month of posts,', 'planned today')])


# ---------------------------------------------------------------------------------------------------------------
# /pricing
# ---------------------------------------------------------------------------------------------------------------
def pricing_main():
    return '\n\n'.join([f'''<section class="hero price-hero sh-in">
<div class="hero-bg v-bg" aria-hidden="true"></div>
<div class="wrap hero-text">
<h1>Your whole social media, from $29 a month.</h1>
<p class="lead">{NOTE} Cancel anytime.</p>
</div>
<div class="wrap">
{plan_cards()}
{PLAN_NOTE}
</div>
</section>''', engines_band(), faq(PRICING_FAQ), closing('Your next month of posts,', 'planned today')])


# ---------------------------------------------------------------------------------------------------------------
# /creative-engines
# ---------------------------------------------------------------------------------------------------------------
def engines_main():
    size = TEN['credits']
    credit = {e['id']: e['credits'] for e in ENGINES}
    makes = [('i-image', size // credit['flux-2-pro'], 'everyday pictures', 'FLUX.2 Pro'), ('i-chart', size // credit['capy-infographic'], 'brand graphics', 'CapyInfographic Fast'),
             ('i-play', size // credit['capy-motion'], 'animated videos', 'CapyMotion'), ('i-video', size // credit['kling-3-pro'], '5-second clips', 'Kling 3 Pro')]
    groups = ''.join(f'''<article class="eg"><header>{ico(g['icon'])}<div><h2>{g['title']}</h2><p>{g['line']}</p></div></header>
<ul>{''.join(f'<li><span><b>{e["name"]}</b><small>{e["best"]}</small></span><span class="eg-p"><b>{usd(e["credits"])}</b><small>{e["unit"]}, <span class="nb">{e["credits"]} credits</span></small></span></li>' for e in g['engines'])}</ul></article>''' for g in GROUPS)
    full = PACKS[0]['price'] / PACKS[0]['credits']
    off = lambda p: round(100 - 100 * p['price'] / p['credits'] / full)  # noqa: E731
    packs = ''.join(f'<li><b>${p["price"]}</b><p>{p["credits"]:,} credits</p><small>About {pictures(p["credits"]):,} pictures</small>' + (f'<em>{off(p)}% off</em>' if off(p) else '') + '</li>' for p in PACKS)
    return '\n\n'.join([f'''<section class="hero price-hero sh-in">
<div class="hero-bg v-bg" aria-hidden="true"></div>
<div class="wrap hero-text">
<h1>{COUNT} creative engines. Pay only for what you make.</h1>
<p class="lead">Pictures, videos, voices and music for your posts, on one bill. No subscription for each tool, and you see the price before you click.</p>
<div class="cta"><a class="btn" href="{SIGNUP}">{CTA}</a><a class="btn ghost" href="#engines">See every price</a></div>
<p class="note">Your trial comes with {FREE} free credits. No card needed.</p>
</div>
</section>''', f'''<section id="engines" class="eg-sec" aria-label="Every engine and its price">
<div class="wrap"><div class="eg-grid">{groups}</div>
<p class="sp-note">{PACKS[0]['credits']} credits cost ${PACKS[0]['price']}.</p></div>
</section>''', f'''<section class="band-gray" aria-label="What {TEN['price']} dollars makes">
<div class="wrap">
<header class="head">{head(f'What ${TEN["price"]} makes.', 'Pick one, or mix them.')}</header>
<ul class="em">{''.join(f'<li>{ico(i)}<b>{n}</b><span>{t}</span><small>{e}</small></li>' for i, n, t, e in makes)}</ul>
</div>
</section>''', f'''<section id="packs" aria-label="Credit packs">
<div class="wrap">
<header class="head">{head(f'Add ${PACKS[0]["price"]}. Or ${PACKS[-1]["price"]}.', 'It rolls over.', 'Pay as you go, on every plan. What you don&rsquo;t use this month is there next month, for up to 12 months.')}</header>
<ul class="ep">{packs}</ul>
</div>
</section>''', faq(ENGINES_FAQ), closing('Make something', 'worth stopping for')])
