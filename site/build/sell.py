"""The pages that sell: the homepage, /pricing and /creative-engines, and the plan cards every other landing page shows.

- Plans, packs and engines live in sell.json. tests/site.test.ts checks the engines and packs against the app
  (src/lib/genRules.ts, src/lib/creditRules.ts), so a price here is always the price people pay.
- home_main(), pricing_main() and engines_main() return each page's <main>. build_home_v2.py puts them in the shared shell.
- plan_cards() is also used by landing.py on the feature and network pages.

Every claim comes from the app. Before adding one, check networks.ts, billing.ts and api/mcp.ts. Two limits to keep in mind:
YouTube can't be used by AI apps, and DMs work on Instagram, Facebook and Mastodon only.
The look is in public/sell.css. The hero's tabs, the plan cards' switch and steppers, and the calculator are in public/sell.js.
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
V = '4'  # bump when sell.css or sell.js change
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
    return f'<h2>{a} <span>{b}</span></h2>' + (f'<p>{line}</p>' if line else '')


# ---------------------------------------------------------------------------------------------------------------
# Plans
# ---------------------------------------------------------------------------------------------------------------
FIGS = {'pro': 'bell', 'agency': 'doors'}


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
        fg = f'<div class="sp-fig">{fig(FIGS[p["id"]])}</div>' if p['id'] in FIGS else ''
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
{fg}
</article>'''
        below = p['name']
    packs = json.dumps([[p['credits'], p['price']] for p in PACKS], separators=(',', ':'))
    return f'''<div class="sp-all" data-plans data-free="{FREE}" data-packs="{packs}">
<div class="sp-sw" role="group" aria-label="Billing" hidden><button type="button" data-bill-by="month" aria-pressed="true">Monthly</button><button type="button" data-bill-by="year" aria-pressed="false">Yearly<em>Save 20%</em></button></div>
<div class="sp-grid">{out}</div>
<aside class="sp-more"><div><b>More than {PLANS[-1]['accounts']} accounts?</b><p>Tell us how many, and we&rsquo;ll work out a plan with you.</p></div><a class="btn" href="mailto:hello@capybaroar.com?subject=More%20accounts">Talk to us{ico('i-arrow')}</a></aside>
</div>'''


PLAN_NOTE = '<p class="sp-note">Write with your own ChatGPT or Claude, with nothing extra to pay us for it. AI credits are pay as you go, and what you don&rsquo;t use rolls over to next month.</p>'


def plans_section(title=('Less than $1 a day', 'to get started.')):
    return f'''<section id="pricing" class="band-gray" aria-label="Pricing">
<div class="wrap">
<header class="head">{head(*title)}</header>
{plan_cards()}
{PLAN_NOTE}
</div>
</section>'''


# ---------------------------------------------------------------------------------------------------------------
# The hero's demo: a chat, and the posts it makes
# ---------------------------------------------------------------------------------------------------------------
READY = [('instagram', 'Rye is back. Fresh from the oven at 9, gone by noon.', 'loaf'),
         ('linkedin', 'We spent two months on one loaf. Here is what changed.', 'shape'),
         ('x', 'New rye. Friday, 9 AM. The first loaf comes out at 8:58.', 'shelf'),
         ('facebook', 'Friday, 9 AM: the first rye of the season. See you at the counter?', 'rack')]


def demo():
    def step(i, text):
        return f'<li style="--d:{i}s">{ico("i-check")}{text}</li>'
    rows = ''.join(f'<li style="--d:{2.6 + k * .18:.2f}s">{T.pic(p)}<span><b>{net(n)}{dict(AI_NETS)[n]}</b>{t}</span></li>' for k, (n, t, p) in enumerate(READY))
    more = ''.join(net(n) for n, _ in AI_NETS if n not in [r[0] for r in READY])
    return f'''<div class="wrap">
<div class="sd dots" id="demo" data-app="chatgpt">
<div class="sd-tabs" role="group" aria-label="Pick your AI">
<button type="button" data-pick="chatgpt" aria-pressed="true"><svg aria-hidden="true"><use href="#a-chatgpt"/></svg>ChatGPT</button>
<button type="button" data-pick="claude" aria-pressed="false"><svg aria-hidden="true"><use href="#a-claude"/></svg>Claude</button>
</div>
<div class="sd-cols">
<div class="sd-win sd-chat">
<p class="sd-bar"><svg class="g" aria-hidden="true"><use href="#a-chatgpt"/></svg><svg class="c" aria-hidden="true"><use href="#a-claude"/></svg><b class="g">ChatGPT</b><b class="c">Claude</b></p>
<p class="sd-me" style="--d:.2s">We launch our rye bread on Friday. Post it everywhere at 9 AM.</p>
<p class="sd-used" style="--d:.8s"><img src="/icon.svg" alt="" width="18" height="18">Using Capybaroar</p>
<ul class="sd-steps">{step(1.1, 'Wrote a caption for each network')}{step(1.5, 'Set every post for Friday, 9:00 AM')}{step(1.9, 'Saved them for your approval')}</ul>
<p class="sd-say" style="--d:2.3s">Your launch is ready on {len(AI_NETS)} networks. Nothing goes out until you say yes.</p>
</div>
<div class="sd-win sd-ready">
<p class="sd-bar"><img src="/icon.svg" alt="" width="18" height="18"><b>Ready for your approval</b><span>Fri, 9:00 AM</span></p>
<ul class="sd-posts">{rows}</ul>
<p class="sd-foot"><span class="sd-more">{more}</span><span class="btn sm" aria-hidden="true">Approve all</span></p>
</div>
</div>
</div>
</div>'''


# ---------------------------------------------------------------------------------------------------------------
# Homepage sections
# ---------------------------------------------------------------------------------------------------------------
def hero(sides):
    chip = lambda i, t: f'<span class="sh-chip"><svg aria-hidden="true"><use href="#a-{i}"/></svg>{t}</span>'  # noqa: E731
    return f'''<section class="hero sh">
<div class="hero-bg v-bg" aria-hidden="true"></div>
{sides}
<div class="wrap hero-text">
<h1>Let AI run your entire social&nbsp;media.</h1>
<p class="lead">Works with your {chip('chatgpt', 'ChatGPT')} or {chip('claude', 'Claude')}<br>Say what you want, and your posts are written, scheduled and ready for your approval.</p>
<div class="cta"><a class="btn" href="{SIGNUP}">{CTA}</a><a class="btn ghost" href="#pricing">See pricing</a></div>
<p class="note">{NOTE}</p>
</div>
{demo()}
</section>'''


def benefits(week):
    tiles = [
        (6, '/mcp', 'A week of posts from one message', 'Tell your AI what&rsquo;s coming up. It writes the week, and all you do is say yes.', week),
        (3, '/social-media-scheduler', 'Look at home on every network', 'Each caption is written for where it&rsquo;s going, so nothing reads like a copy and paste.', T.composer()),
        (3, '/social-media-inbox', 'Answer while they&rsquo;re ready to buy', 'Comments and DMs land in one list, and your AI can answer them for you.', T.inbox()),
        (4, '/social-media-analytics', 'Do more of what sells', 'See which posts bring reach, clicks and followers. Then ask for more like them.', T.analytics()),
        (2, '/link-in-bio', 'Turn your bio into a shop window', 'One page for every link, with clicks counted.', T.bio()),
    ]
    return f'''<section id="features" class="band-gray" aria-label="What you get">
<div class="wrap">
<header class="head">{head('Show up every day.', 'Get your week back.')}</header>
<div class="bt">{''.join(f'<a class="bt-{w}" href="{u}"><h3>{t}</h3><p>{d}</p><span class="bt-ui" aria-hidden="true">{ui}</span></a>' for w, u, t, d, ui in tiles)}</div>
</div>
</section>'''


def how():
    steps = [('tokens', 'Connect your accounts', 'Sign in to each network once.'),
             ('bubbles', 'Add Capybaroar to your AI', 'Paste one link into ChatGPT or Claude. It takes about a minute.'),
             ('bell', 'Say what you want', 'Approve the posts, and they go out on time.')]
    return f'''<section id="how" aria-label="How it works">
<div class="wrap">
<header class="head">{head('Set it up once.', 'Then just ask.')}</header>
<ol class="s3">{''.join(f'<li>{fig(f)}<h3><span>{k}</span>{t}</h3><p>{d}</p></li>' for k, (f, t, d) in enumerate(steps, 1))}</ol>
<p class="s3-go"><a class="btn" href="/mcp" data-connect>Connect your AI{ico('i-arrow')}</a></p>
</div>
</section>'''


def calculator():
    """The visitor's own numbers: what posting by hand costs them now. sell.js keeps it in step with the sliders."""
    pro = PLANS[1]
    return f'''<section id="cost" aria-label="What your time costs">
<div class="wrap sc">
<div class="sc-tx">{head('Posting by hand', 'costs more than you think.', 'Move the sliders to your own week.')}</div>
<div class="sc-card2" data-cost data-price="{pro['price']}">
<label><span>Hours a week on social media<output data-h>5</output></span><input type="range" min="1" max="20" value="5" name="hours"></label>
<label><span>What an hour of your time is worth<output data-r>$40</output></span><input type="range" min="15" max="150" step="5" value="40" name="rate"></label>
<div class="sc-out"><p><small>Your time now</small><b data-now>$867</b><span>a month</span></p><p class="y"><small>Capybaroar {pro['name']}</small><b>${pro['price']}</b><span>a month</span></p></div>
<p class="sc-say">Save <b data-min>74 minutes</b> a month, and it has paid for itself.</p>
</div>
</div>
</section>'''


def engines_band():
    cards = ''.join(f'<li>{ico(g["icon"])}<h3>{g["title"]}</h3><p>{", ".join(e["name"] for e in g["engines"])}</p><b>from {usd(lowest(g["kind"]))}</b></li>' for g in GROUPS)
    return f'''<section id="engines" aria-label="Creative engines">
<div class="wrap">
<div class="se">
<div class="se-tx">{head(f'{COUNT} creative engines.', 'Pay only for what you make.', 'Pictures, videos, voices and music for your posts. Pay as you go, and unused credits roll over to next month.')}<a class="btn se-btn" href="/creative-engines">See every engine{ico('i-arrow')}</a></div>
<ul class="se-list">{cards}</ul>
</div>
</div>
</section>'''


def faq(items):
    rows = ''.join(f'<details{" open" if k == 0 else ""}><summary>{q}</summary><p>{a}</p></details>\n' for k, (q, a) in enumerate(items))
    return f'''<section id="faq" aria-labelledby="faq-title">
<div class="wrap faq-wrap">
<header class="head">
<h2 id="faq-title">Questions. <span>Answers.</span></h2>
<p>Something else? Write to <a href="mailto:hello@capybaroar.com">hello@capybaroar.com</a>.</p>
</header>
<div class="faq">
{rows}</div>
</div>
</section>'''


def closing(a, b):
    """build_motion.py turns this into the calendar card."""
    return f'''<section class="closing" aria-labelledby="closing-title">
<div class="wrap"><div class="closing-card"><div><h2 id="closing-title">{a} <span>{b}</span></h2><p>{NOTE}</p></div>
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

HOME_FAQ = [Q_ASK, Q_PLAN, Q_NETS, Q_DMS, Q_PAYG, Q_FREE, Q_CANCEL]
PRICING_FAQ = [Q_FREE, Q_PLAN, Q_PAYG, Q_ACCOUNT, Q_MORE, Q_STATS, Q_DMS, Q_CANCEL]
ENGINES_FAQ = [
    ('What is a credit?', f'It&rsquo;s how you pay for anything the engines make. {PACKS[0]["credits"]:,} credits cost ${PACKS[0]["price"]}, so 1 credit is 1 cent. The ${PACKS[-1]["price"]} pack is 20% off.'),
    ('Do unused credits roll over?', 'Yes. Credits you buy roll over from month to month, for up to 12 months. Add $1 or more when you need to. On a paid plan, you can also turn on automatic top-ups with a monthly limit.'),
    ('What if something fails?', 'You get the credits back.'),
    ('Which engine should I pick?', 'You don&rsquo;t have to. Describe what you want, and Capybaroar picks the engine that fits. You can change it before you press the button.'),
    ('Can I use the engines from ChatGPT or Claude?', 'From ChatGPT, yes: ask for a picture or a video, and it lands in your post. Signing in from Claude covers posts, comments and results. To make pictures there too, connect Claude with a private MCP link, or make them in Capybaroar.'),
    ('Can I try them first?', f'Yes. The 14-day trial comes with {FREE} free credits, enough for about {pictures(FREE)} pictures. You can buy more during the trial, and you&rsquo;ll need a plan to keep using them after it.'),
]


def home_main(sides, networks, week):
    return '\n\n'.join([hero(sides), networks, benefits(week), how(), engines_band(), calculator(), plans_section(), faq(HOME_FAQ), closing('Your next month of posts,', 'planned today.')])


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
</section>''', engines_band(), calculator(), faq(PRICING_FAQ), closing('Your next month of posts,', 'planned today.')])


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
</section>''', faq(ENGINES_FAQ), closing('Make something', 'worth stopping for.')])
