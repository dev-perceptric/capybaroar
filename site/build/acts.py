"""The moving part of the site: someone asks an AI for something, and it happens in Capybaroar beside the chat.

- stage(...): one or more scenes with the chat on the left and Capybaroar on the right. The homepage, the feature pages, the network
  pages and the AI app pages open with one (HEROES says which). Each scene is about another business from cast.py.
- cards(), how() and shots(): the homepage's cards, its three steps, and the strip of posts.
- wall(...): rows of logos that drift by.

A scene is written in its finished state, so it reads the same without JavaScript or with motion turned off. public/acts.js hides the
parts and brings them back in order: data-at="900" shows a part after 900 ms, data-type types its text, and data-do changes its state
(Draft to Scheduled). Keep a scene to one request, three steps and one result. data-acts="once" plays a small scene the first time it's
seen, and data-acts="play" does the same for a view from views.py, which needs no times: acts.js brings its parts in one by one.
The look is in public/acts.css.

Only show things an AI app can do (src/lib/api/mcp.ts). AI apps can't use YouTube, so it never appears here. No credit costs.
Running cost: static files only, nothing added to the bill at Beta or Growth."""
import cast
import home_tiles as T
from cast import b as biz, post

V = '4'  # bump when acts.css or acts.js change
CSS = f'<link rel="stylesheet" href="/acts.css?v={V}">'
JS = f'<script src="/acts.js?v={V}" defer></script>\n'
ico, net, ns, pic, face = T.ico, T.n, T.ns, T.pic, T.face
CAPY = '<img src="/icon.svg" alt="" width="18" height="18">'
APPS = {'chatgpt': ('ChatGPT', '<svg><use href="#a-chatgpt"/></svg>'), 'claude': ('Claude', '<svg><use href="#a-claude"/></svg>'), 'agent': ('Agent', CAPY)}
CURSOR = '<svg class="ac-cur" data-at="{at}" viewBox="0 0 24 24"><path d="M5 3l14 7.2-6.3 1.6L9.9 18 5 3z"/></svg>'
DAY = {'Thursday': 'Thu, 12:30 PM', 'Friday': 'Fri, 9:00 AM'}


def swap(a, b, at):
    """A label that changes: Draft, then Scheduled."""
    return f'<em class="ac-sw" data-do="{at}"><i>{a}</i><i>{b}</i></em>'


def chat(app, ask, steps, say, end):
    """The conversation. app: a key of APPS, or (name, logo). The three steps line up with what lands on the right."""
    name, logo = APPS[app] if isinstance(app, str) else app
    li = ''.join(f'<li data-at="{t}">{ico("i-check")}{s}</li>' for s, t in zip(steps, (2900, 3700, 4500)))
    return f'''<div class="ac-w ac-chat"><p class="ac-bar"><span class="ac-lg">{logo}</span><b>{name}</b></p>
<div class="ac-log"><p class="ac-me" data-at="1900">{ask}</p><p class="ac-use" data-at="2350">{CAPY}Using Capybaroar</p><ul>{li}</ul><p class="ac-say" data-at="{end}">{say}</p></div>
<p class="ac-in"><span data-type="250">{ask}</span><b>{ico("i-send")}</b></p></div>'''


def app(title, right, body, cls=''):
    return f'<div class="ac-w ac-app {cls}"><p class="ac-bar">{CAPY}<b>{title}</b><span>{right}</span></p>{body}</div>'


WEEK = [('Mon', 'tease', 'instagram facebook'), ('Tue', 'how', 'tiktok'), ('Wed', 'why', 'linkedin'), ('Thu', 'eve', 'x threads'), ('Fri', 'now', 'instagram pinterest')]


def week(who='claude', ask='', say='Your week is scheduled, at your best times.', steps=('Checked your best times', 'Wrote 5 posts in your voice', 'Scheduled them for you'), approve=False):
    """approve: only /post-approval shows someone approving the posts."""
    days = ''.join(f'<li><small>{d}</small><span class="ac-post" data-at="{3500 + k * 260}">{pic(post(p)[0])}<b>{post(p)[1]}</b><span>{ns(n)}</span></span></li>' for k, (d, p, n) in enumerate(WEEK))
    foot = '<p class="ac-foot"><span class="ac-fill" data-at="4900"><span>5 posts scheduled</span></span></p>' if not approve else f'<p class="ac-foot"><span class="ac-fill" data-at="4900"><span>{swap("5 posts ready for you", "5 posts scheduled", 7100)}</span><b class="btn sm" data-do="7000">{swap("Approve all", "Approved", 7100)}</b></span>{CURSOR.format(at=6300)}</p>'
    return chat(who, ask or biz()['ask'], steps, say, 5400) + app('Your calendar', 'This week', f'<ul class="ac-days">{days}</ul>{foot}')


def picture(who='chatgpt'):
    ask, p, a, b, logo, engine = biz()['art']
    day = 'Friday' if 'Friday' in ask else 'Thursday'
    body = f'''<div class="ac-made"><span class="ac-art" data-do="3700">{pic(p)}<em data-at="2900"><img src="/img/models/{logo}.svg" alt="" width="18" height="18">{engine}</em></span>
<div data-at="4500"><p><b>{a}</b> {b}</p><p>{ns("instagram threads x")}<span>{DAY[day]}</span></p></div></div>'''
    return chat(who, ask, (f'Picked {engine}', 'Made your picture', f'Added it to {day}'), f'It&rsquo;s in {day}&rsquo;s post. Want to see another one?', 5400) + app(f'{day}&rsquo;s post', swap('No picture yet', 'Picture added', 4500), body)


def reply(who='claude'):
    ask, say = biz()['reply']
    rows = [(f, w, n, *qa) for (f, w, n), qa in zip((('maya', 'Maya Ruiz', 'instagram'), ('jon', 'Jon Park', 'facebook'), ('ana', 'Ana Kim', 'threads')), biz()['qa'])]
    li = ''.join(f'<li>{face(f)}<div><p><b>{who_}</b>{net(n)}{swap("New", "Answered", 4500 + k * 250)}</p><p>{q}</p><p class="ac-re" data-at="{3600 + k * 380}">{a}</p></div></li>' for k, (f, who_, n, q, a) in enumerate(rows))
    return chat(who, ask, ('Found 3 questions', 'Wrote an answer to each', 'Sent them'), say, 5500) + app('Inbox', 'Comments', f'<ul class="ac-inbox">{li}</ul>')


def results(who='chatgpt'):
    bars = ''.join(f'<i style="--h:{h}%;--i:{k}"></i>' for k, h in enumerate((34, 46, 40, 58, 50, 66, 54, 72, 62, 100, 78, 84)))
    body = f'''<div class="ac-res"><p data-at="2900"><b>48.2k</b><em>{ico("i-arrow")}18%</em><small>people reached</small></p><div class="ac-bars" data-do="3300">{bars}</div>
<p class="ac-best" data-at="4500">{pic(post("how")[0])}<span><small>Your best post</small><b>{post("how")[1]}</b></span>{net("tiktok")}</p></div>'''
    return chat(who, 'How did we do this month? What should we post more of?', ('Read your last 30 days', 'Compared every network', 'Found what worked'), 'Reach is up 18%, and video did best. I&rsquo;d plan two more for next week.', 5400) + app('Results', 'Last 30 days', body)


def one_post(name, art, who='chatgpt', thing='photo'):
    """A network page: one request, and the post as that network shows it."""
    return chat(who, f'Post this {thing} to {name} on Friday at 9.', (f'Wrote it for {name}', 'Checked it fits', 'Set it for Friday, 9 AM'), 'It&rsquo;s on your calendar. You can still change it.', 5400) + app(
        f'{name} post', swap('Draft', 'Scheduled', 4500), f'<div class="ac-one" data-at="3300">{art}</div>')


SCENES = {'week': ('Plan a week', week), 'picture': ('Make a picture', picture), 'reply': ('Reply to comments', reply), 'results': ('See your results', results)}


def stage(*scenes, cls=''):
    """scenes: (tab label, html). More than one gets tabs. They play in turn, with a button to pause."""
    many = len(scenes) > 1
    tabs = ''.join(f'<button type="button" aria-pressed="{"false" if i else "true"}">{t}</button>' for i, (t, _) in enumerate(scenes))
    bar = f'<div class="ac-tabs" role="group" aria-label="Pick something to ask" hidden>{tabs}</div>' if many else ''
    body = ''.join(f'<div class="ac-s{"" if i == 0 else " ac-off"}">{h}</div>' for i, (_, h) in enumerate(scenes))
    return f'<div class="wrap"><div class="ac {cls}" data-acts>{bar}{pause("the demo")}<div class="ac-all" aria-hidden="true">{body}</div></div></div>'


def pause(what):
    return f'<button type="button" class="ac-pause" data-what="{what}" aria-label="Pause {what}" aria-pressed="false" hidden><svg class="ico" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>{ico("i-play")}</button>'


def everything(who=None, dev=False, key='stride', one=False):
    """All four scenes, each with another business. key: the page (cast.PAGES) or the business to start with. who: the same AI app in
    each scene, as (name, logo). one: stay with that business in every scene (the industry pages)."""
    kw = {'who': who} if who else {}
    first = dict(kw, ask='Read CHANGELOG.md, then plan and schedule our launch week.', say='Your launch week is scheduled.', steps=('Read your changelog', 'Wrote 5 posts', 'Scheduled them for you')) if dev else kw
    out = []
    for b, (k, (t, f)) in zip([key] * 4 if one else cast.four(key), SCENES.items()):
        cast.use(b)
        out.append((t, f(**(first if k == 'week' else kw))))
    return stage(*out, cls='ac-dev' if dev else '')


# The page and the scene it opens with
HEROES = {
    '/social-media-scheduler': lambda: week(),
    '/social-media-calendar': lambda: week('chatgpt', 'Fill and schedule next week. Mix the menu and behind the scenes.', 'Next week is full, and every post is scheduled.'),
    '/posting-queue': lambda: week('claude', 'Fill my queue for next week.', 'Your queue is full for next week.', ('Found your open times', 'Wrote 5 posts in your voice', 'Filled every slot')),
    '/bulk-scheduling': lambda: week('chatgpt', 'Turn our newsletter into a week of posts and schedule them.', 'That&rsquo;s five posts from one newsletter, all scheduled.', ('Read your newsletter', 'Wrote 5 posts', 'Added them all at once')),
    '/social-media-automation': lambda: week('claude', 'Run our five best posts again next week.', 'Your best five go out again next week.', ('Found your best posts', 'Freshened up the words', 'Picked new times')),
    '/post-approval': lambda: week('claude', 'Get next week ready for me to approve.', 'Five posts are waiting for your yes.', ('Checked your best times', 'Wrote 5 posts in your voice', 'Put them on your calendar'), True),
    '/social-media-inbox': lambda: reply(),
    '/social-media-analytics': lambda: results(),
    '/client-reports': lambda: results('claude'),
    '/ai-studio': lambda: picture(),
    '/media-library': lambda: picture(),
}


def hero_for(slug):
    if slug == '/ai-social-media-agent':
        return everything('agent', key=slug)
    if slug == '/link-in-bio':
        return phones()
    if slug in HEROES:
        cast.use(slug)
        return stage(('', HEROES[slug]()))
    return None


def phones():
    """Link in bio: three businesses' pages, side by side."""
    out = ''
    for k in ('fern', 'sideb', 'drift'):
        cast.use(k)
        out += T.bio()
    return f'<div class="wrap"><div class="ac ac-phones bt-ui" data-acts="play" aria-hidden="true">{out}</div></div>'


def engines():
    """/creative-engines: three pictures from three engines."""
    out = []
    for k, t in (('ramen', 'Food'), ('stride', 'Products'), ('sideb', 'Music')):
        cast.use(k)
        out.append((t, picture('chatgpt')))
    return stage(*out)


# ---------- The homepage ----------
def box(b, cls=''):
    return f'<div class="ac-c {cls}" data-acts="once" data-clear aria-hidden="true"><canvas class="px-field" data-kind="pan"></canvas><div class="ac-s">{b}</div></div>'


def cards():
    three = [('instagram', 'ramen', 'It&rsquo;s back. Spicy miso, from 5 tonight.'), ('linkedin', 'kitchen', 'We changed one recipe 41 times. Here&rsquo;s why.'), ('x', 'drinks', 'Spicy miso. Tonight. 5 PM.')]
    posts = ''.join(f'<li data-at="{900 + k * 350}">{pic(p)}<span>{net(n)}{t}</span></li>' for k, (n, p, t) in enumerate(three))
    float_ = ''.join(f'<i data-at="{200 + k * 140}"><img src="/img/models/{m}.svg" alt="" width="24" height="24" loading="lazy"></i>' for k, m in enumerate(('nano-banana', 'flux', 'kling', 'veo', 'ideogram', 'seedance', 'elevenlabs')))
    heat = (1, 2, 1, 0, 1, 2, 3, 2, 1, 1, 1, 2, 2, 1, 0, 2, 4, 3, 1, 1, 1, 3, 2, 2, 1)
    cells = ''.join(f'<i class="h{h}"></i>' for h in heat)
    band = biz('sideb')
    links = ''.join(f'<li data-at="{500 + k * 250}">{t}</li>' for k, t in enumerate(band['links']))
    p, title, _ = biz('fern')['post']['promo']
    items = [
        (4, '/social-media-scheduler', 'Posts that fit each network', 'Share one idea, and you&rsquo;ll get a version written for each place you post.', f'<p class="ac-me" data-at="200">Tell everyone the spicy miso is back.</p><ul class="ac-three">{posts}</ul>'),
        (2, '/creative-engines', 'Pictures and videos for your posts', 'Describe what you&rsquo;d like, and AI tools such as Nano Banana, FLUX, Kling and Veo can make it.', f'<span class="hj-logos">{float_}</span>'),
        (2, '/posting-queue', 'Good times to post', 'Capybaroar suggests times based on how your past posts did.', f'<div class="ac-heat"><p>{"".join(f"<small>{d}</small>" for d in ("Mon", "Tue", "Wed", "Thu", "Fri"))}</p><div data-do="600">{cells}</div><b data-at="1300">{ico("i-clock")}Tue, 12 PM</b></div>'),
        (2, '/social-media-scheduler', 'Posts that go out on time', 'Once a post is scheduled, Capybaroar publishes it for you, even when you&rsquo;re offline.', f'<div class="ac-ok" >{pic(p)}<b>{title}</b><small>{ns("instagram tiktok")}Sat, 8:30 AM</small><p><b class="btn sm" data-do="1500">{swap("Scheduled", "Posted", 1600)}</b></p></div>'),
        (2, '/link-in-bio', 'One link for your bio', 'Your shop, videos and latest posts sit together on one page, so people can find them easily.', f'<div class="ac-bio">{pic(band["me"])}<b>{band["name"]}</b><ul>{links}</ul></div>'),
    ]
    return '<div class="bt ac-cards">' + ''.join(f'<a class="bt-{w}" href="{u}"><h3>{t}</h3><p>{d}</p>{box(b)}</a>' for w, u, t, d, b in items) + '</div>'


def how():
    """The three steps, each one acted out."""
    nets = ('instagram', 'tiktok', 'facebook', 'linkedin', 'x', 'threads', 'pinterest', 'youtube', 'bluesky')
    grid = ''.join(f'<i data-do="{300 + k * 190}">{net(n)}{ico("i-check")}</i>' for k, n in enumerate(nets))
    link = (f'<div class="ac-link"><p>{"".join(f"<span data-at={200 + k * 160}>{APPS[a][1]}</span>" for k, a in enumerate(("chatgpt", "claude")))}<span data-at="520"><svg><use href="#a-cursor"/></svg></span></p>'
            f'<p class="ac-url" data-at="900"><span>app.capybaroar.com/api/mcp</span><b data-do="1700">{swap("Paste", "Added", 1700)}</b></p><p class="ac-in-ok" data-at="2200">{CAPY}{ico("i-check")}Capybaroar is connected</p></div>')
    say = (f'<div class="ac-say3"><p class="ac-me" data-at="200">Post the day bag launch everywhere on Friday.</p><p class="ac-row" data-at="900">{pic("bag")}<span><b>The day bag is here</b><small>{ns("instagram x linkedin")}Fri, 9:00 AM</small></span></p>'
           f'<p class="ac-go" data-at="1300"><b class="btn sm" data-do="2100">{swap("Scheduling", "Scheduled", 2200)}</b></p></div>')
    steps = [('Connect your accounts', 'Sign in once to each network you use, so Capybaroar can post there for you.', f'<div class="ac-grid">{grid}</div>'),
             ('Add Capybaroar to your AI app', 'Copy one link into ChatGPT or Claude. We&rsquo;ll show you where it goes.', link),
             ('Ask for your first post', 'Tell your AI what to post and when. Capybaroar schedules it, and it goes out on time.', say)]
    return '<ol class="s3">' + ''.join(f'<li>{box(ui)}<h3><span>{k}</span>{t}</h3><p>{d}</p></li>' for k, (t, d, ui) in enumerate(steps, 1)) + '</ol>'


def drift(rows, what, cls=''):
    """Rows that drift sideways and come round again. rows: the <li>s of each. The second copy is only for the loop."""
    out = ''.join(f'<div class="dr-row"><ul>{li}</ul><ul aria-hidden="true" inert>{li}</ul></div>' for li in rows)
    return f'<div class="dr {cls}" data-drift>{out}{pause(what)}</div>'


def wall(*rows):
    """Logo tiles. rows: lists of (logo html, name, link or None)."""
    li = lambda x: f'<li><a href="{x[2]}">{x[0]}<span>{x[1]}</span></a></li>' if x[2] else f'<li><span class="dr-t">{x[0]}<span>{x[1]}</span></span></li>'  # noqa: E731
    return drift([''.join(map(li, r)) for r in rows], 'the logos', 'dr-logos')


SHOTS = [('stride', 'now', 'instagram'), ('ramen', 'now', 'tiktok'), ('fern', 'now', 'pinterest'), ('gym', 'how', 'youtube'), ('drift', 'now', 'facebook'), ('oak', 'now', 'pinterest'), ('sideb', 'eve', 'threads'), ('thread', 'now', 'instagram'), ('penny', 'now', 'x'), ('larkstone', 'now', 'facebook'), ('loop', 'now', 'instagram')]


FOR = {'stride': 'online-shops', 'ramen': 'restaurants', 'fern': 'local-shops', 'gym': 'gyms', 'drift': 'travel', 'oak': 'interiors', 'sideb': 'musicians', 'thread': 'fashion', 'penny': 'startups', 'larkstone': 'real-estate', 'loop': 'salons'}


def shot(k, p, net_, small, link=''):
    """One post as a card: its picture, its network, its title and a line under it."""
    pic_, title, _ = biz(k)['post'][p]
    t, end = (f'a href="/for/{link}"', 'a') if link else ('span', 'span')
    return f'<li><{t} class="dr-shot">{pic(pic_)}<em>{net(net_)}</em><b>{title}</b><small>{small}</small></{end}></li>'


def shots():
    """One post from each kind of business, linked to that industry's page. They're made up, so it shows the kind of business and never a name."""
    return drift([''.join(shot(k, p, n, biz(k)['kind'], FOR[k]) for k, p, n in SHOTS)], 'the posts', 'dr-shots')


IDEAS = [('tease', 'instagram', 'A teaser'), ('how', 'tiktok', 'A how-to video'), ('why', 'linkedin', 'The story behind it'), ('eve', 'threads', 'A reminder'), ('now', 'instagram', 'The big day'), ('promo', 'facebook', 'A reason to come by'), ('chill', 'bluesky', 'A slow day'), ('fun', 'instagram', 'Just for fun')]


def ideas(k):
    """An industry page: eight posts that kind of business could make, each with what it is."""
    return drift([''.join(shot(k, p, n, t) for p, n, t in IDEAS)], 'the posts', 'dr-shots')
