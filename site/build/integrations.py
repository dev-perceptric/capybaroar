"""Every place Capybaroar connects to that has no page of its own. The menu, the logo rows and /integrations read this.

Only list what the live app can connect today: src/lib/networks.ts has more, but Slack, Tumblr, Vimeo and Lens need keys on
the server first, and Reddit, Google Business, Hashnode and Farcaster are paused (PAUSED). The logos are in public/img/nets/.
(id, name, what it posts)
"""
CHAT = [('telegram', 'Telegram', 'Messages to a channel or group'), ('line', 'LINE', 'Messages to everyone who follows you'), ('nostr', 'Nostr', 'Notes, pictures and videos')]
BLOGS = [('wordpress', 'WordPress', 'Blog posts with a picture'), ('ghost', 'Ghost', 'Blog posts, and emails to members'), ('shopify', 'Shopify', 'Articles on your store&rsquo;s blog'),
         ('webflow', 'Webflow', 'Posts on your site&rsquo;s blog'), ('beehiiv', 'beehiiv', 'Newsletter posts, on paid beehiiv plans'), ('devto', 'DEV', 'Articles for developers')]
EXTRA = {i: n for i, n, _ in CHAT + BLOGS}


def mark(i, size=20):
    return f'<img src="/img/nets/{i}.svg" alt="" width="{size}" height="{size}" loading="lazy">'


def link(i):
    return f'/integrations#{i}'
