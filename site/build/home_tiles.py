"""Small working views of the app, and the parts they are made of. views.py adds more and puts them on the pages, and
views.css draws them (classes start with u-). The business in each one comes from cast.py: call cast.use(page) first.

Labels, settings and statuses are the app's own: networks.ts (settings for each network), queue.ts (time sets),
CalendarView, Composer, ReviewBoard, InboxView, MediaView, BulkSheet, Charts and BioStats. Check those before changing one.
Status is a tag or an icon, never a colored dot. The AI that did the work shows its own logo.
"""
import html

import cast
from cast import b as biz, post


def ico(name):
    return f'<svg class="ico"><use href="#{name}"/></svg>'


def n(name):
    return f'<svg class="nl"><use href="#n-{name}"/></svg>'


def ns(names):
    return '<span class="u-ns">' + ''.join(n(x) for x in names.split()) + '</span>'


def pic(name, cls=''):
    d = 'photos' if name in ('cake', 'dog', 'pineapples', 'mic') else 'shots'
    return f'<img class="u-pic {cls}" src="/img/{d}/{name}.webp" alt="" width="96" height="96" loading="lazy" decoding="async">'


def face(name):
    return f'<img class="u-face" src="/img/faces/{name}.webp" alt="" width="28" height="28" loading="lazy" decoding="async">'


def tag(text, tone='n'):
    return f'<em class="u-tag t-{tone}">{text}</em>'


def seg(items, on):
    return '<span class="u-seg">' + ''.join(f'<i{" class=on" if x == on else ""}>{x}</i>' for x in items) + '</span>'


def pick(text, icon=''):
    return f'<span class="u-sel">{icon}{text}</span>'


def win(bar, body, cls=''):
    return f'<span class="u-win {cls}"><span class="u-bar">{bar}</span>{body}</span>'


PLAY = f'<u>{ico("i-play")}</u>'


# ---------- Content calendar ----------
def calendar():
    days = ['Mon 7', 'Tue 8', 'Wed 9', 'Thu 10', 'Fri 11', 'Sat 12', 'Sun 13']
    hours = ['9 AM', '12 PM', '4 PM']
    ev = [  # day, row, networks, time, post, status, with its picture
        (0, 0, 'instagram facebook', '9:00', 'tease', 'Published', 1), (0, 2, 'x threads', '4:30', 'why', 'Published', 0), (1, 1, 'tiktok', '12:15', 'how', 'Published', 1),
        (2, 0, 'linkedin', '9:30', 'chill', 'Scheduled', 0), (2, 2, 'youtube', '4:00', 'third', 'Scheduled', 1), (3, 1, 'instagram tiktok', '12:30', 'eve', 'In review', 1),
        (4, 0, 'facebook', '9:00', 'now', 'Draft', 0), (3, 2, 'pinterest', '4:15', 'season', 'Scheduled', 1), (5, 0, 'instagram', '10:00', 'promo', 'Draft', 1), (6, 1, 'bluesky mastodon', '12:00', 'fun', 'Draft', 0),
    ]
    tone = {'Published': 'g', 'Scheduled': 'y', 'In review': 'v', 'Draft': 'n'}
    head = '<span class="u-c0"></span>' + ''.join(f'<span class="u-cd{" now" if i == 2 else ""} d{i}">{d.split()[0]}<b>{d.split()[1]}</b></span>' for i, d in enumerate(days))
    cells = ''.join(f'<span class="u-ch" style="grid-row:{r + 2}">{h}</span>' + ''.join(f'<span class="u-cc d{d}" style="grid-row:{r + 2};grid-column:{d + 2}"></span>' for d in range(7)) for r, h in enumerate(hours))
    evs = ''.join(
        f'<span class="u-ev d{d}{" dr" if s == "Draft" else ""}" style="grid-column:{d + 2};grid-row:{r + 2}">{pic(post(k)[0]) if p else ""}'
        f'<span class="u-et">{ns(nets)}<small>{t}</small></span><b>{post(k)[1]}</b>{tag(s, tone[s])}</span>' for d, r, nets, t, k, s, p in ev)
    bar = (f'<b>Dec 7 to 13, 2026</b>{pick("Today")}<span class="u-sp"></span>{seg(["Day", "Week", "Month"], "Week")}<span class="u-btn">New post</span>')
    note = f'<span class="u-ai"><svg class="nl"><use href="#a-claude"/></svg><b>Claude</b>added 3 drafts to this week</span>'
    return win(bar, f'<span class="u-cal">{head}{cells}{evs}</span>{note}', 'u-wcal')


# ---------- Post everywhere at once ----------
def composer():
    c, P = biz(), biz()['post']
    ch = [('instagram', c['at']), ('facebook', c['name']), ('tiktok', c['at']), ('x', c['at']), ('threads', c['at']), ('linkedin-page', c['name'])]
    chips = ''.join(f'<i style="--i:{i}">{n(k)}{v}{ico("i-check")}</i>' for i, (k, v) in enumerate(ch))
    size = len(html.unescape(c['body']))
    count = ''.join(f'<span>{n(k)}<small>{size} / {m:,}</small></span>' for k, m in (('x', 280), ('threads', 500), ('instagram', 2200)))
    return win(f'<b>New post</b><span class="u-sp"></span>{pick("All socials", ico("i-layers"))}',
               f'<span class="u-chips">{chips}</span><span class="u-write"><span>{c["body"]}</span><span class="u-pics">{pic(P["promo"][0])}{pic(P["now"][0])}{pic(P["chill"][0])}<i>{ico("i-plus")}</i></span></span>'
               f'<span class="u-count">{count}</span>'
               f'<span class="u-foot">{pick("Mon, Dec 7, 9:00 AM", ico("i-calendar"))}<span class="u-sp"></span><span class="u-btn g u-q2">Add to queue</span><span class="u-btn u-tap">Schedule</span></span>')


# ---------- Made for each network ----------
def each():
    P = biz()['post']
    cards = [
        ('instagram', 'Instagram', f'<span class="k-v">{pic(P["now"][0])}{ico("i-play")}</span>', [('Format', 'Reel'), ('Reel cover', P['now'][0].rstrip('12') + '.jpg'), ('Trial Reel', 'Off'), ('First comment', '#' + biz()['at'])]),
        ('tiktok', 'TikTok', f'<span class="k-v">{pic(P["how"][0])}{ico("i-play")}</span>', [('How to post', 'Post it'), ('Who can watch', 'Everyone'), ('Allow comments', 'On'), ('Allow Duet', 'Off')]),
        ('youtube', 'YouTube', f'<span class="k-w">{pic(P["how"][0])}{ico("i-play")}</span>', [('Title', P['how'][1]), ('Visibility', 'Public'), ('Thumbnail', P['how'][0].rstrip('12') + '.jpg'), ('Notify subscribers', 'Yes')]),
        ('linkedin', 'LinkedIn', '<span class="k-pdf"><s></s><s></s><s></s></span>', [('PDF title', biz()['launch']), ('Who can see it', 'Anyone'), ('Resharing', 'On'), ('First comment', 'Ask us anything')]),
    ]
    return '<span class="u-each">' + ''.join(
        f'<span class="u-win"><span class="u-bar">{n(k)}<b>{t}</b><span class="u-sp"></span>{ico("i-check")}</span><span class="u-prev">{a}</span><span class="u-kv">'
        + ''.join(f'<span><small>{x}</small><i>{y}</i></span>' for x, y in f) + '</span></span>' for k, t, a, f in cards) + '</span>'


# ---------- Posting queue ----------
def queue():
    P = biz()['post']
    q = {(0, 0): ('tease', 'instagram'), (0, 1): ('chill', 'facebook'), (1, 0): ('how', 'tiktok'), (1, 1): ('why', 'pinterest'), (2, 0): ('eve', 'youtube'), (2, 1): ('promo', 'instagram'), (3, 0): ('now', 'threads')}
    cells = ''.join(f'<small class="u-qd">{d}</small>' for d in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri'))
    for r, t in enumerate(('8:30', '12:30')):
        for d in range(5):
            p = q.get((d, r))
            if p:
                cells += f'<span class="u-slot"><small>{t}</small>{pic(P[p[0]][0])}{n(p[1])}</span>'
            elif (d, r) == (3, 1):
                cells += f'<span class="u-slot open"><small>{t}</small><i>Open</i><span class="u-fill">{pic(P["fun"][0])}{n("instagram")}</span></span>'
            else:
                cells += f'<span class="u-slot open"><small>{t}</small><i>Open</i></span>'
    return win(seg(['Weekdays at 9', 'Morning and lunch', 'Your best times'], 'Morning and lunch'),
               f'<span class="u-q">{cells}</span><span class="u-next">{pic(P["fun"][0])}<span><b>{P["fun"][1]}</b><small>Next open time: Thu at 12:30 PM</small></span><span class="u-btn u-tap">Add to queue</span></span>')


# ---------- Roles and approvals ----------
def approvals():
    c = biz()
    p, t, _ = c['post']['promo']
    return win(f'{tag("In review", "v")}<small>Thu, Dec 10, 12:30 PM</small>',
                  f'<span class="u-post">{pic(p)}<span><b>{t}</b><small>{c["body"]}</small>{ns("instagram tiktok")}</span></span>'
                  f'<span class="u-say"><span>{face("tom")}<span><b>Tom</b><small>Can we say where to find us?</small></span>{tag("Changes asked", "r")}</span>'
                  f'<span>{face("ana")}<span><b>Ana</b><small>Added the address. Ready for you.</small></span></span></span>'
                  '<span class="u-foot"><span class="u-btn g">Reject</span><span class="u-btn u-tap">Approve</span></span>')


# ---------- Analytics ----------
def analytics():
    stats = ''.join(f'<span><small>{a}</small><b>{b}</b><em>{ico("i-arrow")}{c}</em></span>' for a, b, c in (('Reach', '24.8k', '18%'), ('Engagements', '1,141', '25%'), ('Engagement rate', '4.6%', '0.3 pts')))
    bars = ''.join(f'<i style="--i:{i};--h:{h}%"></i>' for i, h in enumerate((30, 42, 38, 55, 34, 24, 46, 52, 60, 48, 100, 58, 40, 36, 62, 70, 54, 78, 66, 44, 72)))
    heat = ''
    for d, row in zip(('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'), ('013421123210', '012322134310', '113432223321', '024542234421', '013432344431', '001234432210', '001123321100')):
        heat += f'<small>{d}</small>' + ''.join(f'<i class="h{c}"></i>' for c in row)
    return win(f'<b>Analytics</b><span class="u-sp"></span>{seg(["7 days", "30 days", "90 days"], "30 days")}',
               f'<span class="u-stats">{stats}</span><span class="u-charts"><span><small>Engagements by day</small><span class="u-bars">{bars}</span></span>'
               f'<span class="u-best"><small>Best: <b>Thu at 9 AM</b></small><span class="u-heat">{heat}</span></span></span>')


# ---------- Link in bio ----------
def bio():
    c, P = biz(), biz()['post']
    links = ''.join(f'<i>{ico(i)}{t}</i>' for i, t in zip(('i-link', 'i-play', 'i-mail'), c['links']))
    return (f'<span class="u-phone"><span class="u-hero">{pic(c["top"])}</span>{pic(c["me"], "me")}<b>{c["name"]}</b><small>{c["line"]}</small>{ns("instagram tiktok youtube facebook")}{links}'
            f'<span class="u-pics">{pic(P["how"][0])}{pic(P["promo"][0])}{pic(P["chill"][0])}</span></span>')


# ---------- Inbox ----------
def inbox():
    c = biz()
    th = [('maya', 'Maya Ruiz', 'instagram', c['qa'][0][0], '2m', 1), ('jon', 'Jon Park', 'facebook', c['cheer'], '8m', 0), ('rae', 'Rae Kim', 'youtube', c['qa'][2][0], '20m', 0), ('sam', 'Sam Cole', 'bluesky', c['praise'], '1h', 0)]
    left = ''.join(f'<span{" class=on" if o else ""}><span class="u-who">{face(f)}{n(x)}</span><span><b>{w}<small>{t}</small></b><small>{m}</small></span></span>' for f, w, x, m, t, o in th)
    return win(seg(['All', 'Comments', 'Mentions', 'Messages'], 'All') + f'<span class="u-sp"></span>{seg(["Open", "Done"], "Open")}',
               f'<span class="u-in"><span class="u-list">{left}</span><span class="u-conv"><span class="u-ref">{pic(post("now")[0])}<small>On your post</small><b>{post("now")[1]}</b></span>'
               f'<span class="u-who1">{face("maya")}<b>Maya Ruiz</b><small>2m</small></span><span class="u-b">{c["qa"][0][0]}</span><span class="u-sug"><small>{ico("i-spark")}Suggested reply</small>{c["qa"][0][1]}<span class="u-foot"><span class="u-btn g s">Edit</span><span class="u-btn s u-tap">Reply</span></span></span></span></span>')


# ---------- Media library ----------
def media():
    P = biz()['post']
    f = [(P['now'][0], 'jpg', '1.2 MB', ''), (P['how'][0], 'mp4', '48 MB', 'v'), (P['tease'][0], 'jpg', '2.1 MB', ''), ('', 'pdf', '3.4 MB', 'p'), (P['promo'][0], 'mp4', '96 MB', 'v'), (P['chill'][0], 'jpg', '1.8 MB', ''), (P['why'][0], 'jpg', '2.6 MB', ''), (P['fun'][0], 'jpg', '1.1 MB', '')]
    return win(f'<span class="u-find">{ico("i-search")}Search</span><span class="u-sp"></span>{seg(["All", "Pictures", "Videos", "PDFs"], "All")}',
               '<span class="u-media">' + ''.join(f'<span><span class="u-m">{pic(p) if p else ico("i-file")}{PLAY if k == "v" else ""}</span><b>{(p or "our-guide").rstrip("12")}.{t}</b><small>{s}</small></span>' for p, t, s, k in f) + '</span>')


# ---------- Bulk scheduling ----------
def bulk():
    P = biz()['post']
    r = [('Dec 14', '8:30', 'instagram facebook', P['tease'][1], 1), ('Dec 14', '12:30', 'tiktok', P['how'][1], 1), ('Dec 15', '8:30', 'linkedin', P['why'][1], 1),
         ('Dec 15', '12:30', 'x threads', P['eve'][1], 1), ('Dec 16', '8:30', 'instagram', 'A photo is missing', 0), ('Dec 16', '12:30', 'pinterest', P['chill'][1], 1)]
    return win(f'{ico("i-file")}<b>december.csv</b><small>31 posts</small><span class="u-sp"></span>{tag("1 with errors", "r")}',
               '<span class="u-tab"><span class="h"><small>Date</small><small>Time</small><small>Channels</small><small>Text</small><small>Status</small></span>'
               + ''.join(f'<span style="--i:{i}"><small>{d}</small><small>{t}</small>{ns(x)}<b>{w}</b>{tag("Ready", "g") if ok else tag("Add media", "r")}</span>' for i, (d, t, x, w, ok) in enumerate(r)) + '</span>'
               f'<span class="u-foot"><small>30 posts are ready to go</small><span class="u-sp"></span><span class="u-btn u-tap">Schedule 30 posts</span></span>')


