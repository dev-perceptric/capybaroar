#!/usr/bin/env python3
"""Checks the long-form posts in site/build/listicles/longform against docs/blog-longform.md.

  python3 site/build/check_longform.py [slug ...] [--facts folder]

Errors (E) must be fixed. Warnings (W) are worth a look. --facts names a folder of extra .md fact packs to check
numbers and links against (they are working files, so they are not kept in the repo).
"""
import glob, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
LF = os.path.join(HERE, 'listicles', 'longform')
PUB = os.path.join(ROOT, 'site', 'public')
args = sys.argv[1:]
packs = []
if '--facts' in args:
    i = args.index('--facts'); packs = glob.glob(os.path.join(args[i + 1], '*.md')); del args[i:i + 2]
quiet = '-q' in args
args = [a for a in args if a != '-q']

read = lambda p: open(p, encoding='utf-8', errors='ignore').read()
SRC = ''.join(read(p) for p in packs)
for n in ('facts.json', 'pricing.json', 'family.json'):
    p = os.path.join(HERE, 'listicles', n)
    if os.path.exists(p): SRC += read(p)
SRC += read(os.path.join(ROOT, 'src', 'lib', 'networks.ts')) if os.path.exists(os.path.join(ROOT, 'src', 'lib', 'networks.ts')) else ''
SRCN = re.sub(r'(?<=\d),(?=\d{3})', '', SRC)
FACTS = json.loads(read(os.path.join(HERE, 'listicles', 'facts.json'))) if os.path.exists(os.path.join(HERE, 'listicles', 'facts.json')) else {}
PRICES = json.loads(read(os.path.join(HERE, 'listicles', 'pricing.json'))) if os.path.exists(os.path.join(HERE, 'listicles', 'pricing.json')) else {}
FAMILY = json.loads(read(os.path.join(HERE, 'listicles', 'family.json')))
PLAN = set(re.findall(r'\| `([a-z0-9-]+)` \|', ''.join(read(p) for p in glob.glob(os.path.join(ROOT, 'docs', '*plan*.md')))))
PAGES = set()
for d, _, fs in os.walk(PUB):
    for f in fs:
        if f.endswith('.html'): PAGES.add('/' + os.path.relpath(os.path.join(d, f), PUB)[:-5].replace('index', '').rstrip('/'))
SLUGS = {os.path.basename(p)[:-3] for p in glob.glob(LF + '/*.md')} | {os.path.basename(p)[:-3] for p in glob.glob(os.path.join(HERE, 'listicles', 'posts', '*.py'))}

BAN = r'''quietly|delv(?:e|es|ing)|unlock(?:s|ed|ing)?|leverag(?:e|es|ed|ing)|seamless(?:ly)?|robust|game[- ]chang(?:er|ers|ing)|supercharg(?:e|es|ed|ing)|elevat(?:e|es|ing)|effortless(?:ly)?|streamlin(?:e|es|ed|ing)|empower(?:s|ed|ing)?|harness(?:es|ing)?|foster(?:s|ing)?|crucial|pivotal|furthermore|moreover|obviously|simply|tapestry|testament|paramount|utiliz(?:e|es|ing)|cutting[- ]edge|ever[- ]evolving|landscape of|in today's|great question|let's dive|dive in(?:to)?|i hope this helps|here's the thing|the truth is|in conclusion|ultimately|at the end of the day|worth noting|important to note|when it comes to|rest assured|look no further|plain and simple|take .{2,20} to the next level|bread and butter|secret sauce|holy grail|silver bullet|needle[- ]mov(?:er|ing)|move the needle|no-brainer|deep dive|key takeaways?|in this (?:article|guide|post),? (?:we|you|i)'''
CONTRAST = [r"\b(?:isn't|aren't|is not|are not|wasn't|it's not|doesn't mean|not about)\b[^.?!\n]{2,70}[,;.] (?:it's|it is|they're|they are|it means|that's) ", r'\bnot (?:just|only|merely)\b[^.?!\n]{1,80}\bbut\b', r",\s+not\s+(?:a|an|the|your|their|because|by|for|to|from|in|on|with|as)?\s*[\w' -]{2,40}[.!?]", r'\bless about\b.{2,40}\bmore about\b']
TEST = r"\b(?:we|i|our team) (?:tested|tried|used it|ran (?:a|the) tests?|put it through|spent \d+)|in our (?:tests?|testing|experience)|hands-on (?:test|review)|our (?:clients|customers) (?:saw|report|tell)|customers love|users love|trusted by"

# ---------- headings for search ----------
STOP = set('a an the to of for in on with and or is are be how what why when where which who your you my our we do does did it its at by from as vs that this these those can should will i up out into about 2027 2026 much many'.split())
GENERIC = set('social media post content tool guide'.split())
VERBS = 'Let|Don\'t|Stop|Give|Keep|Make|Go|Put|Say|Ask|Answer|Write|Choose|Pick|Send|Try|Turn|Build|Look|Read|Tell|Show|Add|Find|Agree|Draw|Fill|Decide|Learn|Create|Connect|Reach|Get|Bring|Take|Begin|Set|Start|Use|Invite|Remember|Avoid|Move|Run|Test|Save|Book|Open|Follow|Treat|Leave|Know|Introduce|Teach|Sell|Expect|Adjust|Compare|Pair|Name|Match|Collect|Reply|Work|Spend|Come|Hand|Pull|Swap|Aim'
BRANDS = {'socialpilot', 'socialbee', 'contentstudio'}
def stem(w):
    w = w.lower().replace("'s", '')
    w = re.sub(r'(ies|ied)$', 'y', w)
    w = re.sub(r's$', '', w) if len(w) > 3 and not w.endswith('ss') else w
    return w if len(w) <= 5 or w in BRANDS else w[:5]
def toks(t): return {stem(w) for w in re.findall(r"[A-Za-z0-9']+", t) if w.lower() not in STOP}
def heads(fm, b):
    """SEO checks on the title, the opening and the headings."""
    E, W = [], []
    kw = toks(fm.get('keyword', '')); title = fm.get('title', '')
    miss = kw - toks(title)
    if miss: E.append(f"title is missing words of the keyword \"{fm.get('keyword')}\": {', '.join(sorted(miss))}")
    if len(title) > 65: W.append(f'title is {len(title)} characters, Google cuts it after about 60')
    if len(kw - toks(fm.get('desc', ''))) > len(kw) * .4: W.append('desc does not carry the keyword')
    first = ' '.join(re.sub(r'^::.*$|\]\([^)]*\)', ' ', b, flags=re.M).split()[:110])
    if len(kw - toks(first)) > len(kw) * .35: E.append('the keyword is not in the first 100 words')
    h2 = [x.strip() for x in re.findall(r'^## (.+)$', b, re.M) if x.strip() not in ('FAQ', 'Conclusion')]
    topic = (kw | toks(title) | toks(fm.get('tags', '').replace(',', ' ')) | toks(fm.get('tool', ''))) - {stem(g) for g in GENERIC} | (kw if not kw - {stem(g) for g in GENERIC} else set())
    phrase = [x for x in h2 if len(toks(x) & kw) >= max(1, round(len(kw) * .6))]
    if len(phrase) < 2: E.append(f'only {len(phrase)} ## headings carry the keyword, use at least 2')
    if len(h2) > 4 and sum(fm.get('keyword', '').lower() in x.lower() for x in h2) > len(h2) * .7: W.append('nearly every ## repeats the exact keyword, vary a few')
    asks = sum(x.endswith('?') for x in h2)
    if asks > 4: W.append(f'{asks} ## headings are questions, keep 1 to 4 and make the rest plain labels')
    if len(set(x.lower() for x in h2)) < len(h2): E.append('two ## headings are the same')
    for x in h2:
        if not toks(x) & (topic | {stem(g) for g in GENERIC}): E.append(f'heading does not name its topic: "{x}"')
        elif not toks(x) & topic: W.append(f'heading is general, name the topic: "{x}"')
        if re.match(rf'(?:{VERBS})\b', x): E.append(f'heading is a command, use a search form (How to..., What Is...): "{x}"')
        if x[-1] in '.!': E.append(f'heading ends with punctuation: "{x}"')
        if len(x) > 70: W.append(f'heading is {len(x)} characters: "{x}"')
        if re.search(r', (?:explained|then|and|so|first|kindly|with|day by day)\b', x): W.append(f'heading has a tail after a comma: "{x}"')
    if '## FAQ' in b:
        for q in re.findall(r'^### (.+)$', b.split('## FAQ', 1)[1], re.M):
            if not toks(q) & (topic | kw): W.append(f'FAQ question does not name the topic: "{q}"')
    return E, W

def body_plain(b):
    b = re.sub(r'^::(?:code)\b.*?^::end$', '', b, flags=re.S | re.M)
    return b

def check(slug):
    E, W = [], []
    t = read(os.path.join(LF, slug + '.md'))
    m = re.match(r'---\n(.*?)\n---\n(.*)', t, re.S)
    if not m: return ['no front matter'], []
    fm = dict(re.findall(r'^([\w]+):\s*(.*)$', m.group(1), re.M)); b = m.group(2)
    for k in ('title', 'desc', 'keyword', 'kind', 'tags', 'cover', 'publish', 'product'):
        if not fm.get(k): E.append(f'front matter: {k} is missing')
    if len(fm.get('title', '')) > 78: E.append(f"title is {len(fm['title'])} characters, keep it under 70")
    n = len(fm.get('desc', ''))
    if not 100 <= n <= 170: E.append(f'desc is {n} characters, aim for 120 to 160')
    try: json.loads(fm.get('cover', ''))
    except Exception: E.append('cover is not JSON')
    if fm.get('kind') in ('review', 'pricing') and not fm.get('tool'): E.append('reviews and pricing posts need tool:')
    noprompt = re.sub(r'^::(?:code|prompt|copy)\b.*?^::end$', '', b, flags=re.S | re.M)
    prose = re.sub(r'\]\([^)]*\)', ']', re.sub(r'`[^`]*`', '', noprompt))
    words = len(re.findall(r"[A-Za-z0-9'$%]+", re.sub(r'\]\([^)]*\)', ']', b)))
    lo, hi = {'definition': (600, 1300), 'template': (800, 3200), 'pricing': (600, 1400), 'tutorial': (600, 1700), 'review': (850, 1900)}.get(fm.get('kind'), (800, 2400))
    if words < lo: E.append(f'{words} words, needs at least {lo}')
    if words > hi: W.append(f'{words} words, a bit long (over {hi})')
    # Blocks
    op = re.findall(r'^::(answer|note|copy|prompt|checklist|bars|code)\b', b, re.M)
    if len(op) != len(re.findall(r'^::end$', b, re.M)): E.append('a block is missing its ::end')
    for k in re.findall(r'^::([\w-]+)', b, re.M):
        if k not in ('answer', 'note', 'copy', 'prompt', 'checklist', 'bars', 'code', 'capy', 'product', 'tool', 'agent', 'shot', 'pricing', 'facts', 'end'): E.append(f'unknown block ::{k}')
    if op.count('answer') != 1: E.append('needs one ::answer block')
    for u in re.findall(r'^::bars [^|\n]*\|([^|\n]*)', b, re.M):
        if len(u.strip()) > 8: E.append(f'bars unit "{u.strip()}" is too long for a phone, put it in the title')
    if len(re.findall(r'^::capy ', b, re.M)) != 1 and 'capybaroar' not in slug: E.append('needs one ::capy card')
    pr = re.findall(r'^::product ([\w-]+) \| (.+)$', b, re.M)
    if len(pr) != 1: E.append('needs one ::product card')
    for p, line in pr:
        if p not in FAMILY: E.append(f'unknown product {p}')
        if len(line.split()) < 8: W.append('the ::product sentence is too short to tie it to the topic')
        if fm.get('product') != p: E.append(f"product: in the front matter says {fm.get('product')}, the card says {p}")
    for line in re.findall(r'^::capy (.+)$', b, re.M):
        q = [x.strip() for x in line.split('|')]
        if len(q) != 5: E.append('::capy needs 5 parts: screen | Heading | Text | /page | Link label')
        elif q[0] not in ('calendar', 'week', 'composer', 'inbox', 'agent', 'analytics', 'approvals'): E.append(f'unknown ::capy screen {q[0]}')
        elif q[3] not in PAGES: E.append(f'::capy page {q[3]} does not exist')
    for line in re.findall(r'^::tool (.+)$', b, re.M):
        if '/tools/' + line.split('|')[0].strip() not in PAGES: E.append(f"no free tool called {line.split('|')[0].strip()}")
    for i in re.findall(r'^::pricing ([\w-]+)', b, re.M):
        if i not in PRICES: E.append(f'::pricing {i}: not in pricing.json')
    for l in re.findall(r'^::facts (.+)$', b, re.M):
        for i in l.split(','):
            if i.strip() not in FACTS: E.append(f'::facts {i.strip()}: not in facts.json')
    if len(re.findall(r'[Cc]apybaroar', b)) < 3: E.append('mention Capybaroar at least 3 times')
    if 'capybaroar.com/signup' in b: W.append('link to our own site pages with /page')
    e, w = heads(fm, b); E += e; W += w
    # Shape
    h2 = re.findall(r'^## (.+)$', b, re.M)
    if len(h2) < 4: E.append('needs at least 4 sections')
    for x in h2:
        if re.fullmatch(r'(where to start|where to go (?:from here|next)|next steps?|final thoughts|wrapping up|getting started|start here|the bottom line|your next steps?)', x.strip(), re.I): E.append(f'heading "{x}" is used on too many posts, write one that belongs to this post')
    if re.match(r'(by the end of|this guide|in this|after reading)', b.strip(), re.I): W.append('this opening is used on other posts, try one that belongs to this topic')
    # A table needs its header line and the |---| line under it. A blank line inside a table breaks it in two.
    plain = re.sub(r'^::(?:bars|copy|prompt|code)\b.*?^::end$', '', b, flags=re.S | re.M)
    for x in re.findall(r'(?:^\|.*\n?)+', plain, re.M):
        r = x.strip().split('\n')
        if len(r) < 3 or not re.fullmatch(r'\|[\s:|-]+\|', r[1].strip()): E.append(f'broken table (blank line inside, or no |---| line): "{r[0][:60]}"')
        elif len({len(re.findall(r'(?<!\\)\|', y)) for y in r}) > 1: E.append(f'table rows have different numbers of columns: "{r[0][:60]}"')
    if '## FAQ' not in b: E.append('needs a ## FAQ section')
    else:
        q = re.findall(r'^### (.+)$', b.split('## FAQ', 1)[1], re.M)
        if not 3 <= len(q) <= 6: E.append(f'FAQ has {len(q)} questions, use 3 to 5')
        for x in q:
            if not x.endswith('?'): W.append(f'FAQ heading is not a question: {x}')
    if re.search(r'^# ', b, re.M): E.append('no # heading, the title is added for you')
    if b.lstrip().startswith(('#', '::', '-')): E.append('start with an opening paragraph')
    # Words
    if re.search('[—–]', t): E.append('long dash: ' + ' / '.join(x.strip() for x in re.findall(r'.{0,25}[—–].{0,25}', t)[:3]))
    if re.search(r'[\U0001F300-\U0001FAFF\u2600-\u27BF]', t): E.append('emoji')
    if re.search('[“”‘’]', t): E.append('curly quotes, use straight ones')
    for x in re.finditer(rf'\b(?:{BAN})\b', re.sub(r'^::(?:code)\b.*?^::end$', '', re.sub(r'https?://\S+', '', t), flags=re.S | re.M), re.I): E.append(f'banned: "{x.group(0)}"')
    for r in CONTRAST:
        for x in re.finditer(r, prose, re.I): (W if r.startswith(',') else E).append(f'"not X, Y" pattern: "{x.group(0).strip()[:110]}"')
    for x in re.finditer(TEST, b, re.I): E.append(f'claims we cannot make: "{x.group(0)}"')
    # none at all; code and spreadsheet formulas (Sheet!A:B, !=, !ok) don't match
    if re.search(r'''!(?=[\s"”')*]|$)''', b): E.append('exclamation point: ' + re.search(r'''.{0,30}!(?=[\s"”')*]|$)''', b)[0])
    caps = [x for x in re.findall(r'\b[A-Z]{5,}\b', prose) if x not in ('TIKTOK', 'LINKEDIN', 'HTTPS', 'MRR', 'JSON', 'OAUTH', 'ISPOR', 'CORS', 'BLUF', 'SMART')]
    if caps: W.append('all caps: ' + ', '.join(sorted(set(caps))))
    opens = [p.split()[0] for p in re.findall(r'^(?![#:\-|>\d\s*])(.+)$', prose, re.M) if p.split()]
    # Links
    for lab, h in re.findall(r'\[([^\]]+)\]\(([^)\s]+)\)', b):
        if h.startswith('/'):
            p = h.split('#')[0].rstrip('/')
            if p.startswith('/blog/'):
                s = p[6:]
                if s not in SLUGS and s not in PLAN and p not in PAGES: E.append(f'link to a post that is not planned: {h}')
                if s == slug: E.append('links to itself')
            elif p not in PAGES: E.append(f'broken link {h}')
        elif h.startswith('http'):
            dom = re.sub(r'^https?://(www\.)?', '', h).rstrip('/')
            if packs and dom not in SRC and 'capybaroar.com' not in h and not any(f['url'].split('//')[-1].rstrip('/') in dom for f in FAMILY.values()): E.append(f'link not in the fact packs: {h}')
        else: E.append(f'odd link {h}')
    if len(re.findall(r'\]\(/(?!blog)', b)) < 1: W.append('link to at least one of our own pages')
    # Numbers
    if packs:
        clean = re.sub(r'^::(?:code|prompt|copy|capy|product)\b.*?(?:^::end$|$)', '', re.sub(r'https?://\S+', '', b), flags=re.S | re.M) if False else re.sub(r'https?://\S+', '', noprompt)
        for x in sorted(set(re.findall(r'\$\d[\d,]*(?:\.\d+)?', clean))):
            v = x.replace(',', '')
            if not re.search(re.escape(v) + r'(?!\d)', SRCN) and not re.search(r'(?<!\d)' + re.escape(v[1:]) + r'(?!\d)', SRCN): E.append(f'price not found in our facts: {x}')
        bad = []
        for x in sorted(set(re.findall(r'(?<![\w$.,])\d[\d,]*(?:\.\d+)?%?', clean))):
            v = x.replace(',', '').rstrip('.')
            try: f = float(v.rstrip('%'))
            except ValueError: continue
            if (f <= 31 and '%' not in v) or (2020 <= f <= 2030): continue
            if not re.search(r'(?<![\d.])' + re.escape(v.rstrip('%')) + r'(?!\d)', SRCN): bad.append(x)
        if bad: W.append('numbers not found in our facts, check each one: ' + ', '.join(bad[:14]))
    return E, W

if __name__ == '__main__':
    todo = args or sorted(os.path.basename(p)[:-3] for p in glob.glob(LF + '/*.md'))
    ne = nw = 0; titles = {}
    for s in todo:
        if not os.path.exists(os.path.join(LF, s + '.md')): print(f'{s}\n  E not written yet'); ne += 1; continue
        E, W = check(s)
        tt = re.search(r'^title:\s*(.*)$', read(os.path.join(LF, s + '.md')), re.M)
        if tt:
            if tt.group(1).lower() in titles: E.append(f'same title as {titles[tt.group(1).lower()]}')
            titles[tt.group(1).lower()] = s
        ne += len(E); nw += len(W)
        if E or (W and not quiet): print(s + ''.join(f'\n  E {x}' for x in dict.fromkeys(E)) + ('' if quiet else ''.join(f'\n  W {x}' for x in dict.fromkeys(W))))
    print(f'{len(todo)} posts, {ne} errors, {nw} warnings'); sys.exit(1 if ne else 0)
