"""Views and sections for /mcp and the AI app pages (/claude, /cursor, /n8n and the rest): somebody asks their AI, the AI
uses Capybaroar, and the result shows up. build_pages.py (/mcp, the agent page) and build_agents.py put them on the pages;
public/views.css draws them (classes start with a-).

Every tool named here is a real MCP tool (src/lib/api/mcp.ts) and does what the view shows. An AI app keeps its own shape:
a chat, a terminal, a code editor or a workflow (KIND). No status dots: a check, a tag or the AI's own logo.
"""
from views import *  # noqa: F401,F403
import html as H
import json, os, re
import views as V

DATA = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'agents', 'agents.json')))
CK = ico('i-check')
KIND = {'claude-code': 'cli', 'codex': 'cli', 'gemini-cli': 'cli', 'cursor': 'ide', 'github-copilot': 'ide', 'windsurf': 'ide', 'n8n': 'flow'}


_used = [0]


def logo(key):
    """An AI app's logo. Gradient ids get a number, so each copy keeps its colors when another one is hidden."""
    A = DATA['agents'][key]
    _used[0] += 1
    svg = re.sub(r'(lobe-icons-[\w-]+)', rf'\1-{_used[0]}', DATA['logos'][A['logo']])
    return f'<span class="a-lg"{"" if A["ink"] == "ink" else " style=color:" + A["ink"]}>{svg}</span>'


def name(key):
    return DATA['agents'][key]['name']


def calls(items):
    """The Capybaroar tools the AI used, with what came back."""
    return '<span class="a-calls">' + ''.join(f'<span style="--i:{i}">{CAPY}<code>{t}</code><small>{r}</small>{CK}</span>' for i, (t, r) in enumerate(items)) + '</span>'


def chat(key, ask, used, say, body=''):
    return win(f'{logo(key)}<b>{name(key)}</b>{SP}{tag(CK + "Capybaroar", "g")}',
               f'<span class="v-talk"><span class="v-me">{ask}</span>{calls(used)}<span class="v-say">{logo(key)}<span>{say}</span></span>{body}</span>', 'a-chat')


def terminal(key, ask, used, say):
    lines = ''.join(f'<span class="a-t" style="--i:{i}"><b>capybaroar</b> {t}<small>{r}</small></span>' for i, (t, r) in enumerate(used))
    return win(f'{logo(key)}<b>{name(key)}</b>{SP}<small>~/leaf-and-loaf</small>',
               f'<span class="a-term"><span class="a-ask">&gt; {ask}</span>{lines}<span class="a-out">{say}</span><span class="a-ask a-cur">&gt; <s></s></span></span>', 'a-cli')


def editor(key, ask, used, say):
    code = ''.join(f'<span><i>{i + 1}</i>{x or "&nbsp;"}</span>' for i, x in enumerate(['<b># Changelog</b>', '', '<b>## 2.4 Pre-orders</b>', '- Order a loaf up to a week ahead', '- Pick a time to collect it', '- Pay online or at the counter', '', '<b>## 2.3 Shop hours</b>', '- Hours now show on every page', '- Holiday hours in one place', '', '<b>## 2.2 Faster menu</b>', '- The menu loads twice as fast']))
    return win(f'{ico("i-file")}<b>CHANGELOG.md</b>{SP}{logo(key)}<small>{name(key)}</small>',
               f'<span class="v-cols a-ide"><span class="a-code">{code}</span><span class="v-talk"><span class="v-me">{ask}</span>{calls(used)}<span class="v-say">{logo(key)}<span>{say}</span></span></span></span>', 'a-chat')


def workflow(key):
    node = lambda ic, t, s, c='': f'<span class="a-node {c}">{ic}<span><b>{t}</b><small>{s}</small></span></span>'  # noqa: E731
    return win(f'{logo(key)}<b>New product to social</b>{SP}{tag("Active", "g")}',
               f'<span class="a-flow"><span class="a-row">{node(ico("i-clock"), "Schedule", "Every day at 7 AM")}<s></s>{node(ico("i-link"), "Shop", "Get new products")}<s></s>{node(ico("i-bot"), "AI Agent", "Write a post for each", "on")}</span>'
               f'<span class="a-drop"></span>{node(CAPY, "MCP Client Tool", "Capybaroar", "on")}'
               f'{calls([("list_channels", "8 channels"), ("create_posts", "3 posts, in your queue")])}</span>', 'a-chat')


def board(items, note, title='Your calendar'):
    """The Capybaroar side: what the AI saved."""
    return win(f'{CAPY}<b>{title}</b>{SP}{pick("Leaf &amp; Loaf")}', rows(post_row(p, t, x, w, tag(s, c)) for p, t, x, w, s, c in items) + foot(ico('i-shield'), f'<small>{note}</small>'))


WEEK = [('shelf', 'Rye is nearly ready', 'instagram facebook', 'Mon, 8:30 AM', 'Draft', 'n'), ('shape', 'How we shape a loaf', 'tiktok pinterest', 'Tue, 12:30 PM', 'Draft', 'n'), ('rack', 'Why we bake at dawn', 'linkedin', 'Wed, 8:30 AM', 'Draft', 'n'),
        ('loaf', 'Tomorrow, 7 AM', 'x threads', 'Thu, 12:30 PM', 'Draft', 'n'), ('croissant', 'Rye is here', 'instagram pinterest', 'Fri, 8:30 AM', 'Draft', 'n')]
SAFE = 'Drafts stay here until you say go'


# ---------- What each app's page opens with: the ask in its own window, and what lands in Capybaroar ----------
def hero_for(key):
    kind = KIND.get(key, 'chat')
    if kind == 'flow':
        return [lambda: workflow(key), lambda: board([('croissant', 'New: almond croissants', 'instagram facebook', 'Today, 12:30 PM', 'Scheduled', 'y'), ('cake', 'New: sprinkle cake', 'instagram pinterest', 'Tomorrow, 8:30 AM', 'Scheduled', 'y'), ('loaf', 'New: seeded rye', 'x threads', 'Tomorrow, 12:30 PM', 'Scheduled', 'y'),
                                                        ('coffee', 'New: house blend coffee', 'facebook', 'Published yesterday', 'Published', 'g')], 'A new product today is a post tomorrow', 'Queue')]
    if kind in ('cli', 'ide'):
        ask = 'Read CHANGELOG.md and write launch posts for 2.4. Save them as drafts for Tuesday at 9.'
        used = [('list_channels', '8 channels'), ('create_posts', '4 drafts saved')]
        say = 'Four drafts are on your calendar for Tuesday at 9 AM. X got the short one, and LinkedIn tells the story behind it.'
        out = [('shelf', 'Order your loaf a week ahead', 'x bluesky', 'Tue, 9:00 AM', 'Draft', 'n'), ('rack', 'Why we built pre-orders', 'linkedin linkedin-page', 'Tue, 9:00 AM', 'Draft', 'n'), ('loaf', 'Never miss the last rye again', 'instagram facebook', 'Tue, 9:00 AM', 'Draft', 'n'), ('coffee', 'Pick a time, skip the line', 'threads mastodon', 'Tue, 9:00 AM', 'Draft', 'n')]
        return [lambda: (terminal if kind == 'cli' else editor)(key, ask, used, say), lambda: board(out, SAFE)]
    if key in ('perplexity', 'grok'):
        out = [('loaf', 'Is rye the new sourdough?', 'x threads', 'Tue, 12:30 PM', 'Draft', 'n'), ('shape', 'Two-day dough, explained', 'instagram tiktok', 'Wed, 8:30 AM', 'Draft', 'n'), ('rack', 'What local flour changes', 'linkedin', 'Thu, 8:30 AM', 'Draft', 'n')]
        return [lambda: chat(key, 'Look up what home bakers are asking about rye this week, then draft three posts that answer them.', [('list_channels', '8 channels'), ('next_queue_slot', 'Tue, 12:30 PM'), ('create_posts', '3 drafts saved')],
                             'I read this week&rsquo;s questions and turned three into posts. Each one answers a question in the first line.'), lambda: board(out, SAFE)]
    if key in ('claude-cowork', 'manus'):
        return [lambda: chat(key, 'Run our holiday bread box launch: twelve posts over three weeks, in one campaign. Use the photos in our library.', [('list_campaigns', 'Holiday bread box'), ('list_media', '48 files'), ('bulk_create_posts', '12 drafts saved'), ('get_analytics', 'Best time: Thu, 9 AM')],
                             'Twelve posts are in the campaign, from the first teaser to last orders. They sit at the times that work best for you.'), V.campaigns]
    return [lambda: chat(key, 'We launch a new rye on Friday. Plan the week around it.', [('list_channels', '8 channels'), ('get_analytics', 'Best time: Thu, 9 AM'), ('next_queue_slot', 'Mon, 8:30 AM'), ('create_posts', '5 drafts saved')],
                         'Your week is ready. Five drafts lead up to Friday, and nothing goes out until you say so.'), lambda: board(WEEK, SAFE)]


# ---------- The tour ----------
def mini():
    on = {1: 'instagram', 2: 'linkedin', 4: 'tiktok', 5: 'x', 7: 'mastodon', 8: 'instagram', 9: 'threads', 10: 'pinterest', 11: 'facebook', 14: 'instagram', 15: 'linkedin', 16: 'tiktok', 17: 'bluesky', 18: 'instagram', 21: 'linkedin', 22: 'threads', 23: 'facebook', 24: 'instagram', 28: 'pinterest', 29: 'x', 30: 'instagram', 31: 'facebook'}
    d = ''.join(f'<small>{x}</small>' for x in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun')) + '<i></i>' + ''.join(f'<i style="--i:{k}"{" class=on" if k in on else ""}>{k}{n(on[k]) if k in on else ""}</i>' for k in range(1, 32))
    return win(f'{CAPY}<b>December 2026</b>{SP}<small>22 drafts</small>', f'<span class="a-mini">{d}</span>')


def ask_month(key):
    return '<span class="a-pair">' + chat(key, 'Fill December for us. Mix recipes, behind the scenes and the holiday box.', [('list_posts', 'Last 30 days'), ('bulk_create_posts', '22 drafts saved')], 'December is planned: 22 drafts across eight channels, with the box in the last two weeks.') + mini() + '</span>'


def ask_results(key):
    return chat(key, 'How did we do in November, and what should we post more of?', [('get_analytics', 'Nov 1 to 30')], 'Reach is up 18%, and video did most of the work. I&rsquo;d plan two videos a week and post on Thursday mornings.',
                '<span class="a-card">' + stats(STAT4[:3]) + '<small class="v-l">Engagements by day</small>' + bars((30, 42, 38, 55, 34, 46, 60, 48, 72, 58, 100, 64, 70, 78)) + '</span>')


def ask_picture(key):
    return chat(key, 'Make a square picture of a warm loaf on linen for Thursday&rsquo;s post.', [('generate_media', 'FLUX.2 Pro, 1:1'), ('get_generation', 'Ready'), ('update_post', 'Added to Thursday')], 'It&rsquo;s in Thursday&rsquo;s post. Want a second version with more light?',
                f'<span class="a-card a-made">{pic("loaf")}<span><b>Tomorrow, 7 AM</b><small>{ns("x threads")}Thu, 12:30 PM</small><small>6 credits used</small>{tag("Draft")}</span></span>')


# ---------- Setup ----------


# ---------- Every AI and every network ----------


TILES = [  # width, headline, its gray half, one line, view
    (6, 'Ask for a month.', 'Get a full calendar.', 'Everything lands as a draft, so you have the last word.', ask_month),
    (3, 'Describe a picture.', 'Find it in your post.', 'Pictures and short videos, made for you.', ask_picture),
    (3, 'Ask how it went.', 'Hear what to do next.', 'Your results in plain words.', ask_results),
]


def tour(keys, title):
    """Three things people ask for. keys: one AI app for all of them, or one for each tile."""
    out = []
    for i, (w, a, b, p, view) in enumerate(TILES):
        head = f'<h2>{a} <span>{b}</span></h2><p>{p}</p>'
        ui = f'<div class="bt-ui" aria-hidden="true">{view(keys if isinstance(keys, str) else keys[i])}</div>'
        out.append(f'<article class="bt-6 bt-s"><div class="bt-tx">{head}</div>{ui}</article>' if w == 6 else f'<article class="bt-3">{head}{ui}</article>')
    return f'<section id="tour" class="v-tour a-tour" aria-labelledby="tour-title"><div class="wrap"><header class="head"><h2 id="tour-title">{title}</h2></header><div class="bt">{"".join(out)}</div></div></section>'


# ---------- Setup ----------
KEYS = 'https://app.capybaroar.com/settings?tab=api'
TEACH = """I use Capybaroar, a social media scheduler. Help me connect it to you as a remote MCP server, then use it for my social posts.

- MCP server (Streamable HTTP): https://app.capybaroar.com/api/mcp
- Sign-in: OAuth. I sign in to Capybaroar, pick a workspace and press Allow.
- If you can't sign in with OAuth, I can make a private MCP link in Capybaroar, under Settings, then API and MCP. Tell me where to paste it, and don't ask me to put it in this chat.
- Guide: https://capybaroar.com/mcp

Once it's connected, start with list_channels. Save posts as drafts unless I ask you to schedule or publish them. If you can't connect to MCP servers, tell me."""


def ask(key):
    """A first thing to ask, for the way people use that app."""
    dev = 'Use Capybaroar. Read CHANGELOG.md and draft launch posts for each of my channels.'
    return {'cli': dev, 'ide': dev, 'flow': 'Use Capybaroar. Write a post for each new product and add it to my queue.'}.get(KIND.get(key), 'Use Capybaroar. Plan a week of posts about [your topic] and save them as drafts.')


def how(key):
    """The setup in a few plain sentences, for the FAQ."""
    A = DATA['agents'][key]
    first = '' if A['auth'] == 'signin' else 'In Capybaroar, open Settings, then API and MCP. Press Add, then API key, and copy the MCP link. '
    text = f'{first}{A["body"]} {A.get("signin", "")}'.replace('this address', 'https://app.capybaroar.com/api/mcp')
    if KIND.get(key) == 'cli':
        text = text.replace('Run this in your terminal.', f'In your terminal, run {A["code"]}.')
    return re.sub('<[^>]+>', '', text).strip()


def setup(key):
    """The three steps on an app's page. connect.js shows the same ones in the pop-up."""
    A = DATA['agents'][key]
    N = H.escape(A['name'])
    copy = lambda where, text, cls='': f'<div class="a-paste {cls}"><div><span>{H.escape(where)}</span><button type="button" class="btn ghost sm" data-copy="{H.escape(text)}">Copy</button></div><pre>{H.escape(text)}</pre></div>'  # noqa: E731
    step = lambda i, t, p, ui, note='': f'<article class="bt-2"><span class="hs-n">{i}</span><h3>{t}</h3><p>{p}</p>{ui}{f"<p class=a-note>{note}</p>" if note else ""}</article>'  # noqa: E731
    btn = lambda t, u: f'<div class="a-get"><a class="btn" href="{H.escape(u)}">{H.escape(t)}</a></div>'  # noqa: E731
    parts = [btn(*A['go']) if A.get('go') else '', copy(A['where'], A['code']) if A.get('code') else '']  # the button first only when it adds it in one click
    add = (H.escape(A['title']), A['body'], ''.join(parts if A.get('go', [''])[0].startswith('Add to') else parts[::-1]), H.escape(A['note']))
    if A['auth'] == 'key':
        first = ('Get your private link', 'In <b>Settings</b>, open <b>API and MCP</b>. Press <b>Add</b>, then <b>API key</b>, and copy the <b>MCP link</b>. Keep it private, because it can post as you.', btn('Get my link', KEYS))
        two = [first, add]
    else:
        two = [add, ('Sign in and press Allow', A['signin'], '')]
    return f'''<section id="connect-sec" class="band-gray a-setup" aria-labelledby="con-title"><div class="wrap">
<header class="head"><h2 id="con-title">How do I connect Capybaroar <span>to {N}?</span></h2></header>
<div class="bt">
{step(1, *two[0])}
{step(2, *two[1])}
{step(3, "Ask for something", "Write the job in your <b>AI Agent</b> node." if key == "n8n" else "Ask in plain words. It saves drafts unless you say to schedule.", copy("Try this", ask(key), "say"))}
</div>
</div></section>'''


def everywhere(current=None):
    """Every AI app with a setup page, as one row of links."""
    ai = ''.join(f'<li><a class="ont" href="{A.get("href") or "/" + k}">{logo(k)}<span>{H.escape(A["name"])}</span></a></li>' for k, A in DATA['agents'].items() if k != current)
    return f'''<section class="a-every" aria-labelledby="every-ai"><div class="wrap">
<header class="head"><h2 id="every-ai">One link. <span>Every AI you use.</span></h2></header><ul class="onets">{ai}</ul></div></section>'''


def code_view():
    c = '''<b>curl</b> https://app.capybaroar.com/api/v1/posts \\
  -H "Authorization: Bearer cbr_..." \\
  -H "Content-Type: application/json" \\
  -d '{
    "channel_ids": ["CHANNEL_ID"],
    "text": "Rye is back on the shelf.",
    "mode": "queue"
  }\''''
    h = '''<b>POST</b> your-site.com/hooks/capybaroar
Capybaroar-Event: post.published
Capybaroar-Signature: t=1793700000,v1=5257a8...'''
    return win(f'{ico("i-pen")}<b>Add a post to your queue</b>{SP}<small>REST API</small>', f'<pre class="a-pre">{c}</pre><span class="a-hook"><small>Then hear when it goes out</small><pre class="a-pre">{h}</pre></span>', 'a-cli')
