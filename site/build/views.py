"""Detailed app views for the feature, network and agent pages, drawn like the homepage's tiles (home_tiles.py, which also
holds the shared parts). public/views.css styles them. One bakery, Leaf & Loaf, runs through all of them.

Labels, settings and statuses are the app's own: reportTimes.ts (report sections), queue.ts (time sets), TextTools.tsx (rewrites),
genRules.ts (models and shapes), bioBlocks.ts and bioTemplates.ts, BulkSheet, FeedsView, ReviewBoard, TeamSettings, networks.ts.
Check those before changing one. Status is a tag or an icon, never a colored dot. The AI that did the work shows its own logo.
"""
from home_tiles import *  # noqa: F401,F403  the shared parts and the homepage's twelve views
import home_tiles as T

CAPY = '<img class="nl" src="/icon.svg" alt="" width="18" height="18">'
SW = lambda on=True: f'<i class="v-sw{" on" if on else ""}"></i>'  # noqa: E731
SP = '<span class="u-sp"></span>'


def btn(text, cls=''):
    return f'<span class="u-btn {cls}">{text}</span>'


def foot(*parts):
    return '<span class="u-foot">' + ''.join(parts) + '</span>'


def field(label, value):
    return f'<span class="v-f"><small>{label}</small><i>{value}</i></span>'


def steps(items):
    return '<span class="v-steps">' + ''.join(f'<span style="--i:{i}">{ico("i-check")}{x}</span>' for i, x in enumerate(items)) + '</span>'


def rows(items, cls='u-log'):
    return f'<span class="{cls}">' + ''.join(f'<span>{x}</span>' for x in items) + '</span>'


def post_row(p, title, nets, when, end):
    return f'{pic(p) if p else ""}<span><b>{title}</b><small>{ns(nets)}{when}</small></span>{end}'


# ---------- AI ----------
def plan(net=None, name=None, ai=CAPY, who='Agent'):
    ask = f'Plan next week&rsquo;s {name} posts about our rye launch.' if name else 'We launch a new rye on Friday. Plan the week around it.'
    k = [('shelf', 'Rye is nearly ready', 'instagram facebook', 'Mon, 8:30 AM'), ('shape', 'How we shape a loaf', 'tiktok youtube', 'Tue, 12:30 PM'), ('rack', 'Why we bake at dawn', 'linkedin', 'Wed, 8:30 AM'),
         ('loaf', 'Tomorrow, 7 AM', 'x threads', 'Thu, 12:30 PM'), ('croissant', 'Rye is here', 'instagram pinterest', 'Fri, 8:30 AM')]
    if net:
        k = [(p, t, net, w) for p, t, _, w in k]
    drafts = rows(post_row(p, t, x, w, tag('Draft')) for p, t, x, w in k)
    return win(f'{ai}<b>{who}</b>{SP}{pick("Leaf &amp; Loaf")}',
               f'<span class="v-cols v-chat"><span class="v-talk"><span class="v-me">{ask}</span>'
               + steps(['Read your channels and recent posts', 'Checked your best times', 'Wrote 5 posts in your voice', 'Saved them as drafts'])
               + f'<span class="v-say">{ai}<span>Your week is ready. Five drafts lead up to Friday, and nothing goes out until you say so.</span></span></span>{drafts}</span>')


def gen():
    made = ''.join(f'<span{" class=on" if i == 0 else ""} style="--i:{i}">{pic(p)}{"<em>" + ico("i-check") + "In your post</em>" if i == 0 else ""}</span>' for i, p in enumerate(('loaf', 'croissant', 'cake', 'shelf')))
    return win(f'{ico("i-spark")}<b>Make with AI</b>{SP}{seg(["Picture", "Video"], "Picture")}',
               f'<span class="v-cols v-gen"><span class="v-form"><span class="v-area">A round sourdough loaf on a linen cloth, soft morning light, top view</span>'
               f'{field("Start from", "Nothing")}<span class="v-f"><small>Shape</small>{seg(["1:1", "9:16", "16:9"], "1:1")}</span>{field("Model", "FLUX.2 Pro")}'
               f'{foot("<small>6 credits a picture</small>", SP, btn("Make it"))}</span><span class="v-made">{made}</span></span>')


def careful():
    r = [('coffee', 'Coffee and a slice', 'instagram', 'Sat, 10:00 AM', tag('Draft')), ('croissant', 'Weekend croissants', 'instagram tiktok', 'Thu, 12:30 PM', tag('In review', 'v')), ('rack', 'A morning at the oven', 'youtube', 'Wed, 4:00 PM', tag('Scheduled', 'y'))]
    return win(f'{CAPY}<b>Agent</b>{SP}<small>Works as you, with your role</small>',
               f'<span class="v-talk"><span class="v-me">Clear out my old drafts, please.</span><span class="v-ask"><b>Delete 2 drafts?</b><small>&ldquo;Order by Friday noon&rdquo; and &ldquo;Holiday hours&rdquo;</small>'
               f'<span>{btn("Keep them", "g s")}{btn("Delete 2 drafts", "s")}</span></span></span>' + rows(post_row(*x) for x in r))


REWRITES = ['Improve', 'Fit to this network', 'Stronger first line', 'Shorter', 'Longer', 'More casual', 'More professional', 'Add hashtags', 'Fix spelling and grammar']


def rewrite():
    menu = ''.join(f'<i{" class=on" if x == "Stronger first line" else ""}>{x}{ico("i-check") if x == "Stronger first line" else ""}</i>' for x in REWRITES)
    return win(f'{ico("i-pen")}<b>Rewrite</b>{SP}{pick("Instagram", n("instagram"))}',
               f'<span class="v-cols v-rw"><span class="v-menu">{menu}<span class="v-area s">Ask for a change</span></span>'
               '<span class="v-ba"><span><small>Before</small>Fresh rye, out of the oven at 7. Come early if you want one.</span>'
               '<span class="on"><small><svg class="nl"><use href="#a-claude"/></svg>After</small><b>The first rye of the week sells out by ten.</b> It leaves the oven at 7, so come early and we&rsquo;ll keep one warm for you.</span>'
               f'<span class="u-count"><span>{n("instagram")}<small>124 / 2,200</small></span></span></span></span>')


def formats():
    sl = [('Our rye, start to finish', 'Swipe to see three days in six slides'), ('Day 1', 'Feed the starter and leave it warm'), ('Day 2', 'Mix, fold and rest overnight'), ('Day 3', 'Shape it and bake at 4 AM')]
    cards = ''.join(f'<span{" class=on" if i == 0 else ""} style="--i:{i}"><small>{i + 1} / 6</small><b>{a}</b><small>{b}</small></span>' for i, (a, b) in enumerate(sl))
    return win(seg(['Thread', 'X poll', 'LinkedIn carousel', 'TikTok slideshow'], 'LinkedIn carousel'),
               f'<span class="v-slides">{cards}</span>{foot(ico("i-file"), "<b>rye-start-to-finish.pdf</b>", SP, btn("Add to post"))}')


def kit():
    chip = lambda xs, c='': '<span class="v-chips">' + ''.join(f'<em class="u-tag {c}">{x}</em>' for x in xs) + '</span>'  # noqa: E731
    return win(f'{ico("i-shield")}<b>Brand kit</b>{SP}<small>Leaf &amp; Loaf</small>',
               '<span class="v-kit"><span><small>Voice</small>Warm and short, a little funny. Talk like the person behind the counter.</span>'
               f'<span><small>Words to avoid</small>{chip(["artisanal", "best ever", "must-try"], "t-n")}</span><span><small>Hashtags to add</small>{chip(["#leafandloaf", "#sourdough"], "t-y")}</span></span>'
               f'<span class="v-flag"><span>Our <u>artisanal</u> rye is back on Friday.</span>{tag("Word to avoid", "y")}</span>')


# ---------- Team and clients ----------
def table(head, body, cls=''):
    return f'<span class="v-tb {cls}"><span class="h">' + ''.join(f'<small>{h}</small>' for h in head) + '</span>' + ''.join('<span>' + ''.join(c if c.startswith('<') else f'<i>{c}</i>' for c in r) + '</span>' for r in body) + '</span>'


def who(p, a, b):
    return f'<span class="v-who">{p}<span><b>{a}</b><small>{b}</small></span></span>'


def mark(t, k):
    return f'<em class="v-mk m{k}">{t}</em>'


def brands():
    b = [('L', 0, 'Leaf &amp; Loaf', 'Bakery', 'instagram facebook tiktok', '12 posts', 'Today, 12:30 PM', tag('2 in review', 'v')), ('N', 1, 'Northside Gym', 'Fitness', 'instagram youtube', '8 posts', 'Today, 5:00 PM', tag('On track', 'g')),
         ('B', 2, 'Bloom Florist', 'Flowers', 'pinterest instagram', '5 posts', 'Thu, 9:00 AM', tag('On track', 'g')), ('H', 3, 'Harbor Dental', 'Clinic', 'facebook linkedin', '3 posts', 'Fri, 8:30 AM', tag('1 failed', 'r'))]
    return win(f'{ico("i-layers")}<b>Brands</b>{SP}{pick("All brands")}{btn("New brand", "s")}',
               table(['Brand', 'Channels', 'This week', 'Next post', 'Status'], [[who(mark(m, k), nm, l), ns(x), w, nx, st] for m, k, nm, l, x, w, nx, st in b], 'c5'))


def team():
    r = [('maya', 'Maya Ruiz', 'maya@leafandloaf', 'Owner', 'y', 'All brands'), ('jon', 'Jon Park', 'jon@leafandloaf', 'Admin', 'n', 'All brands'), ('ana', 'Ana Silva', 'ana@leafandloaf', 'Editor', 'n', 'Leaf &amp; Loaf'), ('tom', 'Tom Hale', 'Approves from a link', 'Client', 'v', 'Northside Gym')]
    return win(f'{ico("i-users")}<b>Team</b>{SP}{btn("Invite", "s")}', table(['Person', 'Role', 'Brands'], [[who(face(f), a, b), tag(c, t), d] for f, a, b, c, t, d in r], 'c3'))


def review_link():
    return win(f'{ico("i-link")}<small>app.capybaroar.com/review/</small><b>leaf-loaf</b>{SP}{tag("No sign-in", "g")}',
               f'<span class="v-pub">{mark("L", 0)}<b>Leaf &amp; Loaf</b>{SP}<small>3 to review</small></span>'
               f'<span class="v-cols v-rev"><span class="v-talk"><span class="v-line">{tag("In review", "v")}<b>Thu, Dec 10, 12:30 PM</b></span><span>Weekend croissants are back, and this time we&rsquo;re baking two extra trays. Butter first, then almond. Doors open at 7.</span>'
               f'{pick("Preview: Instagram", n("instagram"))}<span class="v-line end">{btn("Reject", "g")}{btn("Approve", "u-tap")}</span></span>'
               f'<span class="v-ph"><span class="v-line">{face("owner")}<b>leafandloaf</b></span>{pic("croissant")}<small><b>leafandloaf</b> Weekend croissants are back, and this time&hellip;</small></span></span>')


SECTIONS = ['Summary', 'Followers', 'Top posts', 'Best time to post', 'By format', 'By channel', 'Notes']
STAT4 = (('Reach', '48.2k', '18%'), ('Engagements', '3,914', '11%'), ('New followers', '612', '24%'), ('Link clicks', '1,208', '9%'))


def stats(items):
    return '<span class="u-stats">' + ''.join(f'<span><small>{a}</small><b>{b}</b><em>{ico("i-arrow")}{c}</em></span>' for a, b, c in items) + '</span>'


def bars(hs):
    return '<span class="u-bars">' + ''.join(f'<i style="--i:{i};--h:{h}%"></i>' for i, h in enumerate(hs)) + '</span>'


def report_build():
    sec = ''.join(f'<span>{s}{SW(s not in ("By format",))}</span>' for s in SECTIONS)
    return win(f'{ico("i-file")}<b>New report</b>{SP}<small>Leaf &amp; Loaf</small>',
               f'<span class="v-cols v-rb"><span class="v-form">{field("Name", "November results")}<span class="v-f col"><small>Range</small>{seg(["7 days", "30 days", "90 days", "Last month"], "Last month")}</span><small class="v-l">Sections</small><span class="v-sec">{sec}</span></span>'
               f'<span class="v-sheet"><span class="v-pub">{mark("L", 0)}<b>Leaf &amp; Loaf</b>{SP}<small>November</small></span>{stats(STAT4[:2])}<small class="v-l">Engagements by day</small>{bars((30, 42, 38, 55, 34, 46, 60, 48, 72, 58, 100, 64, 70, 78))}'
               '<span class="v-note"><small>Notes</small>Video did the heavy lifting this month, so we&rsquo;re planning two a week in December.</span></span></span>')


def report_send():
    top = ''.join(f'<span>{pic(p)}<b>{t}</b>{n(x)}<small>{e}</small></span>' for p, t, x, e in (('shape', 'How we shape a loaf', 'tiktok', '9.8k reach'), ('croissant', 'Weekend croissants', 'instagram', '6.1k reach')))
    return win(f'{mark("L", 0)}<b>November results</b>{SP}{btn("Copy link", "g s")}{btn("PDF", "g s")}',
               stats(STAT4) + f'<span class="u-top">{top}</span><span class="v-send">{ico("i-mail")}<span><b>1st of the month, 9 AM</b><small>To Maya and Tom</small></span>{seg(["Off", "Weekly", "Monthly"], "Monthly")}</span>')


# ---------- Link in bio ----------
def phone(cls='', name='Leaf &amp; Loaf', line='Slow bread, baked at dawn', links=(('i-calendar', 'Order for the weekend'), ('i-play', 'Watch us bake'), ('i-mail', 'Ask about catering'))):
    return (f'<span class="u-phone {cls}"><span class="u-hero">{pic("shelf")}</span>{pic("loaf", "me")}<b>{name}</b><small>{line}</small>{ns("instagram tiktok youtube facebook")}'
            + ''.join(f'<i>{ico(i)}{t}</i>' for i, t in links) + f'<span class="u-pics">{pic("croissant")}{pic("coffee")}{pic("rack")}</span></span>')


def bio_blocks():
    bl = [('i-users', 'Social icons', '4 networks'), ('i-link', 'Link', 'Order for the weekend'), ('i-play', 'Video', 'Watch us bake'), ('i-mail', 'Email', 'Ask about catering'), ('i-grid', 'Latest posts', 'Your 3 newest')]
    li = ''.join(f'<span{" class=up" if i == 1 else ""}>{ico("i-grip")}{ico(k)}<span><b>{a}</b><small>{b}</small></span>{SW()}</span>' for i, (k, a, b) in enumerate(bl))
    return win(f'<b>Blocks</b>{SP}{btn("Add block", "g s")}{btn("Publish", "s")}', f'<span class="v-cols v-bio"><span class="v-blocks">{li}</span><span class="v-stage">{phone()}</span></span>')


def bio_sched():
    r = [('i-link', 'Order for the weekend', 'Always on', tag('Live', 'g')), ('i-link', 'Holiday bread box', 'Dec 1, 8:00 AM to Dec 24, 6:00 PM', tag('Live', 'g')), ('i-video', 'New Year baking class', 'Starts Dec 27, 9:00 AM', tag('Scheduled', 'y')), ('i-link', 'Summer menu', 'Ended Aug 31', tag('Ended'))]
    return win(f'<b>Links</b>{SP}<small>4 links</small>', rows((f'<span class="v-ic">{ico(i)}</span><span><b>{a}</b><small>{b}</small></span>{c}' for i, a, b, c in r))
               + f'<span class="v-send">{ico("i-clock")}<span><b>Holiday bread box</b><small>Shows and hides by itself</small></span>{pick("Dec 1")}{pick("Dec 24")}</span>')


def bio_look():
    th = [('Online shop', 'a', 'shelf', 'New arrivals'), ('Creator', 'b', 'mic', 'Latest video'), ('Podcast', 'c', 'coffee', 'Latest episode'), ('Photographer', 'd', 'dog', 'Portfolio')]
    return win(f'<b>Templates</b>{SP}{seg(["All", "Creators", "Business", "Food and drink"], "All")}', '<span class="v-themes">' + ''.join(
        f'<span class="th-{c}"><span>{pic(p)}<s></s><i>{l}</i><i></i><i></i></span><b>{t}</b></span>' for t, c, p, l in th) + '</span>')


def meter(items):
    return '<span class="v-meter">' + ''.join(f'<span>{i}<b>{a}</b><s style="--w:{w}%"></s><small>{v}</small></span>' for i, a, w, v in items) + '</span>'


def bio_nums():
    return win(f'<b>Page numbers</b>{SP}{seg(["7 days", "30 days", "90 days"], "30 days")}',
               '<span class="u-stats three flat"><span><small>Views</small><b>2,481</b></span><span><small>Clicks</small><b>734</b></span><span><small>Click rate</small><b>30%</b></span></span>'
               '<small class="v-l">Where people come from</small>' + meter([(n('instagram'), 'Instagram', 54, '54%'), (n('tiktok'), 'TikTok', 27, '27%'), (ico('i-link'), 'Direct', 12, '12%'), (n('threads'), 'Threads', 7, '7%')])
               + '<small class="v-l">Most tapped</small>' + meter([(ico('i-link'), 'Order for the weekend', 62, '402'), (ico('i-play'), 'Watch us bake', 34, '218')]))


# ---------- Library ----------
def crop():
    strip = ''.join(pic(p) for p in ('shape', 'rack', 'shape', 'loaf', 'shelf', 'rack', 'shape'))
    return win(f'{ico("i-image")}<b>croissant.jpg</b>{SP}{seg(["Original", "1:1", "4:5", "9:16", "16:9"], "4:5")}',
               f'<span class="v-cols v-crop"><span class="v-photo">{pic("croissant")}<span class="v-frame"><s></s></span></span>'
               f'<span class="v-form"><small class="v-l">Alt text</small><span class="v-area s2">Three golden croissants on a wire rack, fresh from the oven</span><small class="v-l">Fits</small><span class="v-chips">{tag("Instagram", "y")}{tag("Facebook", "y")}{tag("Pinterest", "y")}</span>'
               f'<small class="v-l">shaping.mp4</small><span class="v-trim">{strip}<s></s></span><span class="v-line"><small>Start 0:04</small>{SP}<small>End 0:32</small></span></span></span>{foot("<small>Your original stays in the library</small>", SP, btn("Save"))}')


# ---------- Planning ----------
def slots():
    days = [('Monday', ['8:30 AM', '12:30 PM']), ('Tuesday', ['8:30 AM', '12:30 PM']), ('Wednesday', ['8:30 AM', '12:30 PM', '6:00 PM']), ('Thursday', ['8:30 AM', '12:30 PM']), ('Friday', ['8:30 AM', '12:30 PM']), ('Saturday', ['10:00 AM']), ('Sunday', [])]
    d = ''.join(f'<span><b>{x}</b><span>' + ''.join(f'<i{" class=new" if t in ("6:00 PM", "10:00 AM") else ""}>{t}</i>' for t in ts) + f'<i class="add">{ico("i-plus")}</i></span></span>' for x, ts in days)
    return win(f'<b>Times</b><small>12</small>{SP}{seg(["Weekdays at 9", "Morning and lunch", "Your best times"], "Morning and lunch")}', f'<span class="v-slots">{d}</span>{foot(ico("i-clock"), "<small>Times are in New York time</small>", SP, btn("Save"))}')


def stack():
    f = [('croissant', 'Butter first, always.', 'Mon, Dec 14'), ('shelf', 'Rye is back on the shelf.', 'Tue, Dec 15'), ('shape', 'Watch the shaping.', 'Wed, Dec 16'), ('coffee', 'Coffee and a slice?', 'Thu, Dec 17'), ('rack', 'Fresh out of the oven.', 'Fri, Dec 18'), ('dog', 'Our best customer.', 'Sat, Dec 19')]
    return win(f'{seg(["CSV file", "Pictures and videos"], "Pictures and videos")}{SP}{seg(["Queue", "One a day"], "One a day")}',
               '<span class="v-stack">' + ''.join(f'<span style="--i:{i}">{pic(p)}<span><b>{t}</b><small>{w}, 9:00 AM</small></span></span>' for i, (p, t, w) in enumerate(f)) + '</span>'
               + foot('<small>30 files, 30 posts</small>', SP, btn('Save 30 as drafts', 'g'), btn('Schedule 30')))


MON = {1: 'shelf|instagram|Rye is back', 2: '|linkedin|We are hiring', 4: 'shape|tiktok|Shaping', 7: 'rack|youtube|At the oven', 8: 'croissant|instagram|Croissants', 9: '|x|Rye or spelt?', 10: 'loaf|pinterest|Six steps', 11: 'coffee|facebook|Coffee hour', 14: 'cake|instagram|Cinnamon buns',
       15: '|linkedin|Our mill', 16: 'shape|tiktok|The glaze', 18: 'dog|instagram|Shop dog', 21: 'rack|youtube|Holiday bake', 22: '|threads|Last orders', 23: 'shelf|facebook|Pick up today', 28: 'loaf|pinterest|Bread storage', 30: 'croissant|instagram|New Year hours'}


def month(net=None, name=None):
    cells = ''.join(f'<small class="v-dh">{d}</small>' for d in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'))
    for i in range(35):
        d = i  # Dec 1, 2026 is a Tuesday
        ev = ''
        if d in MON:
            p, x, t = MON[d].split('|')
            on = not net or i % 7 in (0, 2, 4)
            ev = f'<span class="v-ev{"" if on else " off"}">{pic(p) if p and on else ""}{n(net if net and on else x)}<b>{t}</b></span>'
        cells += f'<span class="v-day{" now" if d == 9 else ""}"><small>{d if 1 <= d <= 31 else ""}</small>{ev}</span>'
    return win(f'<b>December 2026</b>{SP}{pick(name, n(net)) if net else pick("All channels")}{seg(["Day", "Week", "Month", "List"], "Month")}', f'<span class="v-month">{cells}</span>', 'v-wm')


def campaigns():
    c = [('New rye launch', 'croissant', 'instagram tiktok linkedin', (6, 5, 0), '1,204', 45), ('Holiday bread box', 'cake', 'facebook pinterest', (9, 3, 1), '486', 25), ('Baking class', 'rack', 'youtube instagram', (4, 0, 0), 'Not started', 0)]
    r = ''.join(f'<span>{pic(p)}<span><b>{t}</b><small>{ns(x)}</small><s style="--w:{w}%"></s></span><span class="v-cnt">{tag(f"{a} scheduled", "y")}{tag(f"{b} published", "g") if b else ""}{tag(f"{f} failed", "r") if f else ""}<small>{e}{" engagements" if e[0].isdigit() else ""}</small></span></span>' for t, p, x, (a, b, f), e, w in c)
    return win(f'<b>Campaigns</b>{SP}{pick("Leaf &amp; Loaf")}{btn("New campaign", "s")}', f'<span class="v-camp">{r}</span>')


def evergreen():
    t = [('Nov 11', 'Published', 'g'), ('Dec 9', 'Published', 'g'), ('Jan 6', 'Next', 'y'), ('Feb 3', 'Then', 'n'), ('Mar 3', 'Then', 'n')]
    line = ''.join(f'<span{" class=on" if b == "Next" else ""}>{pic("loaf")}<b>{a}</b>{tag(b, c)}</span>' for a, b, c in t)
    return win(f'{ico("i-repeat")}<b>Evergreen</b>{SP}{SW()}',
               f'<span class="u-post">{pic("loaf")}<span><b>Three ways to store bread</b><small>Paper bag on day one, cloth on day two, freezer after that. Save this for later.</small>{ns("instagram facebook pinterest")}</span></span>'
               f'<span class="v-f pad"><small>Post again</small>{pick("Every 4 weeks")}</span><span class="v-line3">{line}</span>')


def feeds():
    f = [('Leaf &amp; Loaf blog', 'Read 4 minutes ago', 'linkedin x', tag('Queue', 'y')), ('Bread club newsletter', 'Read 4 minutes ago', 'facebook', tag('Drafts'))]
    a = [('How we source our flour', 'linkedin x', 'Queued for Thu, 12:30 PM', tag('New', 'y')), ('What&rsquo;s in the December box', 'facebook', 'Saved as a draft', tag('New', 'y')), ('Opening our second shop', 'linkedin x', 'Published Monday', tag('Published', 'g'))]
    return win(f'{ico("i-rss")}<b>Feeds</b>{SP}{btn("Add feed", "s")}', rows(f'<span class="v-ic">{ico("i-rss")}</span><span><b>{t}</b><small>{s}</small></span>{ns(x)}{m}{SW()}' for t, s, x, m in f)
               + '<small class="v-l line">Made from your feeds</small>' + rows(f'<span class="v-ic y">{ico("i-file")}</span><span><b>{t}</b><small>{ns(x)}{s}</small></span>{e}' for t, x, s, e in a))


# ---------- Results ----------
def spark(h):
    return '<span class="v-sp">' + ''.join(f'<i style="--h:{x}%"></i>' for x in h) + '</span>'


def channels():
    r = [('instagram', 'Instagram', '21.4k', '1,842', '+248', (30, 45, 40, 62, 55, 80, 100)), ('tiktok', 'TikTok', '14.9k', '1,106', '+191', (20, 38, 60, 45, 70, 92, 84)), ('linkedin-page', 'LinkedIn Page', '7.6k', '512', '+96', (50, 42, 60, 58, 66, 70, 72)),
         ('youtube', 'YouTube', '4.3k', '298', '+51', (40, 30, 52, 48, 40, 66, 60)), ('x', 'X', '2.1k', '156', '+26', (60, 52, 40, 48, 44, 38, 50)), ('bluesky', 'Bluesky', '1.2k', '98', '+31', (12, 20, 28, 40, 52, 60, 78))]
    return win(f'<b>Channels</b>{SP}{pick("Leaf &amp; Loaf")}{seg(["7 days", "30 days", "90 days"], "30 days")}',
               table(['Channel', 'Reach', 'Engagements', 'Followers', 'Reach by week'], [[f'<span class="v-nm">{n(k)}<b>{a}</b></span>', b, c, f'<i class="up">{d}</i>', spark(h)] for k, a, b, c, d, h in r], 'c5 num'))


def heat_big():
    hrs = ''.join(f'<small>{h}</small>' for h in ('', '6a', '', '8a', '', '10a', '', '12p', '', '2p', '', '4p', '', '6p'))
    return win(f'<b>Best times to post</b>{SP}<small>Last 90 days</small>',
               '<span class="u-heat v-heat">' + hrs[:0] + ''.join(f'<small>{h}</small>' for h in ('', '6a', '', '8a', '', '10a', '', '12p', '', '2p', '', '4p', '')) + ''.join(
                   f'<small>{d}</small>' + ''.join(f'<i class="h{c}"></i>' for c in row) for d, row in zip(('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'), ('013421123210', '012322134310', '113432223321', '024542234421', '013432344431', '001234432210', '001123321100')))
               + '</span><span class="u-stats three flat top"><span><small>Best time</small><b>Thu, 9 AM</b></span><span><small>Best day</small><b>Thursday</b></span><span><small>Best format</small><b>Video</b></span></span>')


def top():
    r = [('shape', 'How we shape a loaf', 'tiktok', '9.8k', '7.4%'), ('croissant', 'Weekend croissants', 'instagram', '6.1k', '6.2%'), ('shelf', 'Rye is back on the shelf', 'facebook', '3.9k', '4.8%'), ('dog', 'Dogs of the bakery', 'instagram', '3.2k', '4.5%')]
    return win(f'<b>Top posts</b>{SP}<small>Last 30 days</small>', rows(f'{pic(p)}<span><b>{t}</b><small>{n(x)}{a} reach</small></span><b class="v-pc">{b}</b>' for p, t, x, a, b in r)
               + '<small class="v-l line">Engagement rate by format</small>' + meter([(ico('i-video'), 'Video', 92, '6.9%'), (ico('i-image'), 'Picture', 64, '4.8%'), (ico('i-text'), 'Text', 31, '2.3%')]))


# ---------- Inbox ----------
def reply(net='instagram', where='Rye is back on the shelf'):
    return win(f'{face("maya")}<b>Maya Ruiz</b>{n(net)}{SP}<small>On &ldquo;{where}&rdquo;</small>',
               '<span class="v-talk"><span class="u-b">Do you deliver on Sundays? I&rsquo;d love two rye loaves for brunch.</span><span class="v-me">We do! What time is brunch?</span><span class="u-b">Eleven. Can they come sliced?</span>'
               f'<span class="u-sug"><small>{ico("i-spark")}Suggested reply</small>Of course. We&rsquo;ll slice both and bring them by 10, so you have time to set the table.<span class="u-foot">{btn("Edit", "g s")}{btn("Reply", "s")}</span></span></span>')


def mod(net=None, like=True, hide=True):
    k = [('ana', 'Ana Kim', net or 'x', 'Best croissant in town, no contest.', tag('Liked', 'g') if like else tag('Replied', 'g')), ('', 'promo_deals_4u', net or 'instagram', '<s>Get 10k followers fast, message me</s>', tag('Hidden') if hide else tag('Done')), ('tom', 'Tom Baker', net or 'facebook', 'What time do you open on Sunday?', tag('Open', 'y'))]
    acts = ''.join(f'<i>{ico(i)}{t}</i>' for i, t, ok in (('i-heart', 'Like', like), ('i-eyeoff', 'Hide', hide), ('i-reply', 'Reply', True)) if ok)
    return win(f'<b>Comments</b>{SP}{seg(["Open", "Done"], "Open")}', '<span class="v-mod">' + ''.join(
        f'<span>{face(f) if f else mark("P", 4)}<span><b>{a}{n(x)}</b><small>{t}</small><span class="v-acts">{acts}</span></span>{e}</span>' for f, a, x, t, e in k) + '</span>')


def done():
    r = [('leaf', 'Bo Lind', 'threads', 'Rye, every time.', '2h'), ('jon', 'Jon Park', 'facebook', 'Booked for Friday, thanks!', '3h'), ('rae', 'Rae Kim', 'youtube', 'What flour is that?', '5h'), ('sam', 'Sam Cole', 'bluesky', 'Best rye in town.', '6h')]
    return win(f'<b>Inbox</b>{SP}{pick("All channels")}{seg(["Open", "Done"], "Done")}', '<span class="u-list v-dn">' + ''.join(
        f'<span><span class="u-who">{face(f)}{n(x)}</span><span><b>{a}</b><small>{t}</small></span><small>{w}</small>{tag(ico("i-check") + "Done", "g")}</span>' for f, a, x, t, w in r) + '</span>'
        + f'<span class="v-send">{ico("i-check-circle")}<span><b>You&rsquo;re all caught up</b><small>New messages open the list again</small></span></span>')


# ---------- Network pages: the same views with one network's real settings and limits (networks.ts) ----------
def net_settings(c, name, used, limit, sets):
    """Left: what the composer checks before a post can go out. Right: the network's own settings, as the composer shows them."""
    ok = ''.join(f'<span>{ico("i-check")}<small>{a}</small><b>{b}</b></span>' for a, b in (
        ('Text', f'{used} of {limit:,} characters'), ('Media', 'Right type and size'), ('Settings', 'All filled in'), ('Channel', 'Connected'), ('Time', 'Fri, 9:00 AM, free'), ('Approval', 'Not needed for this brand')))
    st = ''.join(f'<span><small>{a}</small>{SW(b == "On") if b in ("On", "Off") else f"<i>{b}</i>"}</span>' for a, b in sets)
    return win(f'{n(c)}<b>{name}</b>{SP}{tag("Ready to post", "g")}', f'<span class="v-cols v-net"><span class="v-form"><small class="v-l">Settings</small><span class="u-kv">{st}</span></span><span class="v-lim"><small class="v-l">Checked before it goes out</small>{ok}</span></span>')


def net_inbox(c, name, caps):
    return mod(c, bool(caps.get('Like')), bool(caps.get('Hide')))


def net_stats(c, name):
    r = [('shape', 'How we shape a loaf', '9.8k', '7.4%'), ('croissant', 'Weekend croissants', '6.1k', '6.2%'), ('shelf', 'Rye is back on the shelf', '3.9k', '4.8%')]
    return win(f'{n(c)}<b>{name} results</b>{SP}{seg(["7 days", "30 days", "90 days"], "30 days")}',
               stats((('Reach', '21.4k', '18%'), ('Engagements', '1,842', '11%'), ('Engagement rate', '6.1%', '0.8 pts'))) + '<small class="v-l">Engagements by day</small>' + bars((30, 42, 38, 55, 34, 24, 46, 52, 60, 48, 100, 58, 40, 36, 62, 70, 54, 78))
               + rows(f'{pic(p)}<span><b>{t}</b><small>{n(c)}{a} reach</small></span><b class="v-pc">{b}</b>' for p, t, a, b in r), 'v-ns')


def net_cross(c, name):
    others = [(k, t) for k, t in (('instagram', 'Instagram'), ('facebook', 'Facebook'), ('linkedin', 'LinkedIn'), ('threads', 'Threads'), ('x', 'X')) if k != c][:4]
    ch = ''.join(f'<i style="--i:{i}">{n(k)}{t}{ico("i-check")}</i>' for i, (k, t) in enumerate([(c, name)] + others))
    own = ''.join(f'<span><span class="v-ic">{n(k)}</span><span><b>{t}</b><small>{x}</small></span>{e}</span>' for k, t, x, e in (
        (c, name, 'Weekend croissants are back. See you at 7.', tag('Its own text', 'y')), (others[0][0], others[0][1], 'Butter first, then almond. Doors at 7.', tag('Its own text', 'y')), (others[1][0], others[1][1], 'We baked two extra trays this week.', tag('Its own text', 'y')), (others[2][0], others[2][1], 'Same as the first one', tag('Shared text'))))
    return win(f'<b>New post</b>{SP}{pick("All socials", ico("i-layers"))}', f'<span class="u-chips">{ch}</span><span class="u-log">{own}</span>'
               + foot(pick('Fri, 8:30 AM', ico('i-calendar')), SP, btn('Add to queue', 'g u-q2'), btn('Schedule')))


# ---------- Which view goes with each row of each feature page, in the order the rows are written ----------
VIEWS = {
    '/social-media-scheduler': [calendar, each, queue, bulk, plan],
    '/social-media-inbox': [inbox, reply, mod, done],
    '/social-media-analytics': [channels, heat_big, top, report_send],
    '/link-in-bio': [bio_blocks, bio_sched, bio_look, bio_nums],
    '/social-media-calendar': [month, calendar, campaigns],
    '/posting-queue': [slots, queue],
    '/bulk-scheduling': [bulk, stack],
    '/media-library': [media, crop],
    '/social-media-automation': [evergreen, feeds],
    '/client-reports': [report_build, report_send],
    '/brands-and-teams': [brands, team],
    '/post-approval': [approvals, review_link],
    '/ai-studio': [rewrite, gen, formats, kit],
    '/ai-social-media-agent': [plan, gen, careful],
}
WIDTHS = {2: (6, 6), 3: (6, 3, 3), 4: (6, 3, 3, 6), 5: (6, 6, 3, 3, 6)}
WIDTHS_FOR = {'/social-media-calendar': (6, 6, 6)}  # a page whose views need more room than WIDTHS gives
SPLIT_OUT = {'calendar', 'each', 'month'}  # too wide to sit beside their text


def tile(row, view, width, k):
    """A row written with zrow() becomes a tile: its heading, its line, a detailed view, its facts and its link."""
    import re
    g = lambda pat: (re.search(pat, row, re.S) or [None, ''])[1]  # noqa: E731
    tab, ic = re.match(r'<article class="z[^"]*" data-tab="([^"]+)" data-ico="([^"]+)">', row).groups()
    h2, p = g(r'(<h2>.*?</h2>)'), g(r'</h2>\s*(<p>.*?</p>)')
    facts = re.findall(r'<li>(.*?)</li>', g(r'<ul class="checks">(.*?)</ul>'), re.S)
    more = g(r'(<a class="more".*?</a>)')
    name = getattr(view, '__name__', '')
    split = width == 6 and name not in SPLIT_OUT
    f = '<ul class="bt-f">' + ''.join(f'<li>{ico("i-check")}{x}</li>' for x in facts) + '</ul>'
    head = f'<p class="tag">{ico(ic)}{tab}</p>{h2}{p}'
    ui = f'<div class="bt-ui" aria-hidden="true">{view() if callable(view) else view}</div>'
    if split:
        return f'<article class="bt-6 bt-s{" fl" if k % 2 else ""}"><div class="bt-tx">{head}{f}{more}</div>{ui}</article>'
    return f'<article class="bt-{width}">{head}{ui}{f}{more}</article>'


def tiles(rows_, views_, widths=None):
    w = widths or WIDTHS[len(rows_)]
    assert len(rows_) == len(views_) == len(w), (len(rows_), len(views_), w)
    k, out = 0, []
    for r, v, x in zip(rows_, views_, w):
        out.append(tile(r, v, x, k))
        k += x == 6
    return f'<section id="tour" class="v-tour" aria-label="Feature tour"><div class="wrap"><div class="bt">{"".join(out)}</div></div></section>'


# ---------- Page heroes: two views side by side, or one wide one ----------
def hero_views(*views):
    return f'<div class="v-hero dots{" one" if len(views) == 1 else ""}" aria-hidden="true">{"".join(f'<div class="bt-ui">{v()}</div>' for v in views)}</div>'


HEROES = {
    '/posting-queue': (heat_big, lambda: plan(ai='<svg class="nl"><use href="#a-claude"/></svg>', who='Claude')),
    '/bulk-scheduling': (month,),
    '/media-library': (each,),
    '/social-media-automation': (top, queue),
    '/client-reports': (channels, top),
    '/brands-and-teams': (kit, approvals),
    '/post-approval': (calendar,),
}
