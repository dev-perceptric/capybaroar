"""Landing page parts shared by every feature page and network page. Run from build_pages.py (exec), after its helpers.

- tour(rows): what the page is about, in three rows with a view of the app, and the rest as short lines.
- how_band(...): the four steps on a network page.

A landing page is: headline, one picture, the tour, questions, one closing card. The look is in public/sell.css.
Running cost: static files only, nothing added to the bill at Beta or Growth."""
import acts  # the AI demos
import sell  # the shared stylesheet's version
import views  # the detailed app views
import build_recook as recook_parts  # line figures and the headline background

LANDING_CSS = sell.CSS.strip()


# ---------------------------------------------------------------------------------------------------------------
# 1. Zigzag tour
# ---------------------------------------------------------------------------------------------------------------
def tour(rows, which, key=None):
    """The feature tour (views.py). which: the page's path, or its views with the page's key in cast.py."""
    return views.tiles(rows, views.VIEWS[which] if isinstance(which, str) else which, which if isinstance(which, str) else key)


# ---------------------------------------------------------------------------------------------------------------
# 2. How it works
# ---------------------------------------------------------------------------------------------------------------


HOW_FIG = {'sched': 'month', 'inbox': 'bubbles', 'ana': 'bricks', 'bio': 'doors', 'mcp': 'tokens', 'cal': 'month', 'queue': 'domino', 'bulk': 'bricks', 'media': 'doors',
           'auto': 'domino', 'reports': 'bricks', 'teams': 'doors', 'approve': 'bell', 'ai': 'tokens', 'agent': 'capy'}


def how_band(a, b, steps, figure):
    """How it works: the headline, and the steps in a row."""
    return f'''<section id="how" aria-labelledby="how-title">
<div class="wrap">
<header class="head"><h2 id="how-title">{a.rstrip('.')}</h2></header>
<ol class="h4">{''.join(f'<li><span>{i if i.startswith('<') else ico(i)}</span><h3>{t}</h3></li>' for i, t, _ in steps)}</ol>
</div>
</section>'''
