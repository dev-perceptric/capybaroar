"""Views and sections for /mcp and the AI app pages (/claude, /cursor, /n8n and the rest): somebody asks their AI, the AI
uses Capybaroar, and the result shows up. build_pages.py (/mcp, the agent page) and build_agents.py put them on the pages;
public/views.css draws them (classes start with a-).

Every tool named here is a real MCP tool (src/lib/api/mcp.ts) and does what the view shows. An AI app keeps its own shape:
a chat or a workflow (KIND). No status dots: a check, a tag or the AI's own logo.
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


def workflow(key):
    node = lambda ic, t, s, c='': f'<span class="a-node {c}">{ic}<span><b>{t}</b><small>{s}</small></span></span>'  # noqa: E731
    return win(f'{logo(key)}<b>New product to social</b>{SP}{tag("Active", "g")}',
               f'<span class="a-flow"><span class="a-row">{node(ico("i-clock"), "Schedule", "Every day at 7 AM")}<s></s>{node(ico("i-link"), "Shop", "Get new products")}<s></s>{node(ico("i-bot"), "AI Agent", "Write a post for each", "on")}</span>'
               f'<span class="a-drop"></span>{node(CAPY, "MCP Client Tool", "Capybaroar", "on")}'
               f'{calls([("list_channels", "8 channels"), ("create_posts", "3 posts, in your queue")])}</span>', 'a-chat')


def board(items, note, title='Your calendar'):
    """The Capybaroar side: what the AI saved."""
    return win(f'{CAPY}<b>{title}</b>{SP}{pick(biz()["name"])}', rows(post_row(p, t, x, w, tag(s, c)) for p, t, x, w, s, c in items) + foot(ico('i-shield'), f'<small>{note}</small>'))




def hero_for(key):
    """n8n: the workflow, and what it added to the queue. The other apps open with acts.everything()."""
    out = [('shoe2', 'New: Stair Runner shoes', 'instagram facebook', 'Today, 12:30 PM', 'Scheduled', 'y'), ('watch', 'New: run watch', 'instagram pinterest', 'Tomorrow, 8:30 AM', 'Scheduled', 'y'), ('bag', 'New: commuter bag', 'x threads', 'Tomorrow, 12:30 PM', 'Scheduled', 'y'),
           ('tshirt', 'New: feather tee', 'facebook', 'Published yesterday', 'Published', 'g')]
    return [lambda: workflow(key), lambda: board(out, 'A new product today is a post tomorrow', 'Queue')]


# ---------- The tour ----------
def mini():
    on = {1: 'instagram', 2: 'linkedin', 4: 'tiktok', 5: 'x', 7: 'mastodon', 8: 'instagram', 9: 'threads', 10: 'pinterest', 11: 'facebook', 14: 'instagram', 15: 'linkedin', 16: 'tiktok', 17: 'bluesky', 18: 'instagram', 21: 'linkedin', 22: 'threads', 23: 'facebook', 24: 'instagram', 28: 'pinterest', 29: 'x', 30: 'instagram', 31: 'facebook'}
    d = ''.join(f'<small>{x}</small>' for x in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun')) + '<i></i>' + ''.join(f'<i style="--i:{k}"{" class=on" if k in on else ""}>{k}{n(on[k]) if k in on else ""}</i>' for k in range(1, 32))
    return win(f'{CAPY}<b>December 2026</b>{SP}<small>22 drafts</small>', f'<span class="a-mini">{d}</span>')


def ask_month(key):
    return '<span class="a-pair">' + chat(key, f'Fill December for us. Mix tips, behind the scenes and &ldquo;{biz()["season"]}&rdquo;.', [('list_posts', 'Last 30 days'), ('bulk_create_posts', '22 drafts saved')], f'December is planned: 22 drafts across eight channels, with &ldquo;{biz()["season"]}&rdquo; in the last two weeks.') + mini() + '</span>'


def ask_results(key):
    return chat(key, 'How did we do in November, and what should we post more of?', [('get_analytics', 'Nov 1 to 30')], 'Reach is up 18%, and video did most of the work. I&rsquo;d plan two videos a week and post on Thursday mornings.',
                '<span class="a-card">' + stats(STAT4[:3]) + '<small class="v-l">Engagements by day</small>' + bars((30, 42, 38, 55, 34, 46, 60, 48, 72, 58, 100, 64, 70, 78)) + '</span>')


def ask_picture(key):
    ask, p, a, _, _, engine = biz()['art']
    day = 'Friday' if 'Friday' in ask else 'Thursday'
    return chat(key, ask, [('generate_media', engine), ('get_generation', 'Ready'), ('update_post', f'Added to {day}')], f'It&rsquo;s in {day}&rsquo;s post. Want to see another one?',
                f'<span class="a-card a-made">{pic(p)}<span><b>{a}</b><small>{ns("x threads")}{day[:3]}, 12:30 PM</small>{tag("Draft")}</span></span>')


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
        cast.use(cast.four(keys if isinstance(keys, str) else keys[i])[i + 1])
        out.append(V.split(f'{a} <span>{b}</span>', f'<p>{p}</p>', view(keys if isinstance(keys, str) else keys[i]), 0, width=w))
    return f'<section id="tour" class="ht v-tour" aria-labelledby="tour-title"><div class="wrap"><header class="head"><h2 id="tour-title">{title}</h2></header><div class="bt">{"".join(out)}</div></div></section>'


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
    return f'''<section id="connect-sec" class="a-setup" aria-labelledby="con-title"><div class="wrap">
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
    "text": "Shared jars are here.",
    "mode": "queue"
  }\''''
    h = '''<b>POST</b> your-site.com/hooks/capybaroar
Capybaroar-Event: post.published
Capybaroar-Signature: t=1793700000,v1=5257a8...'''
    return win(f'{ico("i-pen")}<b>Add a post to your queue</b>{SP}<small>REST API</small>', f'<pre class="a-pre">{c}</pre><span class="a-hook"><small>Then hear when it goes out</small><pre class="a-pre">{h}</pre></span>', 'a-cli')
