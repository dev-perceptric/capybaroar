"""The homepage's twelve feature tiles, each a small working view of the app. build_recook.py puts them on the page and
home-v3.css draws them (classes start with u-). One bakery, Leaf & Loaf, runs through all of them.

Labels, settings and statuses are the app's own: networks.ts (settings for each network), queue.ts (time sets),
CalendarView, Composer, ReviewBoard, InboxView, MediaView, BulkSheet, Charts and BioStats. Check those before changing one.
Status is a tag or an icon, never a colored dot. The AI that did the work shows its own logo.
"""
B = 'leafandloaf'


def ico(name):
    return f'<svg class="ico"><use href="#{name}"/></svg>'


def n(name):
    return f'<svg class="nl"><use href="#n-{name}"/></svg>'


def ns(names):
    return '<span class="u-ns">' + ''.join(n(x) for x in names.split()) + '</span>'


def pic(name, cls=''):
    d = 'photos' if name in ('cake', 'dog', 'pineapples', 'mic') else 'food'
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
    ev = [  # day, row, networks, time, text, status, picture
        (0, 0, 'instagram facebook', '9:00', 'Rye is back on the shelf', 'Published', 'shelf'),
        (0, 2, 'x threads', '4:30', 'What should we bake next?', 'Published', ''),
        (1, 1, 'tiktok', '12:15', 'How we shape a loaf', 'Published', 'shape'),
        (2, 0, 'linkedin', '9:30', 'We are hiring two bakers', 'Scheduled', ''),
        (2, 2, 'youtube', '4:00', 'A morning at the oven', 'Scheduled', 'rack'),
        (3, 1, 'instagram tiktok', '12:30', 'Weekend croissants', 'In review', 'croissant'),
        (4, 0, 'facebook', '9:00', 'Order by Friday noon', 'Draft', ''),
        (3, 2, 'pinterest', '4:15', 'Sourdough in six steps', 'Scheduled', 'loaf'),
        (5, 0, 'instagram', '10:00', 'Coffee and a slice', 'Draft', 'coffee'),
        (6, 1, 'bluesky mastodon', '12:00', 'Sunday baking tips', 'Draft', ''),
    ]
    tone = {'Published': 'g', 'Scheduled': 'y', 'In review': 'v', 'Draft': 'n'}
    head = '<span class="u-c0"></span>' + ''.join(f'<span class="u-cd{" now" if i == 2 else ""} d{i}">{d.split()[0]}<b>{d.split()[1]}</b></span>' for i, d in enumerate(days))
    cells = ''.join(f'<span class="u-ch" style="grid-row:{r + 2}">{h}</span>' + ''.join(f'<span class="u-cc d{d}" style="grid-row:{r + 2};grid-column:{d + 2}"></span>' for d in range(7)) for r, h in enumerate(hours))
    evs = ''.join(
        f'<span class="u-ev d{d}{" dr" if s == "Draft" else ""}{" mv" if d == 3 and r == 2 else ""}" style="grid-column:{d + 2};grid-row:{r + 2}">{pic(p) if p else ""}'
        f'<span class="u-et">{ns(nets)}<small>{t}</small></span><b>{x}</b>{tag(s, tone[s])}</span>' for d, r, nets, t, x, s, p in ev)
    bar = (f'<b>Dec 7 to 13, 2026</b>{pick("Today")}<span class="u-sp"></span>{pick("All channels")}{pick("All campaigns")}{seg(["Day", "Week", "Month", "List"], "Week")}<span class="u-btn">New post</span>')
    note = f'<span class="u-ai"><svg class="nl"><use href="#a-claude"/></svg><b>Claude</b>added 3 drafts to this week</span>'
    return win(bar, f'<span class="u-cal">{head}{cells}{evs}</span>{note}', 'u-wcal')


# ---------- Post everywhere at once ----------
POST = "Rye is back! We bake it slow, with a two-day starter and local flour. Come early, because the first batch tends to go by ten."


def composer():
    ch = [('instagram', B), ('facebook', 'Leaf &amp; Loaf'), ('tiktok', B), ('x', B), ('threads', B), ('linkedin-page', 'Leaf &amp; Loaf'), ('bluesky', B), ('mastodon', B)]
    chips = ''.join(f'<i style="--i:{i}">{n(k)}{v}{ico("i-check")}</i>' for i, (k, v) in enumerate(ch))
    count = ''.join(f'<span>{n(k)}<small>{len(POST)} / {m:,}</small></span>' for k, m in (('x', 280), ('bluesky', 300), ('threads', 500), ('instagram', 2200)))
    return win(f'<b>New post</b><span class="u-sp"></span>{pick("All socials", ico("i-layers"))}',
               f'<span class="u-chips">{chips}</span><span class="u-write"><span>{POST}</span><span class="u-pics">{pic("shelf")}{pic("loaf")}{pic("rack")}<i>{ico("i-plus")}</i></span></span>'
               f'<span class="u-count">{count}</span>'
               f'<span class="u-foot">{pick("Mon, Dec 7, 9:00 AM", ico("i-calendar"))}<span class="u-sp"></span><span class="u-btn g u-q2">Add to queue</span><span class="u-btn">Schedule</span></span>')


# ---------- Every kind of post ----------
def kinds():
    play = ico('i-play')
    art = [
        ('Reels', 'instagram facebook', f'<span class="k-v">{pic("croissant")}{play}</span>'),
        ('Stories', 'instagram facebook', f'<span class="k-v k-st">{pic("coffee")}<s></s></span>'),
        ('TikToks', 'tiktok', f'<span class="k-v">{pic("shape")}{play}</span>'),
        ('Shorts', 'youtube', f'<span class="k-v">{pic("rack")}{play}</span>'),
        ('Carousels', 'instagram linkedin', f'<span class="k-car">{pic("loaf")}{pic("shelf")}{pic("croissant")}</span>'),
        ('Threads', 'x threads bluesky mastodon', '<span class="k-th"><s></s><s></s><s></s></span>'),
        ('Polls', 'x', '<span class="k-poll"><s style="--w:72%">Rye</s><s style="--w:28%">Spelt</s></span>'),
        ('PDFs', 'linkedin linkedin-page', '<span class="k-pdf"><s></s><s></s><s></s></span>'),
        ('Pins', 'pinterest', f'<span class="k-pin">{pic("cake")}</span>'),
    ]
    return '<span class="u-kinds">' + ''.join(f'<span style="--i:{i}"><span class="k-a">{a}</span><b>{t}</b>{ns(x)}</span>' for i, (t, x, a) in enumerate(art)) + '</span>'


# ---------- Made for each network ----------
def each():
    cards = [
        ('instagram', 'Instagram', f'<span class="k-v">{pic("croissant")}{ico("i-play")}</span>', [('Format', 'Reel'), ('Reel cover', 'croissant.jpg'), ('Trial Reel', 'Off'), ('First comment', '#croissant')]),
        ('tiktok', 'TikTok', f'<span class="k-v">{pic("shape")}{ico("i-play")}</span>', [('How to post', 'Post it'), ('Who can watch', 'Everyone'), ('Allow comments', 'On'), ('Allow Duet', 'Off')]),
        ('youtube', 'YouTube', f'<span class="k-w">{pic("rack")}{ico("i-play")}</span>', [('Title', 'A morning at the oven'), ('Visibility', 'Public'), ('Thumbnail', 'oven.jpg'), ('Notify subscribers', 'Yes')]),
        ('linkedin', 'LinkedIn', '<span class="k-pdf"><s></s><s></s><s></s></span>', [('PDF title', 'Our bread guide'), ('Who can see it', 'Anyone'), ('Resharing', 'On'), ('First comment', 'Ask us anything')]),
    ]
    return '<span class="u-each">' + ''.join(
        f'<span class="u-win"><span class="u-bar">{n(k)}<b>{t}</b><span class="u-sp"></span>{ico("i-check")}</span><span class="u-prev">{a}</span><span class="u-kv">'
        + ''.join(f'<span><small>{x}</small><i>{y}</i></span>' for x, y in f) + '</span></span>' for k, t, a, f in cards) + '</span>'


# ---------- Posting queue ----------
def queue():
    q = {(0, 0): ('shelf', 'instagram'), (0, 1): ('coffee', 'facebook'), (1, 0): ('shape', 'tiktok'), (1, 1): ('loaf', 'pinterest'), (2, 0): ('rack', 'youtube'), (2, 1): ('cake', 'instagram'), (3, 0): ('croissant', 'threads')}
    cells = ''.join(f'<small class="u-qd">{d}</small>' for d in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri'))
    for r, t in enumerate(('8:30', '12:30')):
        for d in range(5):
            p = q.get((d, r))
            if p:
                cells += f'<span class="u-slot"><small>{t}</small>{pic(p[0])}{n(p[1])}</span>'
            elif (d, r) == (3, 1):
                cells += f'<span class="u-slot open"><small>{t}</small><i>Open</i><span class="u-fill">{pic("dog")}{n("instagram")}</span></span>'
            else:
                cells += f'<span class="u-slot open"><small>{t}</small><i>Open</i></span>'
    return win(seg(['Weekdays at 9', 'Morning and lunch', 'Your best times'], 'Morning and lunch'),
               f'<span class="u-q">{cells}</span><span class="u-next">{pic("dog")}<span><b>Dogs of the bakery</b><small>Next open time: Thu at 12:30 PM</small></span><span class="u-btn">Add to queue</span></span>')


# ---------- Roles and approvals ----------
def approvals():
    team = ''.join(f'<span>{face(f)}<b>{w}</b><small>{r}</small></span>' for f, w, r in (('maya', 'Maya', 'Owner'), ('jon', 'Jon', 'Admin'), ('ana', 'Ana', 'Editor'), ('tom', 'Tom', 'Client')))
    return ('<span class="u-two">'
            + win(f'{tag("In review", "v")}<small>Thu, Dec 10, 12:30 PM</small>',
                  f'<span class="u-post">{pic("croissant")}<span><b>Weekend croissants</b><small>We are baking two extra trays this Saturday. Butter first, then almond.</small>{ns("instagram tiktok")}</span></span>'
                  f'<span class="u-say"><span>{face("tom")}<span><b>Tom</b><small>Can we say what time you open?</small></span>{tag("Changes asked", "r")}</span>'
                  f'<span>{face("ana")}<span><b>Ana</b><small>Added &ldquo;from 7 AM&rdquo;. Ready for you.</small></span></span></span>'
                  '<span class="u-foot"><span class="u-btn g">Reject</span><span class="u-btn u-tap">Approve</span></span>')
            + f'<span class="u-win u-team"><span class="u-bar"><b>Team</b></span>{team}<span class="u-link">{ico("i-link")}<b>Review link</b><small>Tom needs no account</small></span></span></span>')


# ---------- Analytics ----------
def analytics():
    stats = ''.join(f'<span><small>{a}</small><b>{b}</b><em>{ico("i-arrow")}{c}</em></span>' for a, b, c in (('Posts out', '42', '12%'), ('Reach', '24.8k', '18%'), ('Engagements', '1,141', '25%'), ('Engagement rate', '4.6%', '0.3 pts')))
    bars = ''.join(f'<i style="--i:{i};--h:{h}%"></i>' for i, h in enumerate((30, 42, 38, 55, 34, 24, 46, 52, 60, 48, 100, 58, 40, 36, 62, 70, 54, 78, 66, 44, 72)))
    heat = ''
    for d, row in zip(('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'), ('013421123210', '012322134310', '113432223321', '024542234421', '013432344431', '001234432210', '001123321100')):
        heat += f'<small>{d}</small>' + ''.join(f'<i class="h{c}"></i>' for c in row)
    top = ''.join(f'<span>{pic(p)}<b>{t}</b>{n(x)}<small>{e}</small></span>' for p, t, x, e in (('croissant', 'Weekend croissants', 'instagram', '312 engagements'), ('shape', 'How we shape a loaf', 'tiktok', '268 engagements')))
    return win(f'<b>Analytics</b><span class="u-sp"></span>{pick("All channels")}{seg(["7 days", "30 days", "90 days"], "30 days")}',
               f'<span class="u-stats">{stats}</span><span class="u-charts"><span><small>Engagements by day</small><span class="u-bars">{bars}</span></span>'
               f'<span class="u-best"><small>Best: <b>Thu at 9 AM</b></small><span class="u-heat">{heat}</span></span></span><span class="u-top">{top}</span>')


# ---------- Link in bio ----------
def bio():
    links = ''.join(f'<i>{ico(i)}{t}</i>' for i, t in (('i-calendar', 'Order for the weekend'), ('i-play', 'Watch us bake'), ('i-mail', 'Ask about catering')))
    return (f'<span class="u-phone"><span class="u-hero">{pic("shelf")}</span>{pic("loaf", "me")}<b>Leaf &amp; Loaf</b><small>Slow bread, baked at dawn</small>{ns("instagram tiktok youtube facebook")}{links}'
            f'<span class="u-pics">{pic("croissant")}{pic("coffee")}{pic("rack")}</span></span>'
            '<span class="u-stats three"><span><small>Views</small><b>1,284</b></span><span><small>Clicks</small><b>398</b></span><span><small>Click rate</small><b>31%</b></span></span>')


# ---------- Know what went out ----------
def log():
    rows = [
        ('shelf', 'Rye is back on the shelf', 'instagram', 'Mon, 9:00 AM', tag('Published', 'g'), ''),
        ('shelf', 'Rye is back on the shelf', 'facebook', 'Mon, 9:00 AM', tag('Published', 'g'), ''),
        ('coffee', 'What should we bake next?', 'x', 'Mon, 4:30 PM', '<em class="u-tag u-re"><i class="t-y">Trying again</i><i class="t-g">Published</i></em>', 'X was busy, so it went again'),
        ('shape', 'How we shape a loaf', 'tiktok', 'Tue, 12:15 PM', tag('Published', 'g'), ''),
        ('rack', 'We are hiring two bakers', 'linkedin', 'Wed, 9:30 AM', tag('Failed', 'r') + '<span class="u-btn g s">Retry</span>', 'Sign in to LinkedIn again'),
    ]
    return win(f'<b>This week</b><span class="u-sp"></span><small>5 posts</small>', '<span class="u-log">' + ''.join(
        f'<span>{pic(p)}<span><b>{t}</b><small>{n(x)}{w}{" &middot; " + y if y else ""}</small></span>{s}</span>' for p, t, x, w, s, y in rows) + '</span>')


# ---------- Inbox ----------
def inbox():
    th = [('maya', 'Maya Ruiz', 'instagram', 'Do you deliver on Sundays?', '2m', 1), ('jon', 'Jon Park', 'facebook', 'Booked for Friday, thanks!', '8m', 0), ('rae', 'Rae Kim', 'youtube', 'What flour is that?', '20m', 0), ('sam', 'Sam Cole', 'bluesky', 'Best rye in town.', '1h', 0), ('leaf', 'Bo Lind', 'threads', 'Rye, every time.', '2h', 0)]
    left = ''.join(f'<span{" class=on" if o else ""}><span class="u-who">{face(f)}{n(x)}</span><span><b>{w}<small>{t}</small></b><small>{m}</small></span></span>' for f, w, x, m, t, o in th)
    return win(seg(['All', 'Comments', 'Mentions', 'Messages'], 'All') + f'<span class="u-sp"></span>{seg(["Open", "Done"], "Open")}',
               f'<span class="u-in"><span class="u-list">{left}</span><span class="u-conv"><span class="u-ref">{pic("shelf")}<small>On your post</small><b>Rye is back on the shelf</b></span>'
               f'<span class="u-who1">{face("maya")}<b>Maya Ruiz</b><small>2m</small></span><span class="u-b">Do you deliver on Sundays? I&rsquo;d love two rye loaves for brunch.</span><span class="u-sug"><small>{ico("i-spark")}Suggested reply</small>We do! Sundays from 8 to noon, and it&rsquo;s free over $20.<span class="u-foot"><span class="u-btn g s">Edit</span><span class="u-btn s">Reply</span></span></span></span></span>')


# ---------- Media library ----------
def media():
    f = [('shelf', 'shelf.jpg', '1.2 MB', ''), ('shape', 'shaping.mp4', '48 MB', 'v'), ('croissant', 'croissant.jpg', '2.1 MB', ''), ('', 'bread-guide.pdf', '3.4 MB', 'p'),
         ('rack', 'oven.mp4', '96 MB', 'v'), ('coffee', 'coffee.jpg', '1.8 MB', ''), ('loaf', 'sourdough.jpg', '2.6 MB', ''), ('dog', 'shop-dog.jpg', '1.1 MB', '')]
    return win(f'<span class="u-find">{ico("i-search")}Search</span><span class="u-sp"></span>{seg(["All", "Pictures", "Videos", "PDFs"], "All")}',
               '<span class="u-media">' + ''.join(f'<span><span class="u-m">{pic(p) if p else ico("i-file")}{PLAY if k == "v" else ""}</span><b>{t}</b><small>{s}</small></span>' for p, t, s, k in f) + '</span>')


# ---------- Bulk scheduling ----------
def bulk():
    r = [('Dec 14', '8:30', 'instagram facebook', 'Cinnamon buns are back', 1), ('Dec 14', '12:30', 'tiktok', 'Watch the glaze go on', 1), ('Dec 15', '8:30', 'linkedin', 'How we picked our mill', 1),
         ('Dec 15', '12:30', 'x threads', 'Rye or spelt this week?', 1), ('Dec 16', '8:30', 'instagram', 'A photo is missing', 0), ('Dec 16', '12:30', 'pinterest', 'Three ways to store bread', 1)]
    return win(f'{ico("i-file")}<b>december.csv</b><small>31 posts</small><span class="u-sp"></span>{tag("1 with errors", "r")}',
               '<span class="u-tab"><span class="h"><small>Date</small><small>Time</small><small>Channels</small><small>Text</small><small>Status</small></span>'
               + ''.join(f'<span style="--i:{i}"><small>{d}</small><small>{t}</small>{ns(x)}<b>{w}</b>{tag("Ready", "g") if ok else tag("Add media", "r")}</span>' for i, (d, t, x, w, ok) in enumerate(r)) + '</span>'
               f'<span class="u-foot"><small>30 posts are ready to go</small><span class="u-sp"></span><span class="u-btn">Schedule 30 posts</span></span>')


# width in sixths, link, heading, line, view, three facts
TILES = [
    (6, '/social-media-calendar', 'Content calendar', "See every post for the week in one place, with its picture, networks and status. If plans change, drag a post to a new time.", calendar(),
     ('Day, week, month and list views', 'Filter by channel or campaign', 'Drafts from you, your team or your AI')),
    (3, '/social-media-scheduler', 'Post everywhere at once', 'Write one post and pick your channels. You can see how it fits each network as you type.', composer(),
     ('Save channels as a group', 'Post now, schedule or queue', 'A character count for each network')),
    (3, '/social-media-scheduler', 'Every kind of post', 'From Reels to polls and PDFs, so you rarely need to open another app.', kinds(),
     ('Up to 25 posts in a thread', 'Polls with 2 to 4 options', 'First comments go out with the post')),
    (6, '/social-media-scheduler', 'Made for each network', 'Every network has its own settings. Change them for one, and the others stay as they are.', each(),
     ('Reel covers and video thumbnails', "TikTok's privacy choices", 'Titles, boards, tags and more')),
    (3, '/posting-queue', 'Posting queue', 'Pick your posting times once. After that, each new post takes the next open one.', queue(),
     ('Ready-made sets of times', 'Works with RSS feeds', 'Repeat your evergreen posts')),
    (3, '/post-approval', 'Roles and approvals', 'Clients check posts from a link, with no account to make. Approvals come with Pro and Agency.', approvals(),
     ('Four roles for your team', 'Notes on every change', 'A review link for each client')),
    (4, '/social-media-analytics', 'Analytics', 'See what your posts did, which ones people liked most and the best time to post next.', analytics(),
     ('7, 30 or 90 days', 'Best times from your own results', 'Reports for clients on Pro and Agency')),
    (2, '/link-in-bio', 'Link in bio', 'One page for your shop, your videos and your latest posts.', bio(),
     ('Your newest posts show up by themselves', 'See views and clicks')),
    (3, '/social-media-scheduler', 'Know what went out', "See what was published, what failed and why. If a network has a bad moment, we try again for you.", log(),
     ('Plain reasons when a post fails', 'Retry in one click', 'Nothing goes out twice')),
    (3, '/social-media-inbox', 'Inbox', 'Answer comments, mentions and messages from one list, with a suggested reply when you want a head start.', inbox(),
     ("See the post they're talking about", 'Mark a conversation as done')),
    (3, '/media-library', 'Media library', 'Keep your photos, videos and PDFs together, ready for any post.', media(),
     ('Search and filter your files', 'iPhone photos are converted for you')),
    (3, '/bulk-scheduling', 'Bulk scheduling', 'Bring up to 500 posts in one file. We check every row, so you can fix mistakes before anything saves.', bulk(),
     ('Import from Buffer or Hootsuite', 'Or drop in a stack of photos and videos')),
]


def html():
    return ''.join(
        f'\n<a class="bt-{w}" href="{href}"><h3>{t}</h3><p>{d}</p><span class="bt-ui" aria-hidden="true">{ui}</span><span class="bt-f">'
        + ''.join(f'<span>{ico("i-check")}{f}</span>' for f in facts) + '</span></a>' for w, href, t, d, ui, facts in TILES)
