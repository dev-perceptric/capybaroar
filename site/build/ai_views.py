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
KEYLINK = 'https://app.capybaroar.com/api/mcp/cbr_&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;'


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


def _len(text):
    return len(H.unescape(text))


def three(items):
    """One idea in each network's own words, with its length and limit."""
    return '<span class="a-three">' + ''.join(f'<span>{n(k)}<b>{t}</b><span>{x}</span><small>{_len(x)} / {lim}</small></span>' for k, t, x, lim in items) + '</span>'


WEEK = [('shelf', 'Rye is nearly ready', 'instagram facebook', 'Mon, 8:30 AM', 'Draft', 'n'), ('shape', 'How we shape a loaf', 'tiktok youtube', 'Tue, 12:30 PM', 'Draft', 'n'), ('rack', 'Why we bake at dawn', 'linkedin', 'Wed, 8:30 AM', 'Draft', 'n'),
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
    on = {1: 'instagram', 2: 'linkedin', 4: 'tiktok', 5: 'x', 7: 'youtube', 8: 'instagram', 9: 'threads', 10: 'pinterest', 11: 'facebook', 14: 'instagram', 15: 'linkedin', 16: 'tiktok', 17: 'bluesky', 18: 'instagram', 21: 'youtube', 22: 'threads', 23: 'facebook', 24: 'instagram', 28: 'pinterest', 29: 'x', 30: 'instagram', 31: 'facebook'}
    d = ''.join(f'<small>{x}</small>' for x in ('Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun')) + '<i></i>' + ''.join(f'<i style="--i:{k}"{" class=on" if k in on else ""}>{k}{n(on[k]) if k in on else ""}</i>' for k in range(1, 32))
    return win(f'{CAPY}<b>December 2026</b>{SP}<small>22 drafts</small>', f'<span class="a-mini">{d}</span>')


def ask_month(key):
    return '<span class="a-pair">' + chat(key, 'Fill December for us. Mix recipes, behind the scenes and the holiday box.', [('list_posts', 'Last 30 days'), ('bulk_create_posts', '22 drafts saved')], 'December is planned: 22 drafts across eight channels, with the box in the last two weeks.') + mini() + '</span>'


def ask_each(key):
    return chat(key, 'Tell people we&rsquo;re at the Saturday market. Make it fit each network.', [('list_channels', 'Limits and settings'), ('create_posts', '3 drafts saved')], 'Same news, three ways of saying it.',
                three([('linkedin', 'LinkedIn', 'We&rsquo;re joining 20 local makers at the market on Saturday. Come and meet the people behind the bread.', '3,000'), ('x', 'X', 'Market day Saturday. Rye, coffee and a free slice before 10.', '280'), ('instagram', 'Instagram', 'Saturday, 8 AM, by the fountain. Which loaf should we bring?', '2,200')]))


def ask_results(key):
    return chat(key, 'How did we do in November, and what should we post more of?', [('get_analytics', 'Nov 1 to 30')], 'Reach is up 18%, and video did most of the work. I&rsquo;d plan two videos a week and post on Thursday mornings.',
                '<span class="a-card">' + stats(STAT4[:3]) + '<small class="v-l">Engagements by day</small>' + bars((30, 42, 38, 55, 34, 46, 60, 48, 72, 58, 100, 64, 70, 78)) + '</span>')


def ask_picture(key):
    return chat(key, 'Make a square picture of a warm loaf on linen for Thursday&rsquo;s post.', [('generate_media', 'FLUX.2 Pro, 1:1'), ('get_generation', 'Ready'), ('update_post', 'Added to Thursday')], 'It&rsquo;s in Thursday&rsquo;s post. Want a second version with more light?',
                f'<span class="a-card a-made">{pic("loaf")}<span><b>Tomorrow, 7 AM</b><small>{ns("x threads")}Thu, 12:30 PM</small><small>6 credits used</small>{tag("Draft")}</span></span>')


def ask_inbox(key):
    r = [('maya', 'Maya Ruiz', 'instagram', 'Do you deliver on Sundays?', 'We do, from 8 to noon.'), ('tom', 'Tom Baker', 'facebook', 'Is the rye vegan?', 'It is! Flour, water, salt and time.')]
    return chat(key, 'Any comments waiting? Draft an answer for each.', [('list_inbox', '2 open'), ('suggest_inbox_reply', '2 drafts')], 'Two people are waiting. Say &ldquo;send&rdquo; and I&rsquo;ll post these answers.',
                '<span class="a-card a-msgs">' + ''.join(f'<span><span class="u-who">{face(f)}{n(x)}</span><span><b>{a}</b><small>{q}</small><i>{y}</i></span></span>' for f, a, x, q, y in r) + '</span>')


def ask_fix(key):
    r = [('x', 'What should we bake next?', '312 characters, X takes 280', 'Shortened'), ('pinterest', 'Sourdough in six steps', 'A pin needs a picture', 'Picture added'), ('tiktok', 'How we shape a loaf', 'TikTok was down on Tuesday', 'Sent again'), ('instagram', 'Weekend croissants', 'Same hour as another post', 'Moved to 12:30')]
    return chat(key, 'Check this week for anything that won&rsquo;t go out, and fix it.', [('list_posts', '9 posts'), ('list_notifications', '1 failed'), ('update_post', '3 fixed'), ('retry_failed_post', '1 sent')], 'Four posts needed help. All nine are good to go now.',
                '<span class="a-card a-fix">' + ''.join(f'<span>{n(k)}<span><b>{t}</b><small>{w}</small></span>{tag(CK + d, "g")}</span>' for k, t, w, d in r) + '</span>')


TILES = [  # width, icon, tag, headline, its gray half, line, facts, view
    (6, 'i-calendar', 'Plan', 'Ask for a month.', 'Get a full calendar.', 'Say what&rsquo;s coming up and how often you&rsquo;d like to post. {N} reads your channels and recent posts first, so the plan sounds like you.',
     ['Up to 50 posts in one request', 'Your queue times or your best times', 'Saved as drafts, so you can check them'], ask_month),
    (3, 'i-pen', 'Write', 'One piece of news.', 'The right words for each network.', '{N} sees every network&rsquo;s limit and settings before it writes, so nothing gets cut off.', ['Text for each channel', 'Threads and first comments', 'Each post is checked on its own'], ask_each),
    (3, 'i-chart', 'Results', 'Ask how it went.', 'Hear what to do next.', 'You get reach, engagement and best times in plain words, so you don&rsquo;t have to read a chart.', ['Any period, any channel', 'Top posts and formats', 'Your own best times'], ask_results),
    (3, 'i-image', 'Pictures', 'Describe a picture.', 'Find it in your post.', 'Capybaroar makes the picture or video, saves it to your library and adds it to the post you name.', ['Pictures and short videos', 'Uses your AI credits', 'Or send your own files'], ask_picture),
    (3, 'i-inbox', 'Inbox', 'Catch up on comments.', 'Answer from the chat.', '{N} lists who is waiting and drafts a reply for each, so you only read, change and send.', ['Comments, mentions and messages', 'Replies in your brand&rsquo;s voice', 'Mark a thread done'], ask_inbox),
    (6, 'i-shield', 'Fix', 'Spot a problem.', 'Have it fixed.', 'Ask {N} to look over the week. It finds posts that won&rsquo;t go out, tells you why and sorts them out.', ['Finds what failed, with the reason', 'Moves, edits and sends again', 'Deletes only when you ask'], ask_fix),
]


def tour(keys, title, line, id_='tour', only=None):
    """The tiles. keys: one AI app for all of them, or one for each tile."""
    out, k = [], 0
    for i, (w, ic, tg, a, b, p, facts, view) in enumerate(TILES):
        if only and i not in only:
            continue
        key = keys if isinstance(keys, str) else keys[i % len(keys)]
        who = H.escape(name(key)) if isinstance(keys, str) else 'Your AI'
        f = '<ul class="bt-f">' + ''.join(f'<li>{CK}{x}</li>' for x in facts) + '</ul>'
        head = f'<p class="tag">{ico(ic)}{tg}</p><h2>{a} <span>{b}</span></h2><p>{p.replace("{N}", who).replace("Ask Your AI", "Ask your AI")}</p>'
        ui = f'<div class="bt-ui" aria-hidden="true">{view(key)}</div>'
        out.append(f'<article class="bt-6 bt-s{" fl" if k % 2 else ""}"><div class="bt-tx">{head}{f}</div>{ui}</article>' if w == 6 else f'<article class="bt-3">{head}{ui}{f}</article>')
        k += w == 6
    return f'<section id="{id_}" class="v-tour a-tour" aria-labelledby="{id_}-title"><div class="wrap"><header class="head"><p class="tag">{ico("i-bot")}What it can do</p><h2 id="{id_}-title">{title}</h2><p>{line}</p></header><div class="bt">{"".join(out)}</div></div></section>'


# ---------- Setup ----------
def key_view():
    f = lambda a, b: f'<span class="a-copy"><small>{a}</small><code>{b}</code>{ico("i-copy")}</span>'  # noqa: E731
    return win(f'<b>Your new key</b>{SP}{tag("Shows once", "y")}', f'<span class="v-form">{f("Key", "cbr_&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;")}<span class="a-hit">{f("MCP link", "app.capybaroar.com/api/mcp/cbr_&bull;&bull;&bull;&bull;")}</span>{f("Claude Code", "claude mcp add --transport http&hellip;")}{foot(SP, btn("Done"))}</span>')


def setup(key):
    A = DATA['agents'][key]
    N = H.escape(A['name'])
    prompt = {'cli': 'Use Capybaroar. Read CHANGELOG.md and draft launch posts for each of my channels.', 'ide': 'Use Capybaroar. Read CHANGELOG.md and draft launch posts for each of my channels.',
              'flow': 'Use Capybaroar. Write a post for each new product and add it to my queue.'}.get(KIND.get(key), 'Use Capybaroar. Plan a week of posts about [your topic] and save them as drafts.')
    copy = lambda where, text, cls='': f'<div class="a-paste {cls}"><div><span>{H.escape(where)}</span><button type="button" class="btn ghost sm" data-copy="{H.escape(text)}">Copy</button></div><pre>{H.escape(text)}</pre></div>'  # noqa: E731
    got = lambda x: f'<div class="bt-ui a-got" aria-hidden="true"><span>{x}</span></div>'  # noqa: E731
    step = lambda i, t, p, ui, note: f'<article class="bt-2"><span class="hs-n">{i}</span><h3>{t}</h3><p>{p}</p>{ui}<p class="a-note">{note}</p></article>'  # noqa: E731
    return f'''<section id="connect-sec" class="band-gray a-setup" aria-labelledby="con-title"><div class="wrap">
<header class="head"><p class="tag">{ico("i-link")}Setup, {H.escape(A["time"])}</p><h2 id="con-title">How do I connect Capybaroar <span>to {N}?</span></h2><p>You copy one link from Capybaroar and paste it into {N}. Every plan has it.</p></header>
<div class="bt">
{step(1, "Copy your link", "In Capybaroar, open <b>Settings</b>, then <b>API and MCP</b>, and press <b>New key</b>. Copy the <b>MCP link</b>.", f'<div class="bt-ui" aria-hidden="true">{key_view()}</div>', "Keep it private, because anyone with the link can post as you.")}
{step(2, H.escape(A["title"]), A["body"], copy(A["where"], A["code"]) + got(f'{CAPY}<b>Capybaroar</b>{SP}{tag(CK + "Connected", "g")}'), H.escape(A["note"]))}
{step(3, "Ask for something", "Write the job in your <b>AI Agent</b> node in plain words, then run the workflow once to see it work." if key == "n8n" else f"Start a new session in {N} and ask in plain words. It saves drafts unless you ask it to schedule.", copy("Your first ask", prompt, "say") + got(f'{logo(key)}<span>{"Done. Your new posts are in the queue." if key == "n8n" else "Done. Your drafts are on the calendar, ready for you to check."}</span>'), "Then turn the workflow on, and it runs by itself." if key == "n8n" else "The posts show up on your calendar, where you can change anything." if key in KIND else "Swap in your own topic. Your drafts show up on the calendar.")}
</div>
<div class="nets-foot"><a class="btn" href="https://app.capybaroar.com/settings?tab=api">Get my MCP link{ico("i-arrow")}</a></div>
</div></section>'''


# ---------- Every AI and every network ----------
NETS = [('instagram', 'Instagram'), ('tiktok', 'TikTok'), ('youtube', 'YouTube'), ('facebook', 'Facebook'), ('linkedin', 'LinkedIn'), ('linkedin-page', 'LinkedIn Pages'), ('x', 'X'), ('threads', 'Threads'), ('pinterest', 'Pinterest'), ('bluesky', 'Bluesky'), ('mastodon', 'Mastodon'), ('discord', 'Discord'), ('telegram', 'Telegram'), ('wordpress', 'WordPress')]


def everywhere(current=None):
    ai = ''.join(f'<li><a href="{A.get("href") or "/" + k}"{" aria-current=true" if k == current else ""}>{logo(k)}{H.escape(A["name"])}</a></li>' for k, A in DATA['agents'].items())
    nets = ''.join(f'<li><span>{n(k)}{t}</span></li>' for k, t in NETS)
    return f'''<section class="a-every" aria-label="AI apps and networks"><div class="wrap"><div class="bt">
<article class="bt-3"><p class="tag">{ico("i-bot")}AI apps</p><h2>One link. <span>Every AI you use.</span></h2><p>The same link works in all of these, so your team can each use their favorite. Pick one for its setup steps.</p><ul class="a-grid">{ai}</ul></article>
<article class="bt-3"><p class="tag">{ico("i-send")}Networks</p><h2>One account. <span>All 14 networks.</span></h2><p>Connect your channels in Capybaroar once. Posts go out at the time you set, even after you close the chat.</p><ul class="a-grid">{nets}</ul></article>
</div></div></section>'''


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
