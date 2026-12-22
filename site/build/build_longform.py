"""Long-form blog posts: guides, tutorials, definitions, templates, reviews and pricing pages.

Each post is one Markdown file in site/build/listicles/longform/<slug>.md, with front matter on top. build_listicles.py
runs this file, then treats the posts like any other: the publish gate, the blog index, related posts, covers and the
sitemap. docs/blog-longform.md has the front matter fields, the blocks and the writing rules.

Only the standard library: the publish job on GitHub runs plain Python."""

LF_DIR = os.path.join(LX, 'longform')
FAMILY = json.load(open(os.path.join(LX, 'family.json')))
KINDS = {'guide': 'Guide', 'tutorial': 'Tutorial', 'definition': 'Definition', 'template': 'Templates', 'review': 'Review', 'pricing': 'Pricing'}
CHAR_LIMITS = {'linkedin': 3000, 'instagram': 2200, 'facebook': 63206, 'threads': 500, 'tiktok': 2200, 'youtube': 5000, 'x': 280,
               'pinterest': 500, 'bluesky': 300, 'mastodon': 500, 'discord': 2000}
LF_LEAF = {'capy', 'product', 'pricing', 'facts', 'shot', 'tool', 'agent'}
LF_BLOCK = {'answer', 'note', 'copy', 'prompt', 'checklist', 'bars', 'code'}


def lf_load():
    out = []
    for f in sorted(glob.glob(os.path.join(LF_DIR, '*.md'))):
        slug = os.path.basename(f)[:-3]
        raw = open(f, encoding='utf-8').read()
        m = re.match(r'---\n(.*?)\n---\n(.*)\Z', raw, re.S)
        assert m, f'{slug}: no front matter'
        p = {'slug': slug, 'items': [], 'longform': True}
        for line in m.group(1).split('\n'):
            if line.strip():
                k, _, v = line.partition(':')
                p[k.strip()] = v.strip()
        try:
            p['cover'] = json.loads(p['cover'])
        except (KeyError, ValueError) as e:
            raise SystemExit(f'{slug}: bad cover ({e})')
        assert p.get('kind') in KINDS, f'{slug}: kind must be one of {", ".join(KINDS)}'
        for need in ('title', 'desc', 'keyword', 'heroAlt'):
            assert p.get(need), f'{slug}: {need} is missing'
        p['tags'] = [t.strip() for t in p.get('tags', '').split(',') if t.strip()]
        p['noun'] = 'guides'
        body = m.group(2).strip()
        body, _, faq_md = body.partition('\n## FAQ\n')
        p['body_md'] = body.strip()
        p['faq_md'] = [(q.strip(), ' '.join(a.split())) for q, a in re.findall(r'^### (.+?)\n(.*?)(?=^### |\Z)', faq_md, re.S | re.M)]
        assert p['faq_md'], f'{slug}: no FAQ'
        out.append(p)
    return out


# ---------- Markdown ----------
def lf_link(label, href):
    """label is already escaped; href is raw."""
    if href.startswith('#'):
        return f'<a href="{esc(href)}">{label}</a>'
    if href.startswith('/'):
        path = href.partition('#')[0].partition('?')[0].rstrip('/')
        if path.startswith(('/blog/', '/articles/')):
            # A link to a post that isn't out yet stays plain text, and turns into a link once that post is live.
            return f'<a href="{esc(href)}">{label}</a>' if path in LIVE_PATHS else label
        return f'<a href="{esc(utm(href))}">{label}</a>'
    if any(href.startswith(x['url']) for x in FAMILY.values()):
        return f'<a href="{esc(href)}{"&amp;" if "?" in href else "?"}utm_source=capybaroar&amp;utm_medium=blog" target="_blank" rel="noopener">{label}</a>'
    if re.match(r'https://(docs\.|app\.)?capybaroar\.com', href):
        return f'<a href="{esc(utm(href))}">{label}</a>'
    return f'<a href="{esc(href)}" rel="nofollow noopener" target="_blank">{label}</a>'


def lf_inline(t):
    """**bold**, *italic*, `code` and [links](url). Everything else is escaped."""
    codes = []

    def keep(m):
        codes.append(f'<code>{H.escape(m.group(1), quote=False)}</code>')
        return f'\x00{len(codes) - 1}\x00'
    t = re.sub(r'`([^`]+)`', keep, t)
    t = H.escape(t, quote=False)
    t = re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', lambda m: lf_link(m.group(1), H.unescape(m.group(2))), t)
    t = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', t)
    t = re.sub(r'(?<![\w*])\*([^*\n]+?)\*(?![\w*])', r'<em>\1</em>', t)
    return re.sub(r'\x00(\d+)\x00', lambda m: codes[int(m.group(1))], t)


def lf_table(rows):
    cells = [[c.strip() for c in r.strip().strip('|').split('|')] for r in rows]
    head, body = cells[0], cells[2:]
    th = ''.join(f'<th scope="col">{lf_inline(c)}</th>' for c in head)
    tr = ''.join('<tr>' + ''.join((f'<th scope="row">{lf_inline(c)}</th>' if i == 0 else f'<td>{lf_inline(c)}</td>') for i, c in enumerate(r)) + '</tr>' for r in body)
    fit = ' lf-fit' if len(head) < 4 else ''  # up to 3 columns fit a phone, so nothing hides off to the side
    return f'<div class="scroll"><table class="cmp lf-table{fit}"><thead><tr>{th}</tr></thead><tbody>{tr}</tbody></table></div>'


def lf_md(md, p, top=True):
    """The Markdown subset the posts use, plus the ::blocks. top: collect H2s for the contents list."""
    out, L, i = [], md.split('\n'), 0
    while i < len(L):
        s = L[i].rstrip()
        if not s.strip():
            i += 1
            continue
        if s.startswith('::'):
            name, _, arg = s[2:].strip().partition(' ')
            if name in LF_LEAF:
                out.append(lf_leaf(name, arg.strip(), p))
                i += 1
                continue
            assert name in LF_BLOCK, f'{p["slug"]}: unknown block ::{name}'
            j = i + 1
            while j < len(L) and L[j].strip() != '::end':
                j += 1
            assert j < len(L), f'{p["slug"]}: ::{name} has no ::end'
            out.append(lf_block(name, arg.strip(), '\n'.join(L[i + 1:j]).strip('\n'), p))
            i = j + 1
            continue
        m = re.match(r'(#{2,4}) (.+)', s)
        if m:
            n, t = len(m.group(1)), m.group(2).strip()
            hid = slugify(re.sub(r'[*`]', '', t))[:60].strip('-')
            if top and n == 2:
                p['_h2'].append((hid, re.sub(r'[*`]', '', t)))
            out.append(f'<h{n} id="{hid}">{lf_inline(t)}</h{n}>')
            i += 1
            continue
        if s.lstrip().startswith('|') and i + 1 < len(L) and re.match(r'\s*\|?[\s:|-]+\|?\s*$', L[i + 1]):
            j = i
            while j < len(L) and L[j].lstrip().startswith('|'):
                j += 1
            out.append(lf_table(L[i:j]))
            i = j
            continue
        if re.match(r'(-|\d+\.) ', s):
            kind = 'ol' if s[0].isdigit() else 'ul'
            rx = r'\d+\. ' if kind == 'ol' else r'- '
            items = []
            while i < len(L):
                if re.match(rx, L[i]):
                    items.append([re.sub(rx, '', L[i], count=1)])
                elif L[i].startswith('   ') and L[i].strip() and items:
                    items[-1].append(L[i].strip())
                elif not L[i].strip() and i + 1 < len(L) and (re.match(rx, L[i + 1]) or L[i + 1].startswith('   ')):
                    pass
                else:
                    break
                i += 1
            li = ''
            for it in items:
                sub = [x[2:] for x in it[1:] if x.startswith('- ')]
                text = ' '.join(x for x in it if not x.startswith('- '))
                li += f'<li><div>{lf_inline(text)}' + (('<ul>' + ''.join(f'<li>{lf_inline(x)}</li>' for x in sub) + '</ul>') if sub else '') + '</div></li>'
            out.append(f'<ol class="lf-steps">{li}</ol>' if kind == 'ol' else f'<ul>{li.replace("<li><div>", "<li>").replace("</div></li>", "</li>")}</ul>')
            continue
        para = [s.strip()]
        i += 1
        while i < len(L) and L[i].strip() and not re.match(r'(#{2,4} |::|- |\d+\. |\s*\|)', L[i]):
            para.append(L[i].strip())
            i += 1
        out.append(f'<p>{lf_inline(" ".join(para))}</p>')
    return '\n'.join(out)


# ---------- Blocks ----------
def lf_net(n):
    return f'<svg class="lf-net" viewBox="0 0 24 24" aria-hidden="true"><use href="#n-{n}"/></svg>'


def lf_holes(text):
    """[Things to fill in] get a yellow mark, so people see what to change."""
    return re.sub(r'\[([^\[\]\n]{1,160})\]', r'<mark>[\1]</mark>', H.escape(text, quote=False))


def lf_block(name, arg, inner, p):
    if name == 'answer':
        return f'<div class="lf-answer"><p class="lf-label">{esc(arg or "Short answer")}</p>{lf_md(inner, p, False)}</div>'
    if name == 'note':
        return f'<div class="lf-note">{f"<p class=lf-label>{esc(arg)}</p>" if arg else ""}{lf_md(inner, p, False)}</div>'
    if name in ('copy', 'prompt'):
        title, _, net = (x.strip() for x in arg.partition('|'))
        icon = lf_net(net) if net in CHAR_LIMITS else '<svg class="ico" aria-hidden="true"><use href="#i-spark"/></svg>' if name == 'prompt' else ''
        count = ''
        if net in CHAR_LIMITS:
            count = f'<span class="lf-count">{len(inner):,} of {CHAR_LIMITS[net]:,} characters</span>'
        return (f'<figure class="lf-copy{" lf-prompt" if name == "prompt" else ""}"><figcaption>{icon}<b>{esc(title or ("Prompt" if name == "prompt" else "Template"))}</b>{count}'
                f'<button class="lf-cp" type="button">Copy</button></figcaption><div class="lf-text">{lf_holes(inner)}</div></figure>')
    if name == 'code':
        return f'<figure class="lf-copy lf-code"><figcaption><b>{esc(arg or "Code")}</b><button class="lf-cp" type="button">Copy</button></figcaption><pre class="lf-text"><code>{H.escape(inner, quote=False)}</code></pre></figure>'
    if name == 'checklist':
        li = ''.join(f'<li><label><input type="checkbox"><span>{lf_inline(x[2:].strip())}</span></label></li>' for x in inner.split('\n') if x.startswith('- '))
        return f'<div class="lf-check"><p class="lf-label">{esc(arg or "Checklist")}</p><ul>{li}</ul></div>'
    # bars: "Label | 4.2" lines. arg: title | unit | source text | source url
    title, unit, src, url = [x.strip() for x in (arg.split('|') + ['', '', ''])[:4]]
    rows = [[c.strip() for c in r.split('|')] for r in inner.split('\n') if '|' in r]
    top = max(float(v.replace(',', '')) for _, v in rows)
    tr = ''.join(f'<tr><th scope="row">{esc(a)}</th><td><i style="width:{max(1.5, float(v.replace(",", "")) / top * 100):.1f}%"></i><span>{esc(unit if unit == "$" else "")}{esc(v)}{esc("" if unit == "$" else unit if unit == "%" else " " + unit if unit else "")}</span></td></tr>' for a, v in rows)
    credit = f'<figcaption>Source: <a href="{esc(url)}" rel="nofollow noopener" target="_blank">{esc(src)}</a></figcaption>' if url else f'<figcaption>Source: {esc(src)}</figcaption>' if src else ''
    return f'<figure class="lf-bars"><p class="lf-label">{esc(title)}</p><table><caption class="sr">{esc(title)}</caption><tbody>{tr}</tbody></table>{credit}</figure>'


def lf_leaf(name, arg, p):
    a = [x.strip() for x in arg.split('|')]
    if name == 'capy':
        # ::capy calendar | Heading | One or two sentences | /page-to-link | Link label
        kind, head, text, href, label = (a + [''] * 5)[:5]
        src, w, h, alt = APP_SHOTS[kind]
        more = f'<a class="lf-more" href="{esc(utm(href))}">{esc(label or "See how it works")}</a>' if href else ''
        return (f'<aside class="lf-capy dots" aria-label="{esc(head)}"><div class="lf-ct"><p class="lf-h">{logo("capybaroar", 28)}<b>{esc(head)}</b></p><p>{lf_inline(text)}</p>'
                f'<p class="lf-act"><a class="btn sm" href="{SIGNUP_URL}">Try it free for 14 days</a>{more}</p></div>'
                f'<div class="lf-cs"><img src="{src}" width="{w}" height="{h}" alt="{esc(alt)}" loading="lazy" decoding="async"></div></aside>')
    if name == 'product':
        x = FAMILY[a[0]]
        url = f'{x["url"]}/?utm_source=capybaroar&amp;utm_medium=blog'
        return (f'<aside class="lf-fam" aria-label="{x["name"]}"><img src="/img/family/{a[0]}.png" alt="" width="44" height="44" loading="lazy"><div><p class="lf-h"><b>{x["name"]}</b><span>From the team behind Capybaroar</span></p>'
                f'<p>{lf_inline(a[1]) if len(a) > 1 and a[1] else ""} {esc(x["what"])}</p><p class="lf-act"><a class="btn ghost sm" href="{url}" target="_blank" rel="noopener">{x["cta"]}</a><small>{esc(x["price"])}</small></p></div></aside>')
    if name == 'tool':
        # ::tool character-counter | Free character counter | What it helps with
        assert os.path.exists(P + 'tools/' + a[0] + '.html'), f'{p["slug"]}: no free tool {a[0]}'
        return f'<a class="lf-tool" href="{utm("/tools/" + a[0])}"><span><b>{esc(a[1])}</b>{esc(a[2]) if len(a) > 2 else ""}</span><em>Free tool</em></a>'
    if name == 'agent':
        return agent_card(p)
    if name == 'shot':
        return shot(a[0], a[1] if len(a) > 1 else 'home')
    if name == 'pricing':
        f = FACTS[a[0]]
        lines = ''.join(f'<li>{esc(x)}</li>' for x in PRICING[a[0]]['lines'])
        when = f.get('captured', MONTH) if a[0] != 'capybaroar' else 'December 2026'
        return (f'<div class="lf-price"><p class="lf-h">{logo(a[0], 28)}<b>{esc(f["name"])} plans</b></p><ul>{lines}</ul>'
                f'<p class="lf-when">From <a href="{esc(f["pricing"])}"{"" if a[0] == "capybaroar" else " rel=\"nofollow noopener\" target=\"_blank\""}>{esc(f["name"])}\'s pricing page</a>, {when}. Prices change, so check the page before you buy.</p></div>')
    # facts: one table for 2 to 4 tools, straight from facts.json
    ids = [x.strip() for x in arg.split(',')]
    rows = [('Starting price', lambda t: PRICING[t]['start'] if t in PRICING else FACTS[t].get('priceShort')), ('Free plan', lambda t: FACTS[t].get('freeLine') or 'No'),
            ('Free trial', lambda t: FACTS[t].get('trialShort') or 'None listed'), ('AI', lambda t: FACTS[t].get('ai')), ('Claude or ChatGPT (MCP)', lambda t: FACTS[t].get('mcp') or 'Not listed'),
            ('Approvals', lambda t: FACTS[t].get('approvals') or 'Not listed'), ('Inbox', lambda t: FACTS[t].get('inbox') or 'Not listed'), ('Mobile app', lambda t: FACTS[t].get('mobileApp') or 'Not listed')]
    th = ''.join(f'<th scope="col"><span class="lf-tn">{logo(t, 20)}{esc(FACTS[t]["name"])}</span></th>' for t in ids)
    tr = ''.join(f'<tr><th scope="row">{r}</th>' + ''.join(f'<td>{esc(re.sub("<[^>]+>", "", str(fn(t) or "Not listed")))}</td>' for t in ids) + '</tr>' for r, fn in rows)
    return f'<div class="scroll"><table class="cmp lf-table lf-facts"><thead><tr><td></td>{th}</tr></thead><tbody>{tr}</tbody></table></div><p class="lf-when">From each tool\'s own site, {MONTH}.</p>'


# ---------- The article ----------
def lf_article(p):
    p['_h2'] = []
    p['faqs'] = [(q, lf_inline(a)) for q, a in p['faq_md']]
    body = lf_md(p['body_md'], p)
    qa = ''.join(f'<h3>{esc(q)}</h3>\n<p>{a}</p>\n' for q, a in p['faqs'])
    return f'{body}\n<h2 id="faq">Frequently asked questions</h2>\n{qa}{ready(p)}'


def lf_toc(p):
    rows = p['_h2'] + [('faq', 'Frequently asked questions'), ('related', 'Related Posts')]
    li = ''.join(f'<li><a href="#{a}">{esc(b)}</a></li>' for a, b in rows)
    return f'<aside class="lx-toc"><details open><summary>Jump to</summary><nav aria-label="Jump links"><ol>{li}</ol></nav></details></aside>'


LF_STOP = set('a an and are as at be best by can do does for from get how in into is it of on or that the their them this to use using vs what when who why with without you your guide 2027 social media post posts tools tool features pricing pros cons review'.split())


def lf_words(p):
    """What a post is about, for related posts: its slug's words, tags and tools."""
    if '_kw' not in p:
        p['_kw'] = {w for w in p['slug'].split('-') if w not in LF_STOP and len(w) > 1} | {'#' + t for t in p.get('tags', [])} | {it['id'] for it in p['items'][:8]} | ({p['tool']} if p.get('tool') else set())
        p['_kw'] |= {'#' + w for w in list(p['_kw'])} if not p.get('longform') else set()
    return p['_kw']


def lf_related(p):
    if not hasattr(lf_related, 'idf'):
        n = {}
        for q in POSTS:
            for w in lf_words(q):
                n[w] = n.get(w, 0) + 1
        lf_related.idf = {w: 1 / (1 + c) ** .5 for w, c in n.items()}
    mine = lf_words(p)
    scored = sorted(((-sum(lf_related.idf.get(w, 0) for w in mine & lf_words(q)), q['slug'], q) for q in POSTS if q is not p), key=lambda x: x[:2])
    return [q for _, _, q in scored[:6]]


LF_JS = '''<script>(function(){
document.addEventListener('click',function(e){var b=e.target.closest('.lf-cp');if(!b)return;
var t=b.closest('.lf-copy').querySelector('.lf-text').textContent;
var done=function(){b.textContent='Copied';b.classList.add('on');setTimeout(function(){b.textContent='Copy';b.classList.remove('on')},1800)};
if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(done,function(){sel()})}else sel();
function sel(){var r=document.createRange();r.selectNodeContents(b.closest('.lf-copy').querySelector('.lf-text'));var s=getSelection();s.removeAllRanges();s.addRange(r);b.textContent='Selected'}
});})();</script>'''
