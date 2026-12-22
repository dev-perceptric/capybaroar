"""Landing page parts shared by every feature page and network page. Run from build_pages.py (exec), after its helpers.

- tour(rows): the feature tour as a scrollable zigzag. Rows alternate sides on their own, so every page is symmetric.
- how(key): a short "How it works" band (3 steps on feature pages, 4 on network pages).
- pricing_band(key): the four plans with a monthly and yearly switch. Prices and limits match src/lib/billing.ts.
- mcp_live(key): a live demo of the feature run from Claude, ChatGPT, Cursor or Gemini through the MCP server.
  Only real MCP tools are shown (src/lib/api/mcp.ts), and every result is something those tools can do.
- landing_parts(slug, key, body): puts the parts into a page body. page() calls it.

Behavior lives in site/public/landing.js and the look in site/public/landing.css (both written by hand).
Running cost: static files only, nothing added to the bill at Beta or Growth."""
import views  # the detailed app views
import build_recook as recook_parts  # line figures, the drifting calendar and the motion switch
import json as _json, os as _os, html as _H

LV = '4'  # bump when landing.css or landing.js change
LANDING_CSS = f'<link rel="stylesheet" href="/landing.css?v={LV}">'
LANDING_JS = f'<script src="/landing.js?v={LV}" defer></script>'
_ALOGOS = _json.load(open(_os.path.join(_os.path.dirname(HOME_BASE), 'agents', 'agents.json')))['logos']


# ---------------------------------------------------------------------------------------------------------------
# 1. Zigzag tour
# ---------------------------------------------------------------------------------------------------------------
def tour(rows, which, widths=None):
    """The feature tour: every row becomes a tile with a detailed view of the app (views.py). which: the page's path, or its views."""
    page = isinstance(which, str)
    return views.tiles(rows, views.VIEWS[which] if page else which, widths or (views.WIDTHS_FOR.get(which) if page else None))


# ---------------------------------------------------------------------------------------------------------------
# 2. How it works
# ---------------------------------------------------------------------------------------------------------------
CONNECT = ('i-link', 'Connect your channels', 'Sign in to each network with its official login. It takes about a minute per channel.')
HOW = {
    'sched': ('Schedule a post', 'in three steps.', [CONNECT,
              ('i-pen', 'Write it once', 'Add text, pictures or video, then fit the text and settings to each network.'),
              ('i-send', 'Pick a time', 'Choose a date, add it to your queue or let the agent plan it. Capybaroar posts it on time.')]),
    'inbox': ('Answer everyone', 'in three steps.', [CONNECT,
              ('i-inbox', 'Read every thread', 'Comments, replies, mentions and messages land in one list, newest first.'),
              ('i-reply', 'Reply and mark done', 'Answer in your words or start from a suggested reply, then mark the thread done.')]),
    'ana': ('See what works', 'in three steps.', [CONNECT,
            ('i-send', 'Post as usual', 'Capybaroar reads the numbers for your posts from each network\'s official API.'),
            ('i-chart', 'Find your winners', 'Compare channels, see your best times and share a report.')]),
    'bio': ('Make your page', 'in three steps.', [
            ('i-grid', 'Pick a template', 'Start from a template and a theme, then add your picture and name.'),
            ('i-plus', 'Add your blocks', 'Links, videos, social icons, your latest posts and an email button.'),
            ('i-link', 'Share your link', 'Put it in your Instagram or TikTok bio and watch the views and clicks come in.')]),
    'mcp': ('Connect your AI', 'in three steps.', [
            ('i-shield', 'Make a key', 'In Settings, open API and MCP, press New key and copy your MCP link.'),
            ('i-bot', 'Add it to your AI', 'Paste the link into Claude, ChatGPT, Cursor or any app that takes a remote MCP server.'),
            ('i-spark', 'Ask in plain words', 'Ask it to plan, write, schedule or check results. Drafts land on your calendar.')]),
    'cal': ('Plan your month', 'in three steps.', [CONNECT,
            ('i-calendar', 'Plan on the calendar', 'Click an open hour to write a post, or switch to month view for the big picture.'),
            ('i-pointer', 'Drag to change plans', 'Move any draft or scheduled post to a new day. It goes out at the new time.')]),
    'queue': ('Fill your week', 'in three steps.', [
              ('i-clock', 'Set your times', 'Pick the hours you want to post on each day of the week.'),
              ('i-pen', 'Write a post', 'Write it once and fit it to each network.'),
              ('i-send', 'Press Add to queue', 'It takes the next free time, up to 8 weeks ahead.')]),
    'bulk': ('Upload a month', 'in three steps.', [
             ('i-file', 'Fill a CSV', 'One post per row: date, time, channels and text. Media and first comments are optional.'),
             ('i-upload', 'Upload and check', 'Every row is checked before anything is saved, with problems shown by line.'),
             ('i-check-circle', 'Import', 'Schedule the posts or save them as drafts, up to 500 at a time.')]),
    'media': ('Get files ready', 'in three steps.', [
              ('i-upload', 'Upload or make', 'Drop in pictures, videos and PDFs, or make them with AI.'),
              ('i-pen', 'Crop, trim, describe', 'Fit each file to the network and add alt text.'),
              ('i-send', 'Use it anywhere', 'Add any file to any post from the composer.')]),
    'auto': ('Automate posting', 'in three steps.', [
             ('i-repeat', 'Pick a post or a feed', 'Choose a published post to repeat, or add your blog\'s RSS feed.'),
             ('i-clock', 'Set how often', 'Every 1 to 26 weeks for a post. Feeds are checked every 30 minutes.'),
             ('i-calendar', 'It fills your queue', 'Each copy or new article takes your next queue time, or waits as a draft.')]),
    'reports': ('Send a report', 'in three steps.', [
                ('i-file', 'Pick the sections', 'Choose the period and what to show, and add your own notes.'),
                ('i-link', 'Share it', 'Copy a link anyone can open, or print a PDF.'),
                ('i-mail', 'Send it on a schedule', 'Have it emailed at 9 AM every week or every month.')]),
    'teams': ('Set up your team', 'in three steps.', [
              ('i-layers', 'Add a brand per client', 'Each brand gets its own channels, calendar, inbox and reports.'),
              ('i-users', 'Invite your team', 'Give each person a role: owner, admin, editor or client.'),
              ('i-calendar', 'Work side by side', 'Everyone works on the same calendar, filtered to their brands.')]),
    'approve': ('Approve posts', 'in three steps.', [
                ('i-shield', 'Turn on approval', 'Switch it on for a brand in Settings.'),
                ('i-send', 'Send for review', 'Editors\' posts wait in review. Clients get a review link.'),
                ('i-check-circle', 'Approve or reject', 'Approved posts go out at their time. Rejected ones come back with a note.')]),
    'ai': ('Make better posts', 'in three steps.', [
           ('i-pen', 'Write a draft', 'Start with a line or two in the composer.'),
           ('i-spark', 'Pick a rewrite or a model', 'Rewrite with Claude, or make a picture or video.'),
           ('i-image', 'It lands in the post', 'The new text and media go straight into the post and your library.')]),
    'agent': ('Plan a week', 'in three steps.', [
              ('i-bot', 'Say what is coming up', 'A launch, an event or your usual topics, in one message.'),
              ('i-spark', 'It writes the week', 'The agent reads your channels and writes posts with pictures at good times.'),
              ('i-check-circle', 'Check and schedule', 'Drafts wait on your calendar. Change what you like, then schedule.')]),
}


HOW_FIG = {'sched': 'month', 'inbox': 'bubbles', 'ana': 'bricks', 'bio': 'doors', 'mcp': 'tokens', 'cal': 'month', 'queue': 'domino', 'bulk': 'bricks', 'media': 'doors',
           'auto': 'domino', 'reports': 'bricks', 'teams': 'doors', 'approve': 'bell', 'ai': 'tokens', 'agent': 'capy'}


def how_list(steps):
    lis = ''.join(f'<li><span class="hs-n">{k + 1}</span><div><h3>{t}</h3><p>{d}</p></div>{ico(i)}</li>' for k, (i, t, d) in enumerate(steps))
    return f'<ol class="hs">{lis}</ol>'


def how_band(a, b, steps, figure):
    """How it works: the headline over a line figure, and the steps beside them."""
    return f'''<section id="how" class="band-gray" aria-labelledby="how-title">
<div class="wrap hs-wrap">
<div class="hs-tx"><p class="tag">{ico("i-clock")}How it works</p>
<h2 id="how-title">{a} <span>{b}</span></h2>
{recook_parts.fig(figure)}</div>
{how_list(steps)}
</div>
</section>'''


def how(key):
    a, b, steps = HOW[key]
    return how_band(a, b, steps, HOW_FIG[key])


# ---------------------------------------------------------------------------------------------------------------
# 3. Pricing
# ---------------------------------------------------------------------------------------------------------------
PLANS = [  # src/lib/billing.ts
    ('solo', 'Solo', 15, 144, 'One person, a few accounts', ['5 channels, unlimited posts', '300 AI credits a month', 'The agent and AI Studio', 'Calendar, inbox, analytics and MCP'], 'Start 14-day free trial'),
    ('creator', 'Creator', 29, 276, 'Your AI social media manager', ['10 channels and 3 seats', '1,000 AI credits a month', 'Room for a small team', 'Everything in Solo'], 'Start 14-day free trial'),
    ('pro', 'Pro', 49, 468, 'For teams and growing brands', ['30 channels, 5 brands, unlimited seats', '2,500 AI credits a month', 'Approvals and client reports', 'Everything in Creator'], 'Start 14-day free trial'),
    ('agency', 'Agency', 99, 948, 'Every client, your brand', ['100 channels, unlimited brands', '8,000 AI credits a month', 'Reports with your logo', 'Editors limited to their brands'], 'Start 14-day free trial'),
]
UNLOCK = {  # the cheapest plan with the page's feature, as the FAQs on each page say
    'sched': ('solo', 'scheduling'), 'inbox': ('solo', 'the inbox'), 'ana': ('solo', 'analytics'), 'bio': ('solo', 'link in bio'),
    'mcp': ('solo', 'MCP'), 'queue': ('solo', 'the queue'), 'ai': ('solo', 'AI Studio'), 'agent': ('solo', 'agents'),
    'reports': ('pro', 'reports'), 'approve': ('pro', 'approvals'), 'teams': ('pro', '5 brands'),
}


def pricing_band(key, net_name=None):
    plan, what = UNLOCK.get(key, (None, None))
    if net_name:
        plan, what = 'solo', net_name
    cards = ''
    for (pid, name, m, y, line, feats, cta), figure in zip(PLANS, recook_parts.PLAN_FIGS):
        hot = pid == 'pro'
        badge = ''
        if pid == plan:
            badge = f'<span class="pr-badge pr-has">{ico("i-check")}Includes {what}</span>'
        elif hot:
            badge = '<span class="pr-badge">Most popular</span>'
        price = (f'<p class="pr-price"><span class="pr-m">${m}<small>/ month</small></span>'
                 f'<span class="pr-y">${y // 12}<small>/ month</small></span></p>'
                 f'<p class="pr-save"><span class="pr-m">Billed monthly</span><span class="pr-y">${y:,} billed yearly</span></p>')
        cards += (f'<article class="pr-card{" pr-hot" if hot else ""}{" pr-pick" if pid == plan else ""}"><div class="pz-fig">{recook_parts.fig(figure)}</div>{badge}<h3>{name}</h3><p class="pr-line">{line}</p>{price}'
                  f'<a class="btn{"" if hot else " ghost"}" href="https://app.capybaroar.com/signup">{cta}</a>{checks(feats)}</article>')
    seg = ('<div class="pr-seg" role="group" aria-label="Billing period"><button type="button" data-per="m" aria-pressed="false">Monthly</button>'
           '<button type="button" class="on" data-per="y" aria-pressed="true">Yearly<em>Save 20%</em></button></div>')
    return f'''<section id="pricing" class="pr-sec band-gray" aria-labelledby="pricing-title">
<div class="wrap">
<header class="head">
<p class="tag">{ico("i-tag")}Pricing</p>
<h2 id="pricing-title">Try any plan free for 14&nbsp;days. <span>Pick the one that fits.</span></h2>
<p>Every plan has the calendar, the queue, the inbox, AI credits and MCP. Bigger plans add more channels, teams and clients.</p>
</header>
{seg}
<div class="pr-grid" data-per="y">{cards}</div>
<p class="pr-more"><a href="/pricing">Compare every feature{ico("i-arrow")}</a></p>
</div>
</section>'''


# ---------------------------------------------------------------------------------------------------------------
# 4. Live MCP demo
# ---------------------------------------------------------------------------------------------------------------
APPS = [('claude', 'Claude', '<svg class="ml-lg"><use href="#a-claude"/></svg>'),
        ('chatgpt', 'ChatGPT', '<svg class="ml-lg"><use href="#a-chatgpt"/></svg>'),
        ('cursor', 'Cursor', '<svg class="ml-lg"><use href="#a-cursor"/></svg>'),
        ('gemini', 'Gemini', '<span class="ml-lg">' + _ALOGOS['gemini'] + '</span>')]
DAYS5 = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']


BG = [(1, 'facebook', 'Weekend hours'), (3, 'youtube', 'Oven tour'), (4, 'pinterest', 'Recipe card')]


def _week(items, state='Draft', cls='', bg=BG):
    cols = ''
    for d, day in enumerate(DAYS5):
        old = ''.join(f'<span class="ml-ev ml-old"><span class="ml-ns">{net(n)}</span><b>{t}</b><em class="badge green">Scheduled</em></span>' for dd, n, t in bg if dd == d)
        its = old + ''.join(f'<span class="ml-ev" data-r><span class="ml-ns">{"".join(net(x) for x in (n if isinstance(n, list) else [n]))}</span><b>{t}</b><em class="badge {cls}">{state}</em></span>'
                      for dd, n, t in items if dd == d)
        cols += f'<div class="ml-col"><small>{day}</small>{its}</div>'
    return f'<div class="ml-week">{cols}</div>'


def _move(items):
    cols = ''
    for d, day in enumerate(DAYS5):
        its = ''.join(f'<span class="ml-ev ml-old">{net(n)}<b>{t}</b><em>{tm}</em></span>' for dd, n, t, tm in [(1, 'tiktok', 'Shaping video', '9:00 AM'), (2, 'bluesky', 'Q&amp;A', '12:30 PM'), (3, 'youtube', 'Oven tour', '5:00 PM')] if dd == d)
        if d == 0:
            its = ''.join(f'<span class="ml-ev ml-to" data-r>{net(n)}<b>{t}</b><em>{tm}</em></span>' for n, t, tm in items)
        if d == 4:
            its = ''.join(f'<span class="ml-ev ml-from">{net(n)}<b>{t}</b><em>{tm}</em></span>' for n, t, tm in items)
        cols += f'<div class="ml-col{" ml-src" if d == 4 else ""}"><small>{day}</small>{its}</div>'
    return f'<div class="ml-week ml-mv">{cols}</div>'


def _queue(rows):
    out = ''
    for d, slots in rows:
        s = ''
        for t, st in slots:
            if st == 'new':
                s += f'<span class="slot ml-new" data-r><b>{t}</b><span class="badge y">Queued</span></span>'
            elif st == 'full':
                s += f'<span class="slot full"><b>{t}</b><span class="badge">Filled</span></span>'
            else:
                s += f'<span class="slot"><b>{t}</b></span>'
        out += f'<div class="qrow"><span class="qd">{d}</span><div class="qs">{s}</div></div>'
    return f'<div class="qlist ml-q">{out}</div>'


def _stats(stats, bars, best):
    tiles = ''.join(f'<div class="ml-stat" data-r><small>{a}</small><b data-n="{b}">{b}</b><em>{c}</em></div>' for a, b, c in stats)
    bs = ''.join(f'<i style="--h:{h}%"{" class=hi" if h == max(bars) else ""}></i>' for h in bars)
    return (f'<div class="ml-stats">{tiles}</div><div class="ml-chart" data-r><div class="ml-bars">{bs}</div>'
            f'<span class="ml-best">{ico("i-clock")}Best time: <b>{best}</b></span></div>')


def _list(rows):
    out = ''
    for ns, t, sub, badge, cls in rows:
        ic = ''.join(net(x) for x in ns) if ns and ns[0] != 'i' else ''
        if ns and ns[0] == 'i':
            ic = f'<span class="ml-ini">{ns[1]}</span>'
        out += f'<div class="ml-row" data-r><span class="ml-ics">{ic}</span><span class="ml-rt"><b>{t}</b><small>{sub}</small></span><em class="badge {cls}">{badge}</em></div>'
    return f'<div class="ml-list">{out}</div>'


def _month(cells, nets):
    out = ''
    for c in range(20):
        dot = f'<span class="ml-dot" data-r>{net(nets[c % len(nets)])}</span>' if c in cells else ''
        out += f'<div class="ml-mc"><small>{c // 5 * 7 + c % 5 + 1}</small>{dot}</div>'
    return f'<div class="ml-mhead">{"".join(f"<span>{d}</span>" for d in DAYS5)}</div><div class="ml-month">{out}</div>'


def _media(img, n, title, when, vid=False):
    return (f'<div class="ml-media"><div class="ml-pic" data-r><img src="/img/food/{img}.webp" alt="" width="240" height="240" loading="lazy" decoding="async">'
            f'{"<span class=ml-play>" + ico("i-play") + "</span>" if vid else ""}<span class="ml-gen">{ico("i-spark")}Making {"video" if vid else "picture"}</span></div>'
            f'<div class="ml-post" data-r><div class="ml-ph">{net(n)}<b>Leaf &amp; Loaf</b><small>{when}</small></div><p>{title}</p>'
            f'<span class="ml-att">{ico("i-video" if vid else "i-image")}{"Video" if vid else "Picture"} attached</span></div></div>')


def _spec(key):
    """Prompt, tools (name, result), reply, view (label, icon) and the Capybaroar side for each page."""
    W = lambda *a: a
    if key == 'sched':
        return ('Plan next week\'s posts about our holiday bread box for Instagram, LinkedIn and TikTok. Save them as drafts at my queue times.',
                [('list_channels', '8 channels'), ('next_queue_slot', 'Mon 9:00 AM'), ('create_posts', '5 drafts saved')],
                'Done. 5 drafts are on your calendar for next week, each fit to its network. Nothing is published yet.', ('Calendar', 'i-calendar'),
                _week([(0, 'instagram', 'Bread box is here'), (1, 'linkedin', 'How we pack 300 boxes'), (2, 'tiktok', 'Unboxing in 15s'), (3, 'instagram', 'Last week to order'), (4, 'linkedin', 'Thank you, Austin')]))
    if key == 'inbox':
        return ('Which of my posts got the most engagement this week? I want to answer those comments first.',
                [('list_channels', '8 channels'), ('get_analytics', 'Top posts, 7 days')],
                'Your TikTok shaping video leads at 7.4%, then Friday\'s sourdough post. Open them in the Inbox to answer first.', ('Top posts', 'i-chart'),
                _list([(['tiktok'], 'How we shape a loaf', '9.8K reach · 214 comments', '7.4%', 'green'), (['instagram'], 'Sourdough drops Friday', '6.1K reach · 132 comments', '6.2%', 'green'),
                       (['facebook'], 'Croissant day is back', '3.9K reach · 61 comments', '4.8%', '')]))
    if key in ('ana', 'reports'):
        rep = key == 'reports'
        return (('Write a short summary of last month for Leaf & Loaf that I can send to the client.' if rep else 'How did my channels do in the last 30 days, and when should I post?'),
                ([('list_brands', '4 brands')] if rep else []) + [('get_analytics', '30 days vs. the 30 before')],
                ('Leaf & Loaf reached 48.2K people, up 18%. The TikTok shaping video was the top post. Want me to plan more short videos?' if rep
                 else 'Reach is up 18% on last month. Short videos do best, and your best time is Tuesday at 9 AM.'), ('Analytics', 'i-chart'),
                _stats([('Reach', '48.2K', '+18%'), ('Engagements', '3,914', '+11%'), ('Followers', '+612', '+24%')], [34, 48, 41, 62, 55, 90, 70, 58], 'Tue 9 AM'))
    if key == 'bio':
        return ('Write a post for each of my channels that sends people to my link in bio for the holiday bread box. Schedule them for Friday at 9 AM.',
                [('list_channels', '4 channels'), ('create_posts', '4 posts scheduled')],
                'Done. 4 posts go out Friday at 9:00 AM, each one pointing to your link in bio.', ('Calendar', 'i-calendar'),
                _list([([n], t, 'Fri 9:00 AM', 'Scheduled', 'green') for n, t in [('instagram', 'Bread box, link in bio'), ('tiktok', 'Order from the link in bio'), ('threads', 'The box is live, link in bio'), ('facebook', 'Holiday bread box, order now')]]))
    if key in ('mcp', 'agent'):
        if key == 'agent':
            return ('Plan next week for our 3 clients and save everything as drafts.',
                    [('list_brands', '3 brands'), ('list_channels', '9 channels'), ('create_posts', '15 drafts saved')],
                    'Done. 15 drafts are on the calendar, 5 for each client. Bloom Florist\'s posts will wait for approval.', ('Calendar', 'i-calendar'),
                    _week([(0, 'instagram', 'Crumb: rye is back'), (0, 'linkedin', 'Gym: new coach'), (1, 'pinterest', 'Bloom: wedding ideas'), (2, 'tiktok', 'Crumb: shaping'),
                           (3, 'youtube', 'Gym: 5 min warmup'), (4, 'instagram', 'Bloom: Friday flowers')]))
        return ('Look at my channels, make a picture of our new rye loaf and plan 3 posts about it this week as drafts.',
                [('list_channels', '8 channels'), ('generate_media', 'Picture started'), ('get_generation', 'Picture ready'), ('create_posts', '3 drafts saved')],
                'Done. The picture is in your library and 3 drafts are on your calendar. Nothing is published yet.', ('Calendar', 'i-calendar'),
                _week([(0, 'instagram', 'Meet our new rye'), (2, 'linkedin', 'Why rye, why now'), (4, ['x', 'threads'], 'Rye is back Friday')]))
    if key == 'cal':
        return ('Move everything on Friday to Monday, same times.',
                [('list_posts', '3 posts on Friday'), ('update_post', 'Moved 1 of 3'), ('update_post', 'Moved 2 of 3'), ('update_post', 'Moved 3 of 3')],
                'Done. Friday\'s 3 posts now go out on Monday at the same times.', ('Calendar', 'i-calendar'),
                _move([('instagram', 'Rye is back', '9:00 AM'), ('linkedin', 'Hiring', '12:30 PM'), ('tiktok', 'Crumb shot', '5:00 PM')]))
    if key == 'queue':
        return ('Add these 3 posts to my queue: our new rye, the night baker job and the flour farm story.',
                [('next_queue_slot', 'Tue 5:00 PM'), ('create_posts', '3 posts queued')],
                'Done. They took your next free times: Tuesday 5 PM, Wednesday 12:30 PM and Wednesday 5 PM.', ('Queue', 'i-clock'),
                _queue([('Mon', [('9:00 AM', 'full'), ('12:30 PM', 'full'), ('5:00 PM', 'full')]), ('Tue', [('9:00 AM', 'full'), ('12:30 PM', 'full'), ('5:00 PM', 'new')]),
                        ('Wed', [('9:00 AM', 'full'), ('12:30 PM', 'new'), ('5:00 PM', 'new')]), ('Thu', [('9:00 AM', ''), ('12:30 PM', ''), ('5:00 PM', '')])]))
    if key == 'bulk':
        return ('Here are 20 post ideas. Write each one for Instagram and LinkedIn and spread them over the next 4 weeks as drafts.',
                [('list_channels', '8 channels'), ('create_posts', '20 drafts saved')],
                'Done. 20 drafts are spread over the next 4 weeks, one each weekday morning.', ('Calendar', 'i-calendar'),
                _month(set(range(20)), ['instagram', 'linkedin']))
    if key in ('media', 'ai'):
        vid = key == 'ai'
        if vid:
            return ('Make an 8 second video of dough being shaped for TikTok and add it to a new draft for Friday.',
                    [('generate_media', 'Video started'), ('get_generation', 'Video ready'), ('create_posts', 'Draft saved')],
                    'Done. The video is in your library and on a TikTok draft for Friday at 9 AM.', ('AI Studio', 'i-video'),
                    _media('shape', 'tiktok', 'Shaping a loaf in 8 seconds. Friday at Leaf &amp; Loaf', 'Fri 9:00 AM', True))
        return ('Make a picture of a sourdough loaf on a wooden table and add it to Thursday\'s Instagram post.',
                [('generate_media', 'Picture started'), ('get_generation', 'Picture ready'), ('update_post', 'Added to Thu post')],
                'Done. The picture is in your library and on Thursday\'s Instagram post.', ('Media', 'i-image'),
                _media('loaf', 'instagram', 'Sourdough drops Friday at 8. Get there early.', 'Thu 9:00 AM'))
    if key == 'auto':
        return ('Find my best post from last month and schedule it again for next Tuesday at 9 AM.',
                [('get_analytics', 'Top post found'), ('create_posts', 'Scheduled Tue 9:00 AM')],
                'Done. "How we shape a loaf" goes out again on Tuesday at 9 AM as a fresh post.', ('Calendar', 'i-calendar'),
                _list([(['tiktok'], 'How we shape a loaf', 'Published last month · 9.8K reach', 'Top post', ''), (['tiktok'], 'How we shape a loaf', 'Tue 9:00 AM · fresh copy', 'Scheduled', 'green')]))
    if key == 'teams':
        return ('List my brands and what each one has scheduled next week.',
                [('list_brands', '4 brands'), ('list_posts', '28 posts')],
                'Leaf & Loaf leads with 12 posts. Bloom Florist has 2 waiting for approval.', ('Brands', 'i-layers'),
                _list([(['i', 'C'], 'Leaf &amp; Loaf', 'Instagram, Facebook, TikTok', '12 posts', 'green'), (['i', 'N'], 'Northside Gym', 'Instagram, YouTube', '8 posts', 'green'),
                       (['i', 'B'], 'Bloom Florist', 'Pinterest, Instagram', '2 in review', 'y'), (['i', 'L'], 'Lakeview Dental', 'Facebook, LinkedIn', '6 posts', 'green')]))
    if key == 'approve':
        return ('Write 3 Mother\'s Day posts for Bloom Florist and schedule them for next week.',
                [('list_channels', 'Bloom Florist: 2 channels'), ('create_posts', '3 posts in review')],
                'Done. Bloom Florist needs approval, so your 3 posts wait in review until an owner or the client says yes.', ('In review', 'i-check-circle'),
                _list([([n], t, w, 'In review', 'y') for n, t, w in [('instagram', 'Flowers she\'ll love', 'Mon 9:00 AM'), ('pinterest', '5 bouquet ideas', 'Wed 12:00 PM'), ('instagram', 'Order by Friday', 'Fri 9:00 AM')]]))
    raise KeyError(key)


def net_spec(nid, name):
    titles = ['Launch day is here', 'How we feed the starter', 'Meet our bakers', 'Behind the oven', 'Weekend bake list']
    return (f'Write next week\'s {name} posts about our sourdough launch, one a day at 9 AM, as drafts.',
            [('list_channels', f'{name} found'), ('create_posts', '5 drafts saved')],
            f'Done. 5 {name} drafts are on your calendar for next week at 9 AM. Nothing is published yet.', ('Calendar', 'i-calendar'),
            _week([(k, nid, t) for k, t in enumerate(titles)]))


def mcp_live(spec, name=None):
    prompt, tools, reply, (vlabel, vicon), side = spec
    head_a = f'Plan {name} from your AI.' if name else 'Ask your AI.'
    tabs = ''.join(f'<button type="button" class="ml-tab{" on" if k == 0 else ""}" data-app="{a}" aria-pressed="{"true" if k == 0 else "false"}">{lg}<span>{n}</span><i></i></button>'
                   for k, (a, n, lg) in enumerate(APPS))
    bar_logos = ''.join(f'<span class="ml-who" data-app="{a}"{"" if k == 0 else " hidden"}>{lg}<b>{n}</b></span>' for k, (a, n, lg) in enumerate(APPS))
    tl = ''.join(f'<div class="ml-tool" data-t><span class="ml-st"><span class="ml-spin"></span>{ico("i-check")}</span><code>{t}</code><em>{r}</em></div>' for t, r in tools)
    return f'''<section id="mcp-live" class="ml-sec" aria-labelledby="ml-title">
<div class="wrap">
<header class="head">
<p class="tag">{ico("i-bot")}MCP</p>
<h2 id="ml-title">{head_a} <span>It happens in Capybaroar.</span></h2>
<p>Connect Claude, ChatGPT, Cursor or Gemini once with your MCP link. Then ask in plain words, and your AI does the work in your workspace.</p>
</header>
<div class="ml-tabs" role="group" aria-label="Pick an AI app">{tabs}</div>
<div class="ml dots" data-ml>
<div class="ml-ai ml-app-claude">
<div class="ml-bar">{bar_logos}<span class="ml-conn">{ico("i-check")}Capybaroar connected</span></div>
<div class="ml-chat">
<p class="ml-me" data-c>{_H.escape(prompt)}</p>
<p class="ml-using" data-c><span class="ai-dot"></span><span class="ml-uw">Working in Capybaroar</span><span class="ml-uk">Used Capybaroar</span></p>
<div class="ml-tools">{tl}</div>
<p class="ml-say" data-c>{_H.escape(reply)}</p>
</div>
<div class="ml-input"><span class="ml-type"></span><span class="ml-send">{ico("i-send")}</span></div>
</div>
<div class="ml-wire" aria-hidden="true"><span class="ml-line"><i class="ml-pulse p1"></i><i class="ml-pulse p2"></i></span><span class="ml-hub">MCP</span></div>
<div class="ml-cap">
<div class="ml-bar"><img src="/icon.svg" alt="" width="18" height="18"><b>Capybaroar</b><span class="ml-view">{ico(vicon)}{vlabel}</span></div>
<div class="ml-body">{side}</div>
<div class="ml-status"><span class="ai-dot"></span><span class="ml-s0">Waiting for your AI</span><span class="ml-s1">Your AI is working</span><span class="ml-s2">Saved</span></div>
</div>
</div>
<div class="ml-foot"><a class="btn" href="/mcp">Connect your AI{ico("i-arrow")}</a><p>On every plan. Your AI saves drafts unless you ask it to schedule.</p></div>
</div>
</section>'''


# ---------------------------------------------------------------------------------------------------------------
# 5. Put it together
# ---------------------------------------------------------------------------------------------------------------
NET_NAMES = {}  # filled by build_channels.py: network page key -> name


def _before_closing(body, part):
    i = body.find('<section class="closing"')
    return body[:i] + part + body[i:] if i >= 0 else body + part


def landing_parts(slug, key, body):
    """Adds How it works, the MCP demo and pricing to a landing page body. Agent pages (/claude and the rest) get pricing only.
    Blog posts and glossary pages (no feature tour) are left as they are."""
    agent_page = key == 'mcp' and slug != '/mcp'
    if not ('<section id="tour"' in body or slug == '/mcp' or (agent_page and 'id="connect-sec"' in body)):
        return body
    if key in HOW and 'id="how"' not in body and not agent_page:
        t = body.find('<section id="tour"')
        if t >= 0:
            e = body.index('</section>', t) + len('</section>')
            body = body[:e] + how(key) + body[e:]
        else:  # /mcp: right after the hero
            h = body.index('</section>', body.index('<section class="hero')) + len('</section>')
            body = body[:h] + how(key) + body[h:]
    if not agent_page and 'id="mcp-live"' not in body:
        if slug == '/mcp':
            h = body.index('</section>', body.index('<section id="how"')) + len('</section>')
            body = body[:h] + mcp_live(_spec(key)) + body[h:]
        elif key in NET_NAMES:
            body = _before_closing(body, mcp_live(net_spec(key, NET_NAMES[key]), NET_NAMES[key]))
        elif key in HOW:
            body = _before_closing(body, mcp_live(_spec(key)))
    if 'id="pricing"' not in body:
        body = _before_closing(body, pricing_band(key, NET_NAMES.get(key)))
    return body
