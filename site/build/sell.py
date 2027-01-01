"""The pages that sell: the homepage, /pricing and /creative-engines.

- Plans, packs and engines live in sell.json. tests/site.test.ts checks the engines and packs against the app
  (src/lib/genRules.ts, src/lib/creditRules.ts), so a price here is always the price people pay.
- home_main(), pricing_main() and engines_main() return each page's <main>. build_home_v2.py puts them in the shared shell.
- What one picture or video costs in credits stays off the site on purpose. The app shows it before you press the button.
  What a whole pack makes is on the site (makes() and credits_section()), rounded down and always with "about".

Every claim comes from the app. Before adding one, check networks.ts, billing.ts and api/mcp.ts. Two limits to keep in mind:
YouTube can't be used by AI apps, and DMs work on Instagram, Facebook and Mastodon only.
The look is in public/sell.css. The plan cards' switch and steppers are in public/sell.js.
The homepage stays short on purpose: a demo of AI at work (acts.py), the logos, five cards, three steps, a strip of posts, plans, questions.
The plan and credits picked on a card go to sign-up in the link (?plan=pro&billing=year&credits=1000), and Billing in the app
starts from them (src/lib/planPick.ts).
Running cost: static files only, nothing added to the bill at Beta or Growth."""
import integrations
import json
import os
import acts

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(HERE, 'sell.json'), encoding='utf-8'))
PLANS, PACKS, GROUPS, FREE = DATA['plans'], DATA['packs'], DATA['groups'], DATA['free']
APPS = json.load(open(os.path.join(HERE, 'agents', 'agents.json'), encoding='utf-8'))['agents']
ENGINES = [e for g in GROUPS for e in g['engines']]
COUNT = len(ENGINES)
V = '13'  # bump when sell.css or sell.js change
CSS = f'<link rel="stylesheet" href="/sell.css?v={V}">\n'
JS = acts.JS + f'\n<script src="/sell.js?v={V}" defer></script>\n'
SIGNUP = 'https://app.capybaroar.com/signup'
CTA = 'Start free trial'
NOTE = 'Try it free for 14 days, with no card needed.'

# The networks an AI app can post to (networks.ts), then YouTube, which only people can post to.
AI_NETS = [('instagram', 'Instagram'), ('tiktok', 'TikTok'), ('facebook', 'Facebook'), ('linkedin', 'LinkedIn'), ('x', 'X'), ('threads', 'Threads'),
           ('pinterest', 'Pinterest'), ('bluesky', 'Bluesky'), ('mastodon', 'Mastodon'), ('discord', 'Discord'), ('telegram', 'Telegram'), ('wordpress', 'WordPress')]


# What credits make: the everyday engine of each kind (the one Capy picks by itself, genRules.ts), and a rewrite or reply.
COST = {e['id']: e['credits'] for e in ENGINES}
# Each shows the logo and name of the engine its number is for.
MAKES = [('flux-2-pro', COST['flux-2-pro'], 'pictures', 'with FLUX.2 Pro'),
         ('capy-infographic', COST['capy-infographic'], 'brand graphics', 'with CapyInfographic Fast'),
         ('kling-3-pro', COST['kling-3-pro'], '5-second videos', 'with Kling 3 Pro'),
         ('claude', DATA['write'], 'rewrites or replies', 'with Claude')]


def makes(credits, cost):
    """How many a pack makes, rounded down (to tens from 100 up) so it never promises too much. sell.js does the same."""
    n = credits // cost
    return n // 10 * 10 if n >= 100 else n


def ico(name):
    return f'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><use href="#{name}"/></svg>'


def net(name):
    return f'<svg class="nl" aria-hidden="true"><use href="#n-{name}"/></svg>'


FIELD = '<canvas class="px-field" data-kind="{}" aria-hidden="true"></canvas>'  # a field of plus marks, drawn by pixels/


def fig(name):
    return f'<div class="fg" data-fig="{name}" aria-hidden="true"></div>'


# The companies behind the engines: the logo files are in public/img/models (from Lobe Icons, MIT).
LOGOS = {'flux': 'FLUX', 'nano-banana': 'Nano Banana', 'kling': 'Kling', 'veo': 'Veo', 'ideogram': 'Ideogram', 'seedance': 'Seedance',
         'elevenlabs': 'ElevenLabs', 'minimax': 'MiniMax', 'stability': 'Stable Audio'}


def model(name):
    return f'<img src="/img/models/{name}.svg" alt="" width="24" height="24" loading="lazy">'


def logo_for(engine):
    """An engine's logo, by its id. Capybaroar's own engines show ours, and Lyria shows Google DeepMind's."""
    if engine.startswith('capy'):
        return '<img src="/icon.svg" alt="" width="24" height="24" loading="lazy">'
    if engine.startswith('lyria'):
        return model('veo')
    if engine.startswith('stable'):
        return model('stability')
    return model(next(k for k in LOGOS if engine.startswith(k)))


def head(a, b='', line=''):
    return f'<h2>{a}{' ' + b if b else ''}</h2>' + (f'<p>{line}</p>' if line else '')


# ---------------------------------------------------------------------------------------------------------------
# Plans
# ---------------------------------------------------------------------------------------------------------------


def rows():
    """What each plan has: Creator's card lists it all, and each one after it only what it adds."""
    logos = ''.join(f'<li title="{t}">{net(n)}<span class="sr">{t}</span></li>' for n, t in AI_NETS)
    return {
        'creator': [
            ('i-send', f'Your AI posts everywhere<ul class="sp-nets">{logos}</ul>', 'Ask in ChatGPT, Claude or Capybaroar. You can post to YouTube too, from the calendar.'),
            ('i-reply', 'Answers your DMs and comments', 'DMs on Instagram, Facebook and Mastodon. Comments on those, and on Threads, X, LinkedIn Pages and Bluesky.'),
            ('i-image', f'<a href="/creative-engines">{COUNT} creative engines</a>', 'Pay as you go for pictures, videos and voices.'),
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


def row(icon, text, tip, name=None):
    name = name or text.split('<ul')[0]
    if name.startswith('<a'):
        name = name.split('>')[1].split('<')[0]
    return f'<li>{icon if icon.startswith("<") else ico(icon)}<span>{text}</span><button type="button" class="sp-i" aria-label="More about: {name}"><span role="tooltip">{tip}</span></button>{ico("i-check")}</li>'


def many(n, one, more):
    return f'Unlimited {more}' if n is None else f'{n} {one if n == 1 else more}'


def x_row(p):
    """X charges us for every post, so each plan says how many it has."""
    return row(net('x'), f"{many(p['xAccounts'], 'X account', 'X accounts')}, {p['xPosts']:,} X posts a month", 'Each post in a thread counts as one. A link in an X post takes 20 credits, because X charges more for those.', 'X accounts and posts')


def app_logo(name):
    return f'<img src="/img/agents/logos/{name}.svg" alt="" width="24" height="24" loading="lazy">'


def ask():
    """The foot of every plan card: every plan works from the person's own ChatGPT or Claude (api/mcp.ts)."""
    logos = ''.join(f'<img src="/img/agents/logos/{x}.svg" alt="" width="22" height="22" loading="lazy">' for x in ('openai', 'claude'))
    return f'<p class="sp-ask"><span>{logos}</span>Post from ChatGPT and Claude</p>'


def more_rows():
    """What /pricing adds to the cards. The homepage keeps the short ones and links to the full list."""
    return {
        'creator': [
            ('i-upload', 'Bulk upload, a posting queue and repeating posts', 'Bring in up to 500 posts from one CSV file, or a stack of pictures and videos. A good post can come back every 1 to 26 weeks.'),
            ('i-text', 'First comments and threads', 'First comments on Instagram, Facebook and LinkedIn. Threads on X, Threads, Bluesky and Mastodon.'),
            ('i-rss', 'Blog articles turned into posts', 'Connect your blog&rsquo;s RSS feed, and each new article becomes a post.'),
            ('i-clock', 'Your best times to post', 'Worked out from how your own posts did in the last 90 days.'),
            ('i-link', 'Link in bio pages', 'With views and clicks for each link, and no Capybaroar badge.'),
            ('i-pen', 'A brand kit for each brand', 'Your voice, words to avoid and hashtags, so AI drafts sound like you.'),
            ('i-layers', 'MCP, API and webhooks', 'Connect Claude, ChatGPT, Cursor, n8n and your own tools.'),
        ],
        'pro': [
            ('i-link', 'Review links, no login needed', 'Send one link. Clients can approve a post, or tell you what to change.'),
            ('i-mail', 'Reports that send themselves', 'Pick weekly or monthly, and who gets the email.'),
        ],
        'agency': [
            ('i-chart', 'Credits used by each brand', 'See what each client used, so it&rsquo;s easy to add to an invoice.'),
        ],
    }


def compare():
    """Every feature, plan by plan. Numbers come from sell.json, which tests/site.test.ts checks against plans.ts."""
    num = lambda k: ['Unlimited' if p[k] is None else f'{p[k]:,}' for p in PLANS]  # noqa: E731
    every, pro, top = [True] * 3, [False, True, True], [False, False, True]
    groups = [
        ('Accounts and people', [
            ('Connected accounts', 'Each profile or page you post to is one', num('accounts')),
            ('Brands', 'A separate space for each business or client', num('brands')),
            ('People', 'Everyone who signs in to work with you', num('people')),
            ('Roles, and access by brand', 'Choose who can edit, who can approve and which brands they see', every),
        ]),
        ('Posting', [
            ('Posts', 'On every network except X', ['Unlimited'] * 3),
            ('X accounts', '', num('xAccounts')),
            ('X posts a month', 'Each post in a thread counts as one', num('xPosts')),
            ('Calendar and posting queue', 'See your day, week or month, and drag posts to a new time', every),
            ('Bulk upload', 'Up to 500 posts from one CSV file, or a stack of pictures and videos', every),
            ('Repeating posts', 'A good post comes back every 1 to 26 weeks', every),
            ('First comments', 'On Instagram, Facebook and LinkedIn', every),
            ('Threads', 'On X, Threads, Bluesky and Mastodon', every),
            ('Posts from your blog', 'New articles in your RSS feed become posts', every),
            ('Campaigns', 'Group posts and see how they did together', every),
            ('Media library', 'Pictures, videos up to 250 MB and PDFs, with cropping and trimming', every),
        ]),
        ('AI', [
            ('Post from ChatGPT, Claude and other AI apps', 'Writing there uses none of our credits', every),
            ('AI agent', 'Plans and writes your week as drafts, using credits', every),
            (f'<a href="/creative-engines">{COUNT} creative engines</a>', 'Pictures, videos, voices and music, using credits', every),
            ('Brand kit', 'Your voice, words to avoid and hashtags', every),
            ('Free AI credits in your trial', '', [str(FREE)] * 3),
            ('AI credits after that', 'Unused ones roll over for up to 12 months', [f'From ${PACKS[0]["price"]}'] * 3),
            ('Credits used by each brand', '', top),
            ('A credit limit for each brand', '', top),
        ]),
        ('Inbox', [
            ('One inbox for comments and DMs', '<a href="#faq">See which networks it covers</a>', every),
            ('Suggested replies', 'You read and send each one. They use credits', every),
        ]),
        ('Approvals', [
            ('Client approvals', 'Posts wait for a yes before they go out', pro),
            ('Review links', 'Clients approve or ask for changes without an account', pro),
        ]),
        ('Results', [
            ('Analytics', 'Reach, engagement, followers and top posts for 7, 30 or 90 days', every),
            ('Best times to post', 'From your own results', every),
            ('Client reports', 'Share them as a link or a PDF', pro),
            ('Reports by email', 'Every week or every month', pro),
            ('Your logo and color on reports', '', top),
        ]),
        ('Everything else', [
            ('Link in bio pages', 'With view and click counts, and no Capybaroar badge', every),
            ('MCP, API and webhooks', 'For AI apps, n8n and your own tools', every),
            ('Two-step sign-in', 'You can ask for it from your whole team', every),
            ('Activity log', 'See who changed what', every),
        ]),
    ]
    yes = f'<span class="pt-y">{ico("i-check")}<span class="sr">Yes</span></span>'
    no = '<span class="pt-n"><span aria-hidden="true">&ndash;</span><span class="sr">No</span></span>'
    cell = lambda v: f'<td>{yes if v is True else no if v is False else v}</td>'  # noqa: E731
    line = lambda t, sub, vals: f'<tr><th scope="row">{t}{f"<small>{sub}</small>" if sub else ""}</th>{"".join(map(cell, vals))}</tr>'  # noqa: E731
    body = ''.join(f'<tbody><tr class="pt-g"><th scope="rowgroup" colspan="4">{g}</th></tr>{"".join(line(*x) for x in rs)}</tbody>' for g, rs in groups)
    names = ''.join(f'<th scope="col">{p["name"]}</th>' for p in PLANS)
    tries = ''.join(f'<td><a class="btn{"" if p["id"] == "pro" else " ghost"}" href="{SIGNUP}?plan={p["id"]}" aria-label="Try {p["name"]} free">Try free</a></td>' for p in PLANS)
    return f'''<section id="compare" aria-label="Compare plans">
<div class="wrap">
<header class="head">{head('Compare every feature', '', 'Everything you get on each plan, so you can pick the one that fits.')}</header>
<table class="pt"><caption class="sr">What each Capybaroar plan includes</caption>
<thead><tr><td></td>{names}</tr></thead>
{body}
<tfoot><tr><td></td>{tries}</tr></tfoot></table>
</div>
</section>'''


CUBES = {'creator': 1, 'pro': 3, 'agency': 10}  # the heap of blocks over each plan


def plan_cards(full=False):
    out, below, has, extra = '', None, rows(), more_rows() if full else {}
    for p in PLANS:
        hot = p['id'] == 'pro'
        out += f'''<article class="sp{' sp-hot' if hot else ''}" data-plan="{p['id']}" data-month="{p['price']}" data-year="{p['yearly']}">
<div class="fg" data-fig="blocks" data-n="{CUBES[p['id']]}" aria-hidden="true"></div>
<h3>{p['name']}{'<em>Recommended</em>' if hot else ''}</h3>
<p class="sp-price">$<b data-price>{p['price']}</b><small>/ month</small></p>
<p class="sp-year"><span data-bill>Billed monthly after your trial</span></p>
<a class="btn{'' if hot else ' ghost'}" href="{SIGNUP}?plan={p['id']}">Try 14 days free{ico('i-arrow')}</a>
<p class="sp-big">{p['accounts']} connected accounts</p>
<p class="sp-un"><b>Unlimited posts</b><small>Only X has a monthly limit</small></p>
<div class="sp-cr"><p><b data-cr>{FREE} free AI credits</b><small data-cr-sub>About {makes(FREE, MAKES[0][1])} pictures, then from ${PACKS[0]['price']}</small></p><span class="sp-step" hidden><button type="button" data-step="-1" aria-label="Fewer credits"></button><button type="button" data-step="1" aria-label="More credits"></button></span></div>
<p class="sp-who"><span>{ico('i-users')}{many(p['people'], 'person', 'people')}</span><span>{ico('i-layers')}{many(p['brands'], 'brand', 'brands')}</span></p>
{f'<p class="sp-plus">Everything in {below}, plus:</p>' if below else ''}
<ul class="sp-list">{x_row(p)}{''.join(row(*x) for x in has[p['id']] + extra.get(p['id'], []))}</ul>
{ask()}
</article>'''
        below = p['name']
    packs = json.dumps([[p['credits'], p['price']] for p in PACKS], separators=(',', ':'))
    return f'''<div class="sp-all" data-plans data-free="{FREE}" data-pic="{MAKES[0][1]}" data-packs="{packs}">
<div class="sp-sw" role="group" aria-label="Billing" hidden><button type="button" data-bill-by="month" aria-pressed="true">Monthly</button><button type="button" data-bill-by="year" aria-pressed="false">Yearly<em>Save 20%</em></button></div>
<div class="sp-grid">{out}</div>
<aside class="sp-more"><div><b>More than {PLANS[-1]['accounts']} accounts?</b><p>Tell us how many, and we&rsquo;ll work out a plan with you.</p></div><a class="btn" href="mailto:hello@capybaroar.com?subject=More%20accounts">Talk to us{ico('i-arrow')}</a></aside>
</div>'''


PLAN_NOTE = '<p class="sp-note">You can write posts with your own ChatGPT or Claude, and we don&rsquo;t charge extra for that. AI credits are pay as you go, and any you don&rsquo;t use roll over to next month.</p>'


def plans_section(title=('Plans and pricing', '', 'Every plan starts with a free 14-day trial, so you can see if it suits you before you pay.')):
    return f'''<section id="pricing" aria-label="Pricing">
<div class="wrap">
<header class="head">{head(*title)}</header>
{plan_cards()}
{PLAN_NOTE}
<p class="sp-all-l"><a class="btn ghost" href="/pricing#compare">Compare every feature{ico('i-arrow')}</a></p>
</div>
</section>'''


# ---------------------------------------------------------------------------------------------------------------
# Homepage sections
# ---------------------------------------------------------------------------------------------------------------
def hero():
    chip = lambda i, t: f'<span class="sh-chip"><svg aria-hidden="true"><use href="#a-{i}"/></svg>{t}</span>'  # noqa: E731
    return f'''<section class="hero sh" data-field>
{FIELD.format('rise')}
<div class="wrap hero-text">
<h1>AI agents that run your social&nbsp;media</h1>
<p class="lead">Tell {chip('chatgpt', 'ChatGPT')} or {chip('claude', 'Claude')} what&rsquo;s coming up. Capybaroar turns it into posts for each network, and publishes them on time.</p>
<div class="cta"><a class="btn" href="{SIGNUP}">{CTA}</a><a class="btn ghost" href="#pricing">See pricing</a></div>
<p class="note">{NOTE}</p>
</div>
<div class="wrap">{scene()}</div>
</section>'''


def scene():
    """The drawing under the headline: a person asks their AI, the capybara takes it, and it lands on the networks. pixels/hero.ts draws it."""
    label = 'You ask ChatGPT, Claude or Grok. Capybaroar writes the posts, makes the pictures or answers people, and it goes out to your networks on schedule.'
    return f'''<div class="sc" data-hero><svg class="wires" role="img" aria-label="{label}"></svg>{fig('capybara')}<canvas aria-hidden="true"></canvas>{acts.pause('the drawing')}</div>'''


def demo():
    return f'''<section id="demo" aria-label="See it work">
<div class="wrap"><header class="head">{head('Scheduling is at your command', '', 'Tell ChatGPT or Claude what you want to post and when, and Capybaroar puts it on your calendar. You can ask for pictures, replies and results too, as these made-up examples show.')}</header></div>
{acts.everything()}
</section>'''


def networks(nets):
    """Every network and every AI app, as rows of logos that drift by. `nets` is build_recook.NETS."""
    a = [(integrations.mark(n, 24) if n in integrations.EXTRA else net(n), t, h) for n, t, h in nets]
    ai = [(f'<img src="/img/agents/logos/{x["logo"]}.svg" alt="" width="24" height="24" loading="lazy">', x['name'], x.get('href') or '/' + k) for k, x in APPS.items() if k != 'mcp']
    return f'''<section id="networks" class="hn" aria-label="Works with">
{acts.wall(a, ai)}
</section>'''


def anyone():
    return f'''<section id="anyone" class="band-gray" aria-label="Any kind of business">
<div class="wrap"><header class="head">{head('Post ideas for your kind of business', '', 'Pick the example closest to yours, and you&rsquo;ll find post ideas and questions to ask your AI.')}</header></div>
{acts.shots()}
<p class="se-go"><a class="btn ghost" href="/industries">Find your industry</a></p>
</section>'''


def features():
    return f'''<section id="features" class="band-gray" aria-label="What it does">
<div class="wrap">
<header class="head">{head('What Capybaroar helps you with', '', 'It takes care of the everyday jobs, so you have more time for the rest of your business.')}</header>
{acts.cards()}
</div>
</section>'''


def how():
    return f'''<section id="how" aria-label="How it works">
<div class="wrap">
<header class="head">{head('How to get started', '', 'You only need to set things up once. After that, you can ask for new posts whenever you need them.')}</header>
{acts.how()}
<p class="s3-go"><a class="btn" href="/mcp" data-connect>Connect your AI app{ico('i-arrow')}</a></p>
</div>
</section>'''


def engines_band():
    return f'''<section id="engines" aria-label="Creative engines">
<div class="wrap">
<header class="head">{head(f'{COUNT} creative engines', '', 'These are the AI tools that make your pictures, videos, voices and music. You pay as you go, and unused credits roll over to next month.')}</header>
</div>
{acts.wall([(model(k), n, None) for k, n in LOGOS.items()])}
<p class="se-go"><a class="btn ghost" href="/creative-engines">See the engines</a></p>
</section>'''


def credits_section():
    """What an amount of credits makes: pick a pack and the four numbers change. Without JavaScript it shows the $10 one."""
    pick = PACKS[1]
    packs = json.dumps([[p['credits'], p['price']] for p in PACKS], separators=(',', ':'))
    tabs = ''.join(f'<button type="button" data-pack="{i}" aria-pressed="{"true" if p is pick else "false"}">${p["price"]}</button>' for i, p in enumerate(PACKS))
    tiles = ''.join(f'<li data-cost="{c}">{app_logo(i) if i == 'claude' else logo_for(i)}<b data-n>{makes(pick["credits"], c):,}</b><span>{t}</span><small>{line}</small></li>' for i, c, t, line in MAKES)
    facts = [(f'{app_logo("openai")}{app_logo("claude")}Free with your own AI', 'Writing posts from ChatGPT or Claude uses none of our credits.'),
             ('They roll over', 'Credits you buy last up to 12 months, on every plan.'),
             ('You see the cost first', 'Pictures and videos show their cost before you make them, and if one fails you get the credits back.')]
    return f'''<section id="credits" aria-label="AI credits">
<div class="wrap" data-credits data-packs="{packs}">
<header class="head">{head('See what your credits make', '', f'Your trial comes with {FREE} free. After that, add more from ${PACKS[0]["price"]} when you need it.')}</header>
<div class="cr-bar"><div class="sp-sw" role="group" aria-label="Amount to add" hidden>{tabs}</div>
<p class="cr-sum" aria-live="polite"><b data-sum>{pick['credits']:,} credits for ${pick['price']}</b> <span>make about this many of one kind, or a mix:</span></p></div>
<ul class="em">{tiles}</ul>
<ul class="cr-facts">{''.join(f'<li><b>{a}</b><p>{b}</p></li>' for a, b in facts)}</ul>
</div>
</section>'''


def faq(items):
    rows = ''.join(f'<details><summary>{q}</summary><p>{a}</p></details>\n' for q, a in items)
    return f'''<section id="faq" aria-labelledby="faq-title">
<div class="wrap faq-wrap">
<header class="head">
<h2 id="faq-title">Frequently asked questions</h2>
<p>Have another question? We&rsquo;re happy to help at <a href="mailto:hello@capybaroar.com">hello@capybaroar.com</a>.</p>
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


Q_PLAN = ('Which ChatGPT or Claude plan do I need?', 'Claude works on every plan, Free included. OpenAI lists custom connections for ChatGPT Business, Enterprise and Edu, so you may not see the option on other plans. If you don&rsquo;t use either, Capybaroar has its own agent, which runs on pay-as-you-go credits.')
Q_NETS = ('Where can it post?', 'Instagram, TikTok, Facebook, LinkedIn profiles and Pages, X, Threads, Pinterest, Bluesky, Mastodon, Discord, Telegram, LINE and Nostr. It also posts to blogs and stores on WordPress, Ghost, Shopify, Webflow, beehiiv and DEV. <a href="/integrations">See them all</a>. You can post to YouTube too, from the calendar. AI apps can&rsquo;t use your YouTube channel, so a person on your team sends those.')
Q_DMS = ('Which DMs and comments can it answer?', 'DMs on Instagram, Facebook and Mastodon. Comments and replies on Instagram, Facebook, Threads, X, LinkedIn Pages, Bluesky and Mastodon.')
Q_PAYG = ('What does pay as you go mean?', 'Writing with your own AI costs nothing extra. When you want a picture, a video or a voiceover, you use credits. A link in an X post takes 20 credits too, because X charges more for those. You see what it takes first, and you get credits back if something fails. Credits you don&rsquo;t use roll over to next month, for up to 12 months. <a href="/creative-engines">See the engines</a>.')
Q_FREE = ('Is there a free plan?', f'There isn&rsquo;t a free plan, but you can try any plan free for 14 days without a card. After that, plans start at ${PLANS[0]["price"]} a month.')
Q_CANCEL = ('Can I cancel anytime?', 'Yes, from Settings, Billing. Your plan stays active to the end of the period you paid for.')
Q_ACCOUNT = ('What counts as a connected account?', 'One profile or page you post to: an Instagram account, a Facebook Page, a LinkedIn profile and so on.')
Q_MORE = ('What else is different between plans?', 'People, brands and approvals. Creator has 5 brands and 5 people. Pro has 15 brands, unlimited people, client approvals and reports. Agency has unlimited brands, and reports with your own logo.')
Q_X = ('How many posts can I send to X?', 'Creator has 1 X account and 100 X posts a month. Pro has 3 accounts and 300 posts, and Agency has 10 accounts and 1,000 posts. Each post in a thread counts as one. X charges us for every post, so this is the one network with a monthly limit. A link costs more on X, so a post with one, or with a quoted post, takes 20 credits.')
Q_STATS = ('Which networks have analytics?', 'Instagram, Facebook, YouTube, LinkedIn, X, Threads, Pinterest, Bluesky and Mastodon. TikTok, Discord, Telegram and WordPress don&rsquo;t send us post numbers.')

HOME_FAQ = [Q_PLAN, Q_NETS, Q_PAYG, Q_CANCEL]
PRICING_FAQ = [Q_FREE, Q_PLAN, Q_PAYG, Q_ACCOUNT, Q_MORE, Q_X, Q_STATS, Q_DMS, Q_CANCEL]
ENGINES_FAQ = [
    ('What is a credit?', 'It&rsquo;s how you pay for anything the engines make, and for links in X posts. You see how many credits something takes before you press the button.'),
    ('Do unused credits roll over?', 'Yes. Credits you buy roll over from month to month, for up to 12 months. Add $1 or more when you need to. On a paid plan, you can also turn on automatic top-ups with a monthly limit.'),
    ('What if something fails?', 'You get the credits back, so you only pay for what you can use.'),
    ('Which engine should I pick?', 'You don&rsquo;t have to. Describe what you want, and Capybaroar picks the engine that fits. You can change it before you press the button.'),
    ('Can I use the engines from ChatGPT or Claude?', 'From ChatGPT, yes: ask for a picture or a video, and it lands in your post. Signing in from Claude covers posts, comments and results. To make pictures there too, connect Claude with a private MCP link, or make them in Capybaroar.'),
    ('Can I try them first?', f'Yes. The 14-day trial comes with {FREE} free credits. You can buy more during the trial, and you&rsquo;ll need a plan to keep using them after it.'),
]


def home_main(nets):
    return '\n\n'.join([hero(), networks(nets), demo(), features(), how(), anyone(), plans_section(), faq(HOME_FAQ), closing('Ready to plan', 'your next posts?')])


# ---------------------------------------------------------------------------------------------------------------
# /pricing
# ---------------------------------------------------------------------------------------------------------------
def pricing_main():
    return '\n\n'.join([f'''<section class="hero price-hero sh-in">
<div class="hero-bg v-bg" aria-hidden="true"></div>
<div class="wrap hero-text">
<h1>Plans for your social media, from $29 a month</h1>
<p class="lead">{NOTE} If it isn&rsquo;t right for you, you can cancel anytime.</p>
</div>
<div class="wrap">
{plan_cards(full=True)}
{PLAN_NOTE}
</div>
</section>''', credits_section(), compare(), engines_band(), faq(PRICING_FAQ), closing('Ready to plan', 'your next posts?')])


# ---------------------------------------------------------------------------------------------------------------
# /creative-engines
# ---------------------------------------------------------------------------------------------------------------
def engines_main():
    groups = ''.join(f'''<article class="eg"><header><div><h2>{g['title']}</h2><p>{g['line']}</p></div></header>
<ul>{''.join(f'<li>{logo_for(e["id"])}<span><b>{e["name"]}</b><small>{e["best"]}</small></span></li>' for e in g['engines'])}</ul></article>''' for g in GROUPS)
    full = PACKS[0]['price'] / PACKS[0]['credits']
    off = lambda p: round(100 - 100 * p['price'] / p['credits'] / full)  # noqa: E731
    packs = ''.join(f'<li><b>${p["price"]}</b><p>{p["credits"]:,} credits</p>' + (f'<em>{off(p)}% off</em>' if off(p) else '') + '</li>' for p in PACKS)
    return '\n\n'.join([f'''<section class="hero price-hero sh-in">
<div class="hero-bg v-bg" aria-hidden="true"></div>
<div class="wrap hero-text">
<h1>Make pictures, videos and sound for your posts</h1>
<p class="lead">Choose from {COUNT} creative engines, which are AI tools for pictures, videos, voices and music. They&rsquo;re all on one bill, and you pay only for what you make.</p>
<div class="cta"><a class="btn" href="{SIGNUP}">{CTA}</a><a class="btn ghost" href="/pricing">See pricing</a></div>
<p class="note">Your trial comes with {FREE} free credits, and you don&rsquo;t need a card to start.</p>
</div>
{acts.engines()}
</section>''', f'''<section id="engines" class="eg-sec" aria-label="Every engine">
<div class="wrap"><div class="eg-grid">{groups}</div></div>
</section>''', f'''<section id="packs" aria-label="Credit packs">
<div class="wrap">
<header class="head">{head('Add credits when you need them', '', 'Pay as you go, on every plan. What you don&rsquo;t use this month is there next month, for up to 12 months.')}</header>
<ul class="ep">{packs}</ul>
</div>
</section>''', faq(ENGINES_FAQ), closing('Ready to make', 'your first picture?')])
