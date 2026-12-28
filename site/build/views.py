"""Detailed app views for the feature, network and agent pages, drawn like the homepage's tiles (home_tiles.py, which also
holds the shared parts). public/views.css styles them. The business in each one comes from cast.py.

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
    ask = f'Plan next week&rsquo;s {name} posts about {biz()["launch"]}.' if name else biz()['ask']
    k = [('tease', 'instagram facebook', 'Mon, 8:30 AM'), ('how', 'tiktok instagram', 'Tue, 12:30 PM'), ('why', 'linkedin', 'Wed, 8:30 AM'), ('eve', 'x threads', 'Thu, 12:30 PM'), ('now', 'instagram pinterest', 'Fri, 8:30 AM')]
    drafts = rows(post_row(*post(p), net or x, w, tag('Draft')) for p, x, w in k)
    return win(f'{ai}<b>{who}</b>{SP}{pick(biz()["name"])}',
               f'<span class="v-cols v-chat"><span class="v-talk"><span class="v-me">{ask}</span>'
               + steps(['Read your channels and recent posts', 'Checked your best times', 'Wrote 5 posts in your voice', 'Saved them as drafts'])
               + f'<span class="v-say">{ai}<span>Your week is ready. Five drafts lead up to Friday, and nothing goes out until you say so.</span></span></span>{drafts}</span>')


def gen():
    c = biz()
    made = ''.join(f'<span{" class=on" if i == 0 else ""} style="--i:{i}">{pic(p)}{"<em>" + ico("i-check") + "In your post</em>" if i == 0 else ""}</span>' for i, p in enumerate((c['art'][1], c['post']['eve'][0], c['post']['promo'][0], c['post']['tease'][0])))
    return win(f'{ico("i-spark")}<b>Make with AI</b>{SP}{seg(["Picture", "Video"], "Picture")}',
               f'<span class="v-cols v-gen"><span class="v-form"><span class="v-area">{c["prompt"]}</span>'
               f'{field("Start from", "Nothing")}<span class="v-f"><small>Shape</small>{seg(["1:1", "9:16", "16:9"], "1:1")}</span>{field("Model", "FLUX.2 Pro")}'
               f'{foot(SP, btn("Make it", "u-tap"))}</span><span class="v-made">{made}</span></span>')


def careful():
    r = [('promo', 'instagram', 'Sat, 10:00 AM', tag('Draft')), ('eve', 'instagram tiktok', 'Thu, 12:30 PM', tag('In review', 'v')), ('why', 'linkedin', 'Wed, 4:00 PM', tag('Scheduled', 'y'))]
    return win(f'{CAPY}<b>Agent</b>{SP}<small>Works as you, with your role</small>',
               f'<span class="v-talk"><span class="v-me">Clear out my old drafts, please.</span><span class="v-ask"><b>Delete 2 drafts?</b><small>&ldquo;{post("tease")[1]}&rdquo; and &ldquo;Holiday hours&rdquo;</small>'
               f'<span>{btn("Keep them", "g s")}{btn("Delete 2 drafts", "s u-tap")}</span></span></span>' + rows(post_row(*post(p), x, w, e) for p, x, w, e in r))


REWRITES = ['Improve', 'Fit to this network', 'Stronger first line', 'Shorter', 'Longer', 'More casual', 'More professional', 'Add hashtags', 'Fix spelling and grammar']


def rewrite():
    menu = ''.join(f'<i{" class=on" if x == "Stronger first line" else ""}>{x}{ico("i-check") if x == "Stronger first line" else ""}</i>' for x in REWRITES)
    _, _, first, rest, *_ = biz()['art']
    return win(f'{ico("i-pen")}<b>Rewrite</b>{SP}{pick("Instagram", n("instagram"))}',
               f'<span class="v-cols v-rw"><span class="v-menu">{menu}<span class="v-area s">Ask for a change</span></span>'
               f'<span class="v-ba"><span><small>Before</small>Hi everyone! We have some big news: {biz()["launch"]}. Come and take a look.</span>'
               f'<span class="on"><small><svg class="nl"><use href="#a-claude"/></svg>After</small><b>{first}</b> {rest}</span>'
               f'<span class="u-count"><span>{n("instagram")}<small>{len(html.unescape(first + " " + rest))} / 2,200</small></span></span></span></span>')


def formats():
    c, P = biz(), biz()['post']
    sl = [(c['launch'], 'Swipe for the whole story'), ('Where it started', P['why'][1]), ('A look inside', P['how'][1]), ('When it&rsquo;s out', 'Friday at 9 AM')]
    cards = ''.join(f'<span{" class=on" if i == 0 else ""} style="--i:{i}"><small>{i + 1} / 6</small><b>{x}</b><small>{y}</small></span>' for i, (x, y) in enumerate(sl))
    return win(seg(['Thread', 'X poll', 'LinkedIn carousel', 'TikTok slideshow'], 'LinkedIn carousel'),
               f'<span class="v-slides">{cards}</span>{foot(ico("i-file"), "<b>our-story.pdf</b>", SP, btn("Add to post", "u-tap"))}')


def kit():
    chip = lambda xs, c='': '<span class="v-chips">' + ''.join(f'<em class="u-tag {c}">{x}</em>' for x in xs) + '</span>'  # noqa: E731
    return win(f'{ico("i-shield")}<b>Brand kit</b>{SP}<small>{biz()["name"]}</small>',
               '<span class="v-kit"><span><small>Voice</small>Warm and short, a little funny. Talk like a friend who knows the answer.</span>'
               f'<span><small>Words to avoid</small>{chip(["luxury", "best ever", "must-have"], "t-n")}</span><span><small>Hashtags to add</small>{chip(["#" + biz()["at"], "#new"], "t-y")}</span></span>'
               f'<span class="v-flag"><span>This one is a <u>must-have</u>. Out on Friday.</span>{tag("Word to avoid", "y")}</span>')


# ---------- Team and clients ----------
def table(head, body, cls=''):
    return f'<span class="v-tb {cls}"><span class="h">' + ''.join(f'<small>{h}</small>' for h in head) + '</span>' + ''.join('<span>' + ''.join(c if c.startswith('<') else f'<i>{c}</i>' for c in r) + '</span>' for r in body) + '</span>'


def who(p, a, b):
    return f'<span class="v-who">{p}<span><b>{a}</b><small>{b}</small></span></span>'


def mark(t, k):
    return f'<em class="v-mk m{k}">{t}</em>'


def brands():
    k = cast.four(cast.now())
    meta = [('instagram facebook tiktok', '12 posts', 'Today, 12:30 PM', tag('2 in review', 'v')), ('instagram youtube', '8 posts', 'Today, 5:00 PM', tag('On track', 'g')), ('pinterest instagram', '5 posts', 'Thu, 9:00 AM', tag('On track', 'g')), ('facebook linkedin', '3 posts', 'Fri, 8:30 AM', tag('1 failed', 'r'))]
    return win(f'{ico("i-layers")}<b>Brands</b>{SP}{pick("All brands")}{btn("New brand", "s")}',
               table(['Brand', 'Channels', 'This week', 'Next post', 'Status'], [[who(pic(biz(b)['me']), biz(b)['name'], biz(b)['kind']), ns(x), w, nx, st] for b, (x, w, nx, st) in zip(k, meta)], 'c5'))


def team():
    c = biz()
    r = [('maya', 'Maya Ruiz', f'maya@{c["at"]}', 'Owner', 'y', 'All brands'), ('jon', 'Jon Park', f'jon@{c["at"]}', 'Admin', 'n', 'All brands'), ('ana', 'Ana Silva', f'ana@{c["at"]}', 'Editor', 'n', c['name']), ('tom', 'Tom Hale', 'Approves from a link', 'Client', 'v', biz(cast.four(cast.now())[1])['name'])]
    return win(f'{ico("i-users")}<b>Team</b>{SP}{btn("Invite", "s")}', table(['Person', 'Role', 'Brands'], [[who(face(f), a, b), tag(c, t), d] for f, a, b, c, t, d in r], 'c3'))


def review_link():
    c = biz()
    return win(f'{ico("i-link")}<small>app.capybaroar.com/review/</small><b>{c["at"]}</b>{SP}{tag("No sign-in", "g")}',
               f'<span class="v-pub">{mark(c["letter"], 0)}<b>{c["name"]}</b>{SP}<small>3 to review</small></span>'
               f'<span class="v-cols v-rev"><span class="v-talk"><span class="v-line">{tag("In review", "v")}<b>Thu, Dec 10, 12:30 PM</b></span><span>{c["body"]}</span>'
               f'{pick("Preview: Instagram", n("instagram"))}<span class="v-line end">{btn("Reject", "g")}{btn("Approve", "u-tap")}</span></span>'
               f'<span class="v-ph"><span class="v-line">{pic(c["me"], "u-face")}<b>{c["at"]}</b></span>{pic(c["post"]["promo"][0])}<small><b>{c["at"]}</b> {c["bit"]}</small></span></span>')


SECTIONS = ['Summary', 'Followers', 'Top posts', 'Best time to post', 'By format', 'By channel', 'Notes']
STAT4 = (('Reach', '48.2k', '18%'), ('Engagements', '3,914', '11%'), ('New followers', '612', '24%'), ('Link clicks', '1,208', '9%'))


def stats(items):
    return '<span class="u-stats">' + ''.join(f'<span><small>{a}</small><b>{b}</b><em>{ico("i-arrow")}{c}</em></span>' for a, b, c in items) + '</span>'


def bars(hs):
    return '<span class="u-bars">' + ''.join(f'<i style="--i:{i};--h:{h}%"></i>' for i, h in enumerate(hs)) + '</span>'


def report_build():
    sec = ''.join(f'<span>{s}{SW(s not in ("By format",))}</span>' for s in SECTIONS)
    return win(f'{ico("i-file")}<b>New report</b>{SP}<small>{biz()["name"]}</small>',
               f'<span class="v-cols v-rb"><span class="v-form">{field("Name", "November results")}<span class="v-f col"><small>Range</small>{seg(["7 days", "30 days", "90 days", "Last month"], "Last month")}</span><small class="v-l">Sections</small><span class="v-sec">{sec}</span></span>'
               f'<span class="v-sheet"><span class="v-pub">{mark(biz()["letter"], 0)}<b>{biz()["name"]}</b>{SP}<small>November</small></span>{stats(STAT4[:2])}<small class="v-l">Engagements by day</small>{bars((30, 42, 38, 55, 34, 46, 60, 48, 72, 58, 100, 64, 70, 78))}'
               '<span class="v-note"><small>Notes</small>Video did the heavy lifting this month, so we&rsquo;re planning two a week in December.</span></span></span>')


def report_send():
    top = ''.join(f'<span>{pic(post(p)[0])}<b>{post(p)[1]}</b>{n(x)}<small>{e}</small></span>' for p, x, e in (('how', 'tiktok', '9.8k reach'), ('promo', 'instagram', '6.1k reach')))
    return win(f'{mark(biz()["letter"], 0)}<b>November results</b>{SP}{btn("Copy link", "g s")}{btn("PDF", "g s")}',
               stats(STAT4) + f'<span class="u-top">{top}</span><span class="v-send">{ico("i-mail")}<span><b>1st of the month, 9 AM</b><small>To Maya and Tom</small></span>{seg(["Off", "Weekly", "Monthly"], "Monthly")}</span>')


# ---------- Link in bio ----------
def phone(cls=''):
    return T.bio().replace('class="u-phone"', f'class="u-phone {cls}"', 1)


def bio_blocks():
    a, b, c = biz()['links']
    bl = [('i-users', 'Social icons', '4 networks'), ('i-link', 'Link', a), ('i-play', 'Video', b), ('i-mail', 'Email', c), ('i-grid', 'Latest posts', 'Your 3 newest')]
    li = ''.join(f'<span{" class=up" if i == 1 else ""}>{ico("i-grip")}{ico(k)}<span><b>{x}</b><small>{y}</small></span>{SW()}</span>' for i, (k, x, y) in enumerate(bl))
    return win(f'<b>Blocks</b>{SP}{btn("Add block", "g s")}{btn("Publish", "s u-tap")}', f'<span class="v-cols v-bio"><span class="v-blocks">{li}</span><span class="v-stage">{phone()}</span></span>')


def bio_sched():
    c = biz()
    r = [('i-link', c['links'][0], 'Always on', tag('Live', 'g')), ('i-link', c['season'], 'Dec 1, 8:00 AM to Dec 24, 6:00 PM', tag('Live', 'g')), ('i-video', c['third'], 'Starts Dec 27, 9:00 AM', tag('Scheduled', 'y')), ('i-link', 'Summer specials', 'Ended Aug 31', tag('Ended'))]
    return win(f'<b>Links</b>{SP}<small>4 links</small>', rows((f'<span class="v-ic">{ico(i)}</span><span><b>{a}</b><small>{b}</small></span>{c}' for i, a, b, c in r))
               + f'<span class="v-send">{ico("i-clock")}<span><b>{c["season"]}</b><small>Shows and hides by itself</small></span>{pick("Dec 1")}{pick("Dec 24")}</span>')


def bio_look():
    th = [('Online shop', 'a', 'bag', 'New arrivals'), ('Creator', 'b', 'paint', 'Latest video'), ('Podcast', 'c', 'mic', 'Latest episode'), ('Photographer', 'd', 'surf', 'Portfolio')]
    return win(f'<b>Templates</b>{SP}{seg(["All", "Creators", "Business", "Food and drink"], "All")}', '<span class="v-themes">' + ''.join(
        f'<span class="th-{c}"><span>{pic(p)}<s></s><i>{l}</i><i></i><i></i></span><b>{t}</b></span>' for t, c, p, l in th) + '</span>')


def meter(items):
    return '<span class="v-meter">' + ''.join(f'<span>{i}<b>{a}</b><s style="--w:{w}%"></s><small>{v}</small></span>' for i, a, w, v in items) + '</span>'


def bio_nums():
    return win(f'<b>Page numbers</b>{SP}{seg(["7 days", "30 days", "90 days"], "30 days")}',
               '<span class="u-stats three flat"><span><small>Views</small><b>2,481</b></span><span><small>Clicks</small><b>734</b></span><span><small>Click rate</small><b>30%</b></span></span>'
               '<small class="v-l">Where people come from</small>' + meter([(n('instagram'), 'Instagram', 54, '54%'), (n('tiktok'), 'TikTok', 27, '27%'), (ico('i-link'), 'Direct', 12, '12%'), (n('threads'), 'Threads', 7, '7%')])
               + '<small class="v-l">Most tapped</small>' + meter([(ico('i-link'), biz()['links'][0], 62, '402'), (ico('i-play'), biz()['links'][1], 34, '218')]))


# ---------- Library ----------
def crop():
    c, P = biz(), biz()['post']
    p, how = c['art'][1], P['how'][0]
    strip = ''.join(pic(x) for x in (how, P['why'][0], how, P['now'][0], how, P['tease'][0], how))
    return win(f'{ico("i-image")}<b>{p.rstrip("12")}.jpg</b>{SP}{seg(["Original", "1:1", "4:5", "9:16", "16:9"], "4:5")}',
               f'<span class="v-cols v-crop"><span class="v-photo">{pic(p)}<span class="v-frame"><s></s></span></span>'
               f'<span class="v-form"><small class="v-l">Alt text</small><span class="v-area s2">{c["prompt"]}</span><small class="v-l">Fits</small><span class="v-chips">{tag("Instagram", "y")}{tag("Facebook", "y")}{tag("Pinterest", "y")}</span>'
               f'<small class="v-l">{how.rstrip("12")}.mp4</small><span class="v-trim">{strip}<s></s></span><span class="v-line"><small>Start 0:04</small>{SP}<small>End 0:32</small></span></span></span>{foot("<small>Your original stays in the library</small>", SP, btn("Save", "u-tap"))}')


# ---------- Planning ----------
def slots():
    days = [('Monday', ['8:30 AM', '12:30 PM']), ('Tuesday', ['8:30 AM', '12:30 PM']), ('Wednesday', ['8:30 AM', '12:30 PM', '6:00 PM']), ('Thursday', ['8:30 AM', '12:30 PM']), ('Friday', ['8:30 AM', '12:30 PM']), ('Saturday', ['10:00 AM']), ('Sunday', [])]
    d = ''.join(f'<span><b>{x}</b><span>' + ''.join(f'<i{" class=new" if t in ("6:00 PM", "10:00 AM") else ""}>{t}</i>' for t in ts) + f'<i class="add">{ico("i-plus")}</i></span></span>' for x, ts in days)
    return win(f'<b>Times</b><small>12</small>{SP}{seg(["Weekdays at 9", "Morning and lunch", "Your best times"], "Morning and lunch")}', f'<span class="v-slots">{d}</span>{foot(ico("i-clock"), "<small>Times are in New York time</small>", SP, btn("Save"))}')


def stack():
    f = [('tease', 'Mon, Dec 14'), ('how', 'Tue, Dec 15'), ('why', 'Wed, Dec 16'), ('promo', 'Thu, Dec 17'), ('now', 'Fri, Dec 18'), ('fun', 'Sat, Dec 19')]
    return win(f'{seg(["CSV file", "Pictures and videos"], "Pictures and videos")}{SP}{seg(["Queue", "One a day"], "One a day")}',
               '<span class="v-stack">' + ''.join(f'<span style="--i:{i}">{pic(post(p)[0])}<span><b>{post(p)[1]}</b><small>{w}, 9:00 AM</small></span></span>' for i, (p, w) in enumerate(f)) + '</span>'
               + foot('<small>30 files, 30 posts</small>', SP, btn('Save 30 as drafts', 'g'), btn('Schedule 30', 'u-tap')))


MON = {1: 'tease|instagram', 2: 'why|linkedin', 4: 'how|tiktok', 7: 'eve|youtube', 8: 'now|instagram', 9: 'chill|x', 10: 'fun|pinterest', 11: 'promo|facebook', 14: 'why|instagram', 15: 'promo|linkedin', 16: 'how|tiktok',
       18: 'fun|instagram', 21: 'now|youtube', 22: 'eve|threads', 23: 'chill|facebook', 28: 'tease|pinterest', 30: 'promo|instagram'}


def month(net=None, name=None):
    cells = ''.join(f'<small class="v-dh">{d}</small>' for d in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'))
    for i in range(35):
        d = i  # Dec 1, 2026 is a Tuesday
        ev = ''
        if d in MON:
            k, x = MON[d].split('|')
            p, _, t = biz()['post'][k]
            p = p if d % 5 else ''  # a few posts are only text
            on = not net or i % 7 in (0, 2, 4)
            ev = f'<span class="v-ev{"" if on else " off"}">{pic(p) if p and on else ""}{n(net if net and on else x)}<b>{t}</b></span>'
        cells += f'<span class="v-day{" now" if d == 9 else ""}"><small>{d if 1 <= d <= 31 else ""}</small>{ev}</span>'
    return win(f'<b>December 2026</b>{SP}{pick(name, n(net)) if net else pick("All channels")}{seg(["Day", "Week", "Month", "List"], "Month")}', f'<span class="v-month">{cells}</span>', 'v-wm')


def campaigns():
    k, P = biz(), biz()['post']
    c = [(k['launch'], P['now'][0], 'instagram tiktok linkedin', (6, 5, 0), '1,204', 45), (k['season'], P['chill'][0], 'facebook pinterest', (9, 3, 1), '486', 25), (k['third'], P['promo'][0], 'youtube instagram', (4, 0, 0), 'Not started', 0)]
    r = ''.join(f'<span>{pic(p)}<span><b>{t}</b><small>{ns(x)}</small><s style="--w:{w}%"></s></span><span class="v-cnt">{tag(f"{a} scheduled", "y")}{tag(f"{b} published", "g") if b else ""}{tag(f"{f} failed", "r") if f else ""}<small>{e}{" engagements" if e[0].isdigit() else ""}</small></span></span>' for t, p, x, (a, b, f), e, w in c)
    return win(f'<b>Campaigns</b>{SP}{pick(k["name"])}{btn("New campaign", "s")}', f'<span class="v-camp">{r}</span>')


def evergreen():
    p, title = post('how')
    t = [('Nov 11', 'Published', 'g'), ('Dec 9', 'Published', 'g'), ('Jan 6', 'Next', 'y'), ('Feb 3', 'Then', 'n'), ('Mar 3', 'Then', 'n')]
    line = ''.join(f'<span{" class=on" if b == "Next" else ""}>{pic(p)}<b>{a}</b>{tag(b, c)}</span>' for a, b, c in t)
    return win(f'{ico("i-repeat")}<b>Evergreen</b>{SP}{SW()}',
               f'<span class="u-post">{pic(p)}<span><b>{title}</b><small>People keep asking us for this one. Save it for later, and send it to a friend who needs it.</small>{ns("instagram facebook pinterest")}</span></span>'
               f'<span class="v-f pad"><small>Post again</small>{pick("Every 4 weeks")}</span><span class="v-line3">{line}</span>')


def feeds():
    c = biz()
    f = [(f'{c["name"]} blog', 'Read 4 minutes ago', 'linkedin x', tag('Queue', 'y')), ('Our newsletter', 'Read 4 minutes ago', 'facebook', tag('Drafts'))]
    a = [(post('why')[1], 'linkedin x', 'Queued for Thu, 12:30 PM', tag('New', 'y')), (post('promo')[1], 'facebook', 'Saved as a draft', tag('New', 'y')), (post('chill')[1], 'linkedin x', 'Published Monday', tag('Published', 'g'))]
    return win(f'{ico("i-rss")}<b>Feeds</b>{SP}{btn("Add feed", "s")}', rows(f'<span class="v-ic">{ico("i-rss")}</span><span><b>{t}</b><small>{s}</small></span>{ns(x)}{m}{SW()}' for t, s, x, m in f)
               + '<small class="v-l line">Made from your feeds</small>' + rows(f'<span class="v-ic y">{ico("i-file")}</span><span><b>{t}</b><small>{ns(x)}{s}</small></span>{e}' for t, x, s, e in a))


# ---------- Results ----------
def spark(h):
    return '<span class="v-sp">' + ''.join(f'<i style="--h:{x}%"></i>' for x in h) + '</span>'


def channels():
    r = [('instagram', 'Instagram', '21.4k', '1,842', '+248', (30, 45, 40, 62, 55, 80, 100)), ('tiktok', 'TikTok', '14.9k', '1,106', '+191', (20, 38, 60, 45, 70, 92, 84)), ('linkedin-page', 'LinkedIn Page', '7.6k', '512', '+96', (50, 42, 60, 58, 66, 70, 72)),
         ('youtube', 'YouTube', '4.3k', '298', '+51', (40, 30, 52, 48, 40, 66, 60)), ('x', 'X', '2.1k', '156', '+26', (60, 52, 40, 48, 44, 38, 50)), ('bluesky', 'Bluesky', '1.2k', '98', '+31', (12, 20, 28, 40, 52, 60, 78))]
    return win(f'<b>Channels</b>{SP}{pick(biz()["name"])}{seg(["7 days", "30 days", "90 days"], "30 days")}',
               table(['Channel', 'Reach', 'Engagements', 'Followers', 'Reach by week'], [[f'<span class="v-nm">{n(k)}<b>{a}</b></span>', b, c, f'<i class="up">{d}</i>', spark(h)] for k, a, b, c, d, h in r], 'c5 num'))


def heat_big():
    hrs = ''.join(f'<small>{h}</small>' for h in ('', '6a', '', '8a', '', '10a', '', '12p', '', '2p', '', '4p', '', '6p'))
    return win(f'<b>Best times to post</b>{SP}<small>Last 90 days</small>',
               '<span class="u-heat v-heat">' + hrs[:0] + ''.join(f'<small>{h}</small>' for h in ('', '6a', '', '8a', '', '10a', '', '12p', '', '2p', '', '4p', '')) + ''.join(
                   f'<small>{d}</small>' + ''.join(f'<i class="h{c}"></i>' for c in row) for d, row in zip(('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'), ('013421123210', '012322134310', '113432223321', '024542234421', '013432344431', '001234432210', '001123321100')))
               + '</span><span class="u-stats three flat top"><span><small>Best time</small><b>Thu, 9 AM</b></span><span><small>Best day</small><b>Thursday</b></span><span><small>Best format</small><b>Video</b></span></span>')


def top():
    r = [('how', 'tiktok', '9.8k', '7.4%'), ('now', 'instagram', '6.1k', '6.2%'), ('promo', 'facebook', '3.9k', '4.8%'), ('fun', 'instagram', '3.2k', '4.5%')]
    return win(f'<b>Top posts</b>{SP}<small>Last 30 days</small>', rows(f'{pic(post(p)[0])}<span><b>{post(p)[1]}</b><small>{n(x)}{a} reach</small></span><b class="v-pc">{b}</b>' for p, x, a, b in r)
               + '<small class="v-l line">Engagement rate by format</small>' + meter([(ico('i-video'), 'Video', 92, '6.9%'), (ico('i-image'), 'Picture', 64, '4.8%'), (ico('i-text'), 'Text', 31, '2.3%')]))


# ---------- Inbox ----------
def reply(net='instagram'):
    q, a = biz()['qa'][0]
    return win(f'{face("maya")}<b>Maya Ruiz</b>{n(net)}{SP}<small>On &ldquo;{post("now")[1]}&rdquo;</small>',
               f'<span class="v-talk"><span class="u-b">This looks so good!</span><span class="v-me">Thank you, Maya!</span><span class="u-b">{q}</span>'
               f'<span class="u-sug"><small>{ico("i-spark")}Suggested reply</small>{a}<span class="u-foot">{btn("Edit", "g s")}{btn("Reply", "s u-tap")}</span></span></span>')


def mod(net=None, like=True, hide=True):
    k = [('ana', 'Ana Kim', net or 'x', biz()['praise'], tag('Liked', 'g') if like else tag('Replied', 'g')), ('', 'promo_deals_4u', net or 'instagram', '<s>Get 10k followers fast, message me</s>', tag('Hidden') if hide else tag('Done')), ('tom', 'Tom Baker', net or 'facebook', biz()['qa'][1][0], tag('Open', 'y'))]
    acts = ''.join(f'<i>{ico(i)}{t}</i>' for i, t, ok in (('i-heart', 'Like', like), ('i-eyeoff', 'Hide', hide), ('i-reply', 'Reply', True)) if ok)
    return win(f'<b>Comments</b>{SP}{seg(["Open", "Done"], "Open")}', '<span class="v-mod">' + ''.join(
        f'<span>{face(f) if f else mark("P", 4)}<span><b>{a}{n(x)}</b><small>{t}</small><span class="v-acts">{acts}</span></span>{e}</span>' for f, a, x, t, e in k) + '</span>')


def done():
    c = biz()
    r = [('leaf', 'Bo Lind', 'threads', 'Thanks for the quick answer!', '2h'), ('jon', 'Jon Park', 'facebook', c['cheer'], '3h'), ('rae', 'Rae Kim', 'youtube', c['qa'][2][0], '5h'), ('sam', 'Sam Cole', 'bluesky', c['praise'], '6h')]
    return win(f'<b>Inbox</b>{SP}{pick("All channels")}{seg(["Open", "Done"], "Done")}', '<span class="u-list v-dn">' + ''.join(
        f'<span><span class="u-who">{face(f)}{n(x)}</span><span><b>{a}</b><small>{t}</small></span><small>{w}</small>{tag(ico("i-check") + "Done", "g")}</span>' for f, a, x, t, w in r) + '</span>'
        + f'<span class="v-send">{ico("i-check-circle")}<span><b>You&rsquo;re all caught up</b><small>New messages open the list again</small></span></span>')


# ---------- Network pages: the same views with one network's real settings and limits (networks.ts) ----------
def net_settings(c, name, used, limit, sets):
    """Left: what the composer checks before a post can go out. Right: the network's own settings, as the composer shows them."""
    ok = ''.join(f'<span>{ico("i-check")}<small>{a}</small><b>{b}</b></span>' for a, b in (
        ('Text', f'{used} of {limit:,} characters'), ('Media', 'Right type and size'), ('Time', 'Fri, 9:00 AM, free')))
    st = ''.join(f'<span><small>{a}</small>{SW(b == "On") if b in ("On", "Off") else f"<i>{b}</i>"}</span>' for a, b in sets)
    return win(f'{n(c)}<b>{name}</b>{SP}{tag("Ready to post", "g")}', f'<span class="v-cols v-net"><span class="v-form"><small class="v-l">Settings</small><span class="u-kv">{st}</span></span><span class="v-lim"><small class="v-l">Checked before it goes out</small>{ok}</span></span>')


def net_inbox(c, name, caps):
    return mod(c, bool(caps.get('Like')), bool(caps.get('Hide')))


def net_stats(c, name):
    r = [('how', '9.8k', '7.4%'), ('now', '6.1k', '6.2%'), ('promo', '3.9k', '4.8%')]
    return win(f'{n(c)}<b>{name} results</b>{SP}{seg(["7 days", "30 days", "90 days"], "30 days")}',
               stats((('Reach', '21.4k', '18%'), ('Engagements', '1,842', '11%'), ('Engagement rate', '6.1%', '0.8 pts'))) + '<small class="v-l">Engagements by day</small>' + bars((30, 42, 38, 55, 34, 24, 46, 52, 60, 48, 100, 58, 40, 36, 62, 70, 54, 78))
               + rows(f'{pic(post(p)[0])}<span><b>{post(p)[1]}</b><small>{n(c)}{a} reach</small></span><b class="v-pc">{b}</b>' for p, a, b in r), 'v-ns')


def net_cross(c, name):
    others = [(k, t) for k, t in (('instagram', 'Instagram'), ('facebook', 'Facebook'), ('linkedin', 'LinkedIn'), ('threads', 'Threads'), ('x', 'X')) if k != c][:4]
    ch = ''.join(f'<i style="--i:{i}">{n(k)}{t}{ico("i-check")}</i>' for i, (k, t) in enumerate([(c, name)] + others))
    own_ = biz()['own']
    own = ''.join(f'<span><span class="v-ic">{n(k)}</span><span><b>{t}</b><small>{x}</small></span>{e}</span>' for k, t, x, e in (
        (c, name, own_[0], tag('Its own text', 'y')), (*others[0], own_[1], tag('Its own text', 'y')), (*others[1], own_[2], tag('Its own text', 'y')), (*others[2], 'Same as the first one', tag('Shared text'))))
    return win(f'<b>New post</b>{SP}{pick("All socials", ico("i-layers"))}', f'<span class="u-chips">{ch}</span><span class="u-log">{own}</span>'
               + foot(pick('Fri, 8:30 AM', ico('i-calendar')), SP, btn('Add to queue', 'g u-q2'), btn('Schedule', 'u-tap')))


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
    '/ai-social-media-agent': [gen, careful],
}
SPLIT_OUT = {'calendar', 'each', 'month'}  # too wide to sit beside their text


def row_parts(row):
    import re
    g = lambda pat: (re.search(pat, row, re.S) or [None, ''])[1]  # noqa: E731
    return g(r'<h2>(.*?)</h2>'), g(r'</h2>\s*(<p>.*?</p>)'), g(r'(<a class="more".*?</a>)'), g(r'data-ico="(.*?)"')


def split(h2, p, view, k, more='', width=3, full=False):
    """One feature as a card: its text and a view of the app. A full-width card puts them side by side, unless the view needs all the room."""
    name = getattr(view, '__name__', '')
    ui = f'<div class="bt-ui" data-acts="play" aria-hidden="true">{view() if callable(view) else view}</div>'
    text = f'<h2>{h2}</h2>{p}'
    if width == 6 and name not in SPLIT_OUT and not full:
        return f'<article class="bt-6 bt-s{" fl" if k % 2 else ""}"><div class="bt-tx">{text}{more}</div>{ui}</article>'
    return f'<article class="bt-{width}">{text}{ui}{more}</article>'


def tiles(rows_, views_, key):
    """The feature tour: three cards with a view at most, and the rest as short text cards. Each card is about another business."""
    assert len(rows_) == len(views_), (len(rows_), len(views_))
    top = list(zip(rows_, views_))[:3]
    if any(getattr(v, '__name__', '') in SPLIT_OUT for _, v in top[1:]):
        widths = [6] * len(top)  # calendars and month views need the full width
    else:
        widths = {1: (6,), 2: (3, 3), 3: (6, 3, 3)}[len(top)]
    out = []
    for k, ((r, v), w) in enumerate(zip(top, widths)):
        h2, p, more, _ = row_parts(r)
        cast.use(cast.four(key)[k + 1])
        out.append(split(h2, p, v, k, more, w))
    rest = ''.join(f'<li><span class="hl-i">{ico(i)}</span><h3>{h2}</h3>{p}{more}</li>' for h2, p, more, i in map(row_parts, rows_[len(top):]))
    return f'<section id="tour" class="ht v-tour" aria-label="Feature tour"><div class="wrap"><div class="bt">{"".join(out)}</div>{f"<ul class=hli>{rest}</ul>" if rest else ""}</div></section>'


# ---------- Page heroes: two views side by side, or one wide one ----------
def hero_views(*views):
    return f'<div class="v-hero dots{" one" if len(views) == 1 else ""}" data-acts="play" aria-hidden="true">{"".join(f'<div class="bt-ui">{v()}</div>' for v in views)}</div>'


HEROES = {
    '/brands-and-teams': (kit, approvals),
}
