"""The moving part of the site: someone asks an AI for something, and it happens in Capybaroar beside the chat.

- stage(...): one or more scenes with the chat on the left and Capybaroar on the right. The homepage, the feature pages, the network
  pages and the AI app pages open with one (HEROES says which).
- cards(): the homepage's five small cards. Each plays once, when it comes into view.

A scene is written in its finished state, so it reads the same without JavaScript or with motion turned off. public/acts.js hides the
parts and brings them back in order: data-at="900" shows a part after 900 ms, data-type types its text, and data-do changes its state
(Draft to Scheduled). Keep a scene to one request, three steps and one result. The look is in public/acts.css.

Only show things an AI app can do (src/lib/api/mcp.ts). AI apps can't use YouTube, so it never appears here. No credit costs.
Running cost: static files only, nothing added to the bill at Beta or Growth."""
import home_tiles as T

V = '1'  # bump when acts.css or acts.js change
CSS = f'<link rel="stylesheet" href="/acts.css?v={V}">'
JS = f'<script src="/acts.js?v={V}" defer></script>'
ico, net, ns, pic, face = T.ico, T.n, T.ns, T.pic, T.face
CAPY = '<img src="/icon.svg" alt="" width="18" height="18">'
APPS = {'chatgpt': ('ChatGPT', '<svg><use href="#a-chatgpt"/></svg>'), 'claude': ('Claude', '<svg><use href="#a-claude"/></svg>'), 'agent': ('Agent', CAPY)}
CURSOR = '<svg class="ac-cur" data-at="{at}" viewBox="0 0 24 24"><path d="M5 3l14 7.2-6.3 1.6L9.9 18 5 3z"/></svg>'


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


WEEK = [('Mon', 'shelf', 'Rye is nearly ready', 'instagram facebook'), ('Tue', 'shape', 'How we shape a loaf', 'tiktok'), ('Wed', 'rack', 'Why we bake at dawn', 'linkedin'),
        ('Thu', 'loaf', 'Tomorrow, 7&nbsp;AM', 'x threads'), ('Fri', 'croissant', 'Rye is here', 'instagram pinterest')]


def week(who='claude', ask='We launch our new rye on Friday. Plan the week around it.', say='Your week is ready. Nothing goes out until you approve it.',
         steps=('Checked your best times', 'Wrote 5 posts in your voice', 'Put them on your calendar')):
    days = ''.join(f'<li><small>{d}</small><span class="ac-post" data-at="{3500 + k * 260}">{pic(p)}<b>{t}</b><span>{ns(n)}</span></span></li>' for k, (d, p, t, n) in enumerate(WEEK))
    foot = f'<p class="ac-foot"><span class="ac-fill" data-at="4900"><span>{swap("5 posts ready for you", "5 posts scheduled", 7100)}</span><b class="btn sm" data-do="7000">{swap("Approve all", "Approved", 7100)}</b></span>{CURSOR.format(at=6300)}</p>'
    return chat(who, ask, steps, say, 5400) + app('Your calendar', 'This week', f'<ul class="ac-days">{days}</ul>{foot}')


def picture(who='chatgpt', ask='Make a picture of a warm loaf on linen for Thursday&rsquo;s post.', say='It&rsquo;s in Thursday&rsquo;s post. Want another one with more light?',
            steps=('Picked Nano Banana', 'Made your picture', 'Added it to Thursday')):
    body = f'''<div class="ac-made"><span class="ac-art" data-do="3700">{pic("loaf")}<em data-at="2900"><img src="/img/models/nano-banana.svg" alt="" width="18" height="18">Nano Banana</em></span>
<div data-at="4500"><p><b>Tomorrow, 7 AM.</b> Set an alarm, because the first loaf never lasts.</p><p>{ns("instagram threads x")}<span>Thu, 12:30 PM</span></p></div></div>'''
    return chat(who, ask, steps, say, 5400) + app('Thursday&rsquo;s post', swap('No picture yet', 'Picture added', 4500), body)


def reply(who='claude', ask='Answer everyone asking about Sunday.', say='All three have an answer. Maya wants two loaves, so I told her to order early.',
          steps=('Found 3 questions', 'Wrote an answer to each', 'Sent them')):
    rows = [('maya', 'Maya Ruiz', 'instagram', 'Do you deliver on Sundays? I&rsquo;d love two loaves.', 'We do, from 8 to noon. Order by Saturday to be sure of two.'),
            ('jon', 'Jon Park', 'facebook', 'What time do you open on Sunday?', 'At 8, Jon. The rye comes out first.'),
            ('ana', 'Ana Kim', 'threads', 'Any croissants left on Sundays?', 'Always, if you make it before 10.')]
    li = ''.join(f'<li>{face(f)}<div><p><b>{who_}</b>{net(n)}{swap("New", "Answered", 4500 + k * 250)}</p><p>{q}</p><p class="ac-re" data-at="{3600 + k * 380}">{a}</p></div></li>' for k, (f, who_, n, q, a) in enumerate(rows))
    return chat(who, ask, steps, say, 5500) + app('Inbox', 'Comments', f'<ul class="ac-inbox">{li}</ul>')


def results(who='chatgpt', ask='How did we do this month? What should we post more of?', say='Reach is up 18%, and video did best. I&rsquo;d plan two more for next week.',
            steps=('Read your last 30 days', 'Compared every network', 'Found what worked')):
    bars = ''.join(f'<i style="--h:{h}%;--i:{k}"></i>' for k, h in enumerate((34, 46, 40, 58, 50, 66, 54, 72, 62, 100, 78, 84)))
    body = f'''<div class="ac-res"><p data-at="2900"><b>48.2k</b><em>{ico("i-arrow")}18%</em><small>people reached</small></p><div class="ac-bars" data-do="3300">{bars}</div>
<p class="ac-best" data-at="4500">{pic("shape")}<span><small>Your best post</small><b>How we shape a loaf</b></span>{net("tiktok")}</p></div>'''
    return chat(who, ask, steps, say, 5400) + app('Results', 'Last 30 days', body)


def one_post(name, art, who='chatgpt', thing='photo'):
    """A network page: one request, and the post as that network shows it."""
    return chat(who, f'Post this {thing} to {name} on Friday at 9.', (f'Wrote it for {name}', 'Checked it fits', 'Set it for Friday, 9 AM'), 'It&rsquo;s on your calendar. You can still change it.', 5400) + app(
        f'{name} post', swap('Draft', 'Scheduled', 4500), f'<div class="ac-one" data-at="3300">{art}</div>')


SCENES = {'week': ('Plan a week', week), 'picture': ('Make a picture', picture), 'reply': ('Answer people', reply), 'results': ('Check results', results)}


def stage(*scenes, cls=''):
    """scenes: (tab label, html). More than one gets tabs. They play in turn, with a button to pause."""
    many = len(scenes) > 1
    tabs = ''.join(f'<button type="button" aria-pressed="{"false" if i else "true"}">{t}</button>' for i, (t, _) in enumerate(scenes))
    pause = f'<button type="button" class="ac-pause" aria-label="Pause the demo" aria-pressed="false" hidden><svg class="ico" viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>{ico("i-play")}</button>'
    bar = f'<div class="ac-tabs" role="group" aria-label="Pick something to ask" hidden>{tabs}</div>' if many else ''
    body = ''.join(f'<div class="ac-s{"" if i == 0 else " ac-off"}">{h}</div>' for i, (_, h) in enumerate(scenes))
    return f'<div class="wrap"><div class="ac {cls}" data-acts>{bar}{pause}<div class="ac-all" aria-hidden="true">{body}</div></div></div>'


def everything(who=None, dev=False):
    """All four scenes. who: the same AI app in each one, as (name, logo)."""
    kw = {'who': who} if who else {}
    first = dict(kw, ask='Read CHANGELOG.md and plan our launch week.', say='Your launch week is ready. Nothing goes out until you approve it.', steps=('Read your changelog', 'Wrote 5 posts', 'Put them on your calendar')) if dev else kw
    return stage(*[(t, f(**(first if k == 'week' else kw))) for k, (t, f) in SCENES.items()], cls='ac-dev' if dev else '')


# The page and the scene it opens with
HEROES = {
    '/social-media-scheduler': lambda: week(),
    '/social-media-calendar': lambda: week('chatgpt', 'Fill next week. Mix recipes and behind the scenes.', 'Next week is full. Nothing goes out until you approve it.'),
    '/posting-queue': lambda: week('claude', 'Fill my queue for next week.', 'Your queue is full. Nothing goes out until you approve it.', ('Found your open times', 'Wrote 5 posts in your voice', 'Filled every slot')),
    '/bulk-scheduling': lambda: week('chatgpt', 'Turn our newsletter into a week of posts.', 'That&rsquo;s five posts from one newsletter. Approve them when you&rsquo;re ready.', ('Read your newsletter', 'Wrote 5 posts', 'Added them all at once')),
    '/social-media-automation': lambda: week('claude', 'Run our five best posts again next week.', 'Your best five go out again next week, once you approve them.', ('Found your best posts', 'Freshened up the words', 'Picked new times')),
    '/post-approval': lambda: week('claude', 'Get next week ready for me to approve.', 'Five posts are waiting for your yes.'),
    '/social-media-inbox': lambda: reply(),
    '/social-media-analytics': lambda: results(),
    '/client-reports': lambda: results('claude'),
    '/ai-studio': lambda: picture(),
    '/media-library': lambda: picture(),
}


def hero_for(slug):
    if slug == '/ai-social-media-agent':
        return everything('agent')
    return stage(('', HEROES[slug]())) if slug in HEROES else None


# ---------- The homepage cards ----------
def cards():
    three = [('instagram', 'loaf', 'Rye is back. Fresh at 9, gone by noon.'), ('linkedin', 'shape', 'We spent two months on one loaf. Here&rsquo;s why.'), ('x', 'shelf', 'New rye. Friday. 9 AM.')]
    posts = ''.join(f'<li data-at="{900 + k * 350}">{pic(p)}<span>{net(n)}{t}</span></li>' for k, (n, p, t) in enumerate(three))
    float_ = ''.join(f'<i data-at="{200 + k * 140}"><img src="/img/models/{m}.svg" alt="" width="24" height="24" loading="lazy"></i>' for k, m in enumerate(('nano-banana', 'flux', 'kling', 'veo', 'ideogram', 'seedance', 'elevenlabs')))
    heat = (1, 2, 1, 0, 1, 2, 3, 2, 1, 1, 1, 2, 2, 1, 0, 2, 4, 3, 1, 1, 1, 3, 2, 2, 1)
    cells = ''.join(f'<i class="h{h}"></i>' for h in heat)
    links = ''.join(f'<li data-at="{500 + k * 250}">{t}</li>' for k, t in enumerate(('Order for the weekend', 'Watch us bake', 'Find the shop')))
    items = [
        (4, '/social-media-scheduler', 'Looks at home on every network', 'Say it once. Each network gets its own version.', f'<p class="ac-me" data-at="200">Tell everyone the rye is back.</p><ul class="ac-three">{posts}</ul>'),
        (2, '/creative-engines', 'Makes pictures and videos', 'With Nano Banana, FLUX, Kling, Veo and more.', f'<span class="hj-logos">{float_}</span>'),
        (2, '/posting-queue', 'Picks the best time', 'It knows when your people are online.', f'<div class="ac-heat"><p>{"".join(f"<small>{d}</small>" for d in ("Mon", "Tue", "Wed", "Thu", "Fri"))}</p><div data-do="600">{cells}</div><b data-at="1300">{ico("i-clock")}Tue, 12 PM</b></div>'),
        (2, '/post-approval', 'Waits for your yes', 'Nothing goes out until you approve it.', f'<div class="ac-ok" >{pic("croissant")}<b>Weekend croissants</b><small>{ns("instagram tiktok")}Sat, 8:30 AM</small><p><b class="btn sm" data-do="1500">{swap("Approve", "Approved", 1600)}</b>{CURSOR.format(at=800)}</p></div>'),
        (2, '/link-in-bio', 'One link for your bio', 'Your shop, your videos and your latest posts.', f'<div class="ac-bio">{pic("loaf")}<b>Leaf &amp; Loaf</b><ul>{links}</ul></div>'),
    ]
    return '<div class="bt ac-cards">' + ''.join(f'<a class="bt-{w}" href="{u}"><h3>{t}</h3><p>{d}</p><div class="ac-c" data-acts="once" aria-hidden="true"><div class="ac-s">{b}</div></div></a>' for w, u, t, d, b in items) + '</div>'
