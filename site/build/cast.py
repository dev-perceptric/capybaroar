"""The made-up businesses in the site's demos and app views, so no two pages next to each other tell the same story.

BRANDS: each business with its posts, questions and pictures. PAGES: which one a page uses. use(key) picks it, and home_tiles.py,
views.py, ai_views.py and acts.py read it through b(). Pictures are in public/img/shots (from Unsplash, free for business use), so
a new one needs a file there. Keep post titles under 26 letters and short titles under 14, or they get cut on the calendar.

post keys: tease, how (a video), why, eve, now (the launch), promo, chill, fun. Each is (picture, title, short title)."""

BRANDS = {
    'stride': dict(name='Stride Lab', at='stridelab', kind='Running shoes', line='Shoes for city miles', me='shoe2', top='run', letter='S',
        ask='Our new running shoe drops on Friday. Plan and schedule the week around it.', launch='New shoe drop', season='Winter miles', third='Run club',
        post=dict(tease=('watch', 'Set your alarm', 'Set alarms'), how=('run', '400 stairs, one pair', '400 stairs'), why=('city', 'Made for city miles', 'City miles'), eve=('hike', 'We took them uphill', 'Uphill test'),
                  now=('shoe2', 'They&rsquo;re here', 'They&rsquo;re here'), promo=('gym1', 'Free gait check Saturday', 'Gait check'), chill=('bike', 'Rest day ride', 'Rest day'), fun=('yoga', 'Stretch with us', 'Stretch')),
        reply=('Answer everyone asking about sizes.', 'All three have an answer. Maya is between sizes, so I told her to go up.'),
        qa=(('Do they run small? I&rsquo;m between sizes.', 'A little. Go half a size up, and swaps are free.'), ('Do they come in wide?', 'They do, Jon. Every color has a wide fit.'), ('Will the red pair be back?', 'Yes, on Friday at 9.')),
        praise='Best shoes I&rsquo;ve run in.', cheer='First 10K in these. Wow.',
        art=('Make a picture of our new shoe in the city at night for Friday&rsquo;s post.', 'shoe2', 'They&rsquo;re here.', 'Light, loud and made for city miles.', 'flux', 'FLUX'),
        prompt='A running shoe on a white block, bright studio light, bold colors', links=('Shop the new drop', 'Watch the stair test', 'Join the run club'),
        body='Bring your old pair on Saturday, and we&rsquo;ll film your stride and find your fit. It&rsquo;s free. Doors open at 9.', bit='Bring your old pair on Saturday, and we&rsquo;ll&hellip;',
        own=('Free gait check this Saturday. See you at 9.', 'Bring your old pair. We&rsquo;ll find your fit.', 'We&rsquo;re fitting runners for free this week.')),
    'gym': dict(name='Northside Gym', at='northsidegym', kind='Gym', line='Lift something today', me='gym2', top='gym1', letter='N',
        ask='Our New Year challenge starts on Friday. Plan and schedule the week around it.', launch='New Year challenge', season='Bring a friend', third='Sunrise yoga',
        post=dict(tease=('gym1', 'New racks are in', 'New racks'), how=('gym2', 'Fix your deadlift', 'Deadlifts'), why=('salad', 'What our coaches eat', 'Coach lunch'), eve=('yoga', 'Sunrise class tomorrow', 'Sunrise class'),
                  now=('run', 'The challenge is on', 'Challenge on'), promo=('watch', 'Bring a friend Friday', 'Bring a friend'), chill=('headph', 'This week&rsquo;s playlist', 'Playlist'), fun=('dog', 'Gym dog of the week', 'Gym dog')),
        reply=('Answer everyone asking about the challenge.', 'All three have an answer. Maya is new to lifting, so I offered her a first session.'),
        qa=(('Is the challenge OK for beginners?', 'Yes! Your first session with a coach is on us.'), ('What time is the first class?', '6 AM, Jon. Coffee is ready at 5:45.'), ('Can I bring my sister?', 'Please do. Fridays are free for friends.')),
        praise='Best coaches in town.', cheer='New record today, thanks!',
        art=('Make a picture of a barbell in blue light for Thursday&rsquo;s post.', 'gym2', 'Day one is tomorrow.', 'You don&rsquo;t have to be ready. You just have to show up.', 'nano-banana', 'Nano Banana'),
        prompt='A loaded barbell on a dark gym floor, low blue light, close up', links=('Book a free session', 'Watch the deadlift fix', 'See class times'),
        body='Bring a friend on Friday, and they train for free. Classes at 6, 12 and 5. Water and towels are on us.', bit='Bring a friend on Friday, and they train&hellip;',
        own=('Friday is free for your friend. Pick a class.', 'Bring a friend. Leave with a workout partner.', 'We&rsquo;re opening Fridays to first-timers.')),
    'ramen': dict(name='Kumo Ramen', at='kumoramen', kind='Restaurant', line='Slow broth, late nights', me='ramen', top='kitchen', letter='K',
        ask='Our spicy miso bowl is back on Friday. Plan and schedule the week around it.', launch='Spicy miso is back', season='Winter menu', third='Ramen class',
        post=dict(tease=('drinks', 'Something spicy soon', 'Coming soon'), how=('sushi', 'How we roll', 'How we roll'), why=('kitchen', 'Meet the kitchen', 'The kitchen'), eve=('salad', 'A lighter bowl', 'Light bowl'),
                  now=('ramen', 'Spicy miso is back', 'Spicy miso'), promo=('icecream', 'Free dessert Sunday', 'Free dessert'), chill=('city', 'Open late all week', 'Open late'), fun=('cat', 'The shop cat says hi', 'Shop cat')),
        reply=('Answer everyone asking about Sunday.', 'All three have an answer. Maya needs a table for six, so I sent her the booking link.'),
        qa=(('Can we get a table for six on Sunday?', 'You can! Book from our bio, and we&rsquo;ll push two tables together.'), ('Is the spicy miso really spicy?', 'It has a kick, Jon. Ask for half heat.'), ('Do you have a veggie broth?', 'We do, and it&rsquo;s vegan too.')),
        praise='Best broth in the city.', cheer='Booked for Friday, thanks!',
        art=('Make a picture of a steaming ramen bowl for Friday&rsquo;s post.', 'ramen', 'It&rsquo;s back.', 'Spicy miso, from 5 tonight until the pot is empty.', 'nano-banana', 'Nano Banana'),
        prompt='A bowl of ramen with a soft egg and shrimp, top view, warm wood table', links=('Book a table', 'See the menu', 'Order for pickup'),
        body='Free dessert with every bowl this Sunday. Black sesame or strawberry, you pick. Open from noon until late.', bit='Free dessert with every bowl this Sunday&hellip;',
        own=('Free dessert with every bowl this Sunday.', 'Black sesame or strawberry? You pick.', 'We&rsquo;re treating our regulars on Sunday.')),
    'drift': dict(name='Drift Travel', at='drifttravel', kind='Travel', line='Small trips, big views', me='lakeboat', top='lake', letter='D',
        ask='Bookings for our lake trip open on Friday. Plan and schedule the week around it.', launch='Lake week', season='Winter escapes', third='Van weekends',
        post=dict(tease=('van', 'Pack light', 'Pack light'), how=('tent', 'A tent up in 3 minutes', 'Tent trick'), why=('hike', 'Why we go off season', 'Off season'), eve=('beach', 'Set a reminder', 'Reminder'),
                  now=('lakeboat', 'Lake week is open', 'Lake week'), promo=('camp', 'Campfire weekend', 'Campfire'), chill=('lake', 'Morning swim, anyone?', 'Morning swim'), fun=('surf', 'Her first wave', 'First wave')),
        reply=('Answer everyone asking about the lake trip.', 'All three have an answer. Maya is coming with kids, so I told her about the family cabins.'),
        qa=(('Is the lake trip OK with two kids?', 'It is! Ask for a family cabin, right by the water.'), ('Do we need our own tent?', 'No, Jon. Tents and mats are in the price.'), ('How cold is the water in May?', 'Fresh! Around 57&deg;F, and worth it.')),
        praise='Best trip we&rsquo;ve ever booked.', cheer='Booked for May, thanks!',
        art=('Make a picture of a boat on a mountain lake for Thursday&rsquo;s post.', 'lakeboat', 'Lake week opens tomorrow.', 'Twelve seats, one boat and no signal.', 'nano-banana', 'Nano Banana'),
        prompt='A wooden boat on a green mountain lake, soft morning light, wide view', links=('Book lake week', 'Watch the last trip', 'Ask us anything'),
        body='One fire, ten tents and no signal. Our campfire weekend is back, and dinner on Saturday is on us.', bit='One fire, ten tents and no signal&hellip;',
        own=('Campfire weekend is back. Ten tents only.', 'One fire, ten tents, zero signal.', 'We&rsquo;re taking ten people off the grid.')),
    'fern': dict(name='Fern &amp; Fig', at='fernandfig', kind='Plant shop', line='Plants that forgive you', me='plant1', top='garden', letter='F',
        ask='Cactus week starts on Friday. Plan and schedule the week around it.', launch='Cactus week', season='Gift plants', third='Potting class',
        post=dict(tease=('garden', 'New pots are in', 'New pots'), how=('plant2', 'Repot in five minutes', 'Repotting'), why=('desk', 'Plants for dark offices', 'Office plants'), eve=('flowers', 'Bulbs ship tomorrow', 'Bulbs'),
                  now=('plant1', 'Cactus week is here', 'Cactus week'), promo=('coffee2', 'Coffee and cuttings', 'Cuttings'), chill=('room', 'Green up one corner', 'Green corner'), fun=('cat', 'Cat-safe plants', 'Cat-safe')),
        reply=('Answer everyone asking about plant care.', 'All three have an answer. Maya has a cat, so I sent her the cat-safe list.'),
        qa=(('Is this one safe for cats?', 'Yes! Our cat-safe list is in the bio.'), ('How often do I water a cactus?', 'Every two weeks, Jon. Less in winter.'), ('Do you ship to Canada?', 'We do. It takes about four days.')),
        praise='Mine is still alive. A miracle!', cheer='Got mine today, thanks!',
        art=('Make a picture of a cactus on a pink wall for Friday&rsquo;s post.', 'plant1', 'Hard to kill.', 'Easy to love. Cactus week starts today.', 'ideogram', 'Ideogram'),
        prompt='A small cactus in a clay pot, plain pink wall, soft daylight', links=('Shop cactus week', 'Watch us repot', 'Ask a plant question'),
        body='Bring a cutting, take a cutting. Coffee is on us this Saturday, and everyone goes home with something green.', bit='Bring a cutting, take a cutting&hellip;',
        own=('Bring a cutting, take a cutting. Saturday at 10.', 'Coffee, cuttings and good company.', 'We&rsquo;re hosting a plant swap this week.')),
    'oak': dict(name='Oak &amp; Linen', at='oakandlinen', kind='Furniture', line='Rooms you want to stay in', me='chair', top='room', letter='O',
        ask='Our green sofa is back on Friday. Plan and schedule the week around it.', launch='The green sofa', season='Cozy season', third='Open house',
        post=dict(tease=('chair', 'One chair, three ways', 'One chair'), how=('pottery', 'Style a shelf in a minute', 'Shelf styling'), why=('room', 'Why we build in oak', 'Why oak'), eve=('candle', 'Evening light', 'Evening light'),
                  now=('sofa', 'The green sofa is back', 'Green sofa'), promo=('house', 'Open house Saturday', 'Open house'), chill=('coffee1', 'Coffee at the studio', 'Studio coffee'), fun=('dog', 'Our sofa tester', 'Sofa tester')),
        reply=('Answer everyone asking about the sofa.', 'All three have an answer. Maya has narrow stairs, so I sent her the sizes.'),
        qa=(('Will it fit up narrow stairs?', 'It will. It comes in three parts, and we carry it up.'), ('Can I get fabric samples?', 'Sure, Jon. Five for free, by post.'), ('Is the green one in stock?', 'It is, from Friday at 9.')),
        praise='Best sofa we&rsquo;ve ever had.', cheer='It came today. We love it!',
        art=('Make a picture of a green sofa in a sunny room for Friday&rsquo;s post.', 'sofa', 'It&rsquo;s back.', 'Same green, softer seats, and it fits your stairs.', 'flux', 'FLUX'),
        prompt='A green velvet sofa in a bright, empty room, wooden floor', links=('Shop the green sofa', 'Book a studio visit', 'Order free samples'),
        body='Our doors are open this Saturday from 10 to 4. Sit on everything, stay for coffee, and bring your floor plan.', bit='Our doors are open this Saturday&hellip;',
        own=('Open house this Saturday, 10 to 4.', 'Sit on everything. Coffee is on us.', 'We&rsquo;re opening the studio this weekend.')),
    'sideb': dict(name='Side B Records', at='sidebrecords', kind='Record label', line='Loud songs, small label', me='vinyl', top='guitar', letter='B',
        ask='Our new album is out on Friday. Plan and schedule the week around it.', launch='Album launch', season='Winter sessions', third='Studio stories',
        post=dict(tease=('mic', 'Guess who&rsquo;s recording', 'In the studio'), how=('guitar', 'Learn this riff', 'Learn a riff'), why=('vinyl', 'Why we still press vinyl', 'Why vinyl'), eve=('headph', 'Out tomorrow at midnight', 'Out tomorrow'),
                  now=('drinks', 'Release party tonight', 'The party'), promo=('coffee1', 'Crate digging Sunday', 'Crate digging'), chill=('candle', 'Late night listening', 'Late listening'), fun=('cat', 'The studio cat', 'Studio cat')),
        reply=('Answer everyone asking about the vinyl.', 'All three have an answer. Maya wants a signed copy, so I told her about Friday.'),
        qa=(('Will there be signed copies?', 'Yes! The first 50 at Friday&rsquo;s party.'), ('Is it on vinyl too?', 'It is, Jon. Black and clear.'), ('Any shows this winter?', 'Three. Dates are in our bio.')),
        praise='This one is on repeat.', cheer='Got my ticket, thanks!',
        art=('Make a picture of headphones on yellow for Thursday&rsquo;s post.', 'headph', 'Midnight.', 'Headphones on. The whole album lands at once.', 'ideogram', 'Ideogram'),
        prompt='Black headphones on a bright yellow background, hard shadow', links=('Play the new album', 'Watch the riff lesson', 'Get show tickets'),
        body='Crate digging is back this Sunday. Two thousand records, coffee until noon, and everything in the blue box is $5.', bit='Crate digging is back this Sunday&hellip;',
        own=('Crate digging this Sunday. Doors at 9.', 'Two thousand records. One blue box.', 'We&rsquo;re opening the archive this weekend.')),
    'thread': dict(name='Thread Room', at='threadroom', kind='Clothing', line='Fewer, better clothes', me='fashion', top='rackc', letter='T',
        ask='Our day bag comes out on Friday. Plan and schedule the week around it.', launch='The day bag', season='Winter linen', third='Style sessions',
        post=dict(tease=('rackc', 'The new rail is in', 'New rail'), how=('tshirt', 'One tee, four looks', 'One tee'), why=('fashion', 'Why we cut in linen', 'Why linen'), eve=('watch', 'Small details', 'Details'),
                  now=('bag', 'The day bag is here', 'The day bag'), promo=('coffee2', 'Style session Saturday', 'Style session'), chill=('flowers', 'Colors we love', 'Colors'), fun=('dog', 'Best dressed', 'Best dressed')),
        reply=('Answer everyone asking about the bag.', 'All three have an answer. Maya carries a laptop, so I sent her the inside size.'),
        qa=(('Does a 15-inch laptop fit?', 'It does, with room for a charger.'), ('Is it waterproof?', 'Rain is fine, Jon. Swimming isn&rsquo;t.'), ('Will it come in black?', 'Yes, in January.')),
        praise='I wear mine every day.', cheer='Mine came today. Love it!',
        art=('Make a picture of our navy bag in clean light for Friday&rsquo;s post.', 'bag', 'One bag.', 'Work, gym, train. The day bag is here.', 'flux', 'FLUX'),
        prompt='A navy backpack on a white block, long soft shadows', links=('Shop the day bag', 'Watch one tee, four looks', 'Book a style session'),
        body='Bring three things you never wear on Saturday, and we&rsquo;ll find six new looks in them. Free, with coffee.', bit='Bring three things you never wear&hellip;',
        own=('Free style session this Saturday.', 'Bring three things you never wear.', 'We&rsquo;re styling your old favorites this week.')),
    'penny': dict(name='Penny Jar', at='pennyjar', kind='Savings app', line='Save for the small stuff', me='icecream', top='desk', letter='P',
        ask='Shared jars come out on Friday. Plan and schedule the week around it.', launch='Shared jars', season='Holiday jars', third='Money basics',
        post=dict(tease=('laptop2', 'A first look at 2.4', 'First look'), how=('desk', 'Set a budget in a minute', 'One minute'), why=('city', 'Why we built shared jars', 'Why we built'), eve=('coffee1', 'Tomorrow, 9 AM', 'Tomorrow'),
                  now=('icecream', 'Shared jars are here', 'Shared jars'), promo=('plant2', 'Small savings grow', 'It grows'), chill=('headph', 'A money podcast we like', 'Podcast'), fun=('pineapples', 'The party fund', 'Party fund')),
        reply=('Answer everyone asking about shared jars.', 'All three have an answer. Maya wants to save with a friend, so I sent her the steps.'),
        qa=(('Can I share a jar with a friend?', 'Yes! Open a jar, press Share and send the link.'), ('Is it on Android too?', 'It is, Jon, from today.'), ('Can I hide the total?', 'Yes, in the jar&rsquo;s settings.')),
        praise='Paid for our whole trip with this.', cheer='Works great, thanks!',
        art=('Make a picture of an ice cream on yellow for Friday&rsquo;s post.', 'icecream', 'Save for the small stuff.', 'Shared jars are here, so treats are on both of you.', 'nano-banana', 'Nano Banana'),
        prompt='A hand holding an ice cream cone, bright orange background', links=('Get the app', 'See what&rsquo;s new', 'Read our guide'),
        body='Put one dollar a day in a jar, and you&rsquo;ll have a weekend away by summer. Here&rsquo;s how to set it up in a minute.', bit='Put one dollar a day in a jar&hellip;',
        own=('One dollar a day is a weekend away.', 'Your jar is growing. Go and look.', 'We looked at how people really save.')),
    'larkstone': dict(name='Larkstone Homes', at='larkstonehomes', kind='Real estate', line='Find your front door', me='keys', top='porch', letter='L',
        ask='Our Maple Street house goes live on Friday. Plan and schedule the week around it.', launch='Maple Street', season='Winter open houses', third='Moving tips',
        post=dict(tease=('keys', 'Something new Friday', 'Coming Friday'), how=('kitchen2', 'A tour in 60 seconds', '60 sec tour'), why=('living', 'What we love inside', 'Inside'), eve=('bath', 'One day to go', 'One day'),
                  now=('porch', '14 Maple Street is live', 'Maple Street'), promo=('villa', 'Open house Saturday', 'Open house'), chill=('garden', 'Plant now, sell in May', 'Garden tip'), fun=('dog', 'He approved the yard', 'Yard test')),
        reply=('Answer everyone asking about Maple Street.', 'All three have an answer. Maya wants to see it this week, so I offered her two times.'),
        qa=(('Is Maple Street still available?', 'It is! We have viewings on Thursday at 5 and Saturday at 11.'), ('Is there a garage?', 'Yes, Jon. Room for one car and three bikes.'), ('When is the open house?', 'Saturday, from 11 to 1. No need to book.')),
        praise='You made our first home easy.', cheer='See you Saturday, thanks!',
        art=('Make a picture of house keys on a wooden table for Friday&rsquo;s post.', 'keys', 'First keys?', 'Five things to check before you sign.', 'flux', 'FLUX'),
        prompt='House keys next to a small model house, wooden table, soft daylight', links=('See all homes', 'Watch the tour', 'Book a viewing'),
        body='14 Maple Street is open this Saturday from 11 to 1. Three bedrooms, one big porch, and coffee in the kitchen.', bit='14 Maple Street is open this Saturday&hellip;',
        own=('Open house this Saturday, 11 to 1.', 'One big porch. Come and sit on it.', 'We&rsquo;re opening 14 Maple Street this weekend.')),
    'loop': dict(name='Loop &amp; Comb', at='loopandcomb', kind='Hair and beauty', line='Good hair, no rush', me='hair', top='salon', letter='L',
        ask='Our winter color menu starts on Friday. Plan and schedule the week around it.', launch='Winter color menu', season='Gift cards', third='Curl class',
        post=dict(tease=('color', 'New colors are coming', 'New colors'), how=('blowdry', 'A blow-dry that lasts', 'Blow-dry'), why=('salon', 'Why we never rush', 'No rush'), eve=('makeup', 'Party looks tomorrow', 'Party looks'),
                  now=('hair', 'Winter color is here', 'Winter color'), promo=('nails', 'Two for one Tuesday', 'Two for one'), chill=('candle', 'Late night Thursdays', 'Open late'), fun=('dog', 'Fresh cut, good boy', 'Fresh cut')),
        reply=('Answer everyone asking about color.', 'All three have an answer. Maya has never colored her hair, so I offered her a free chat first.'),
        qa=(('How long does a full color take?', 'About two hours. Bring a book, and we&rsquo;ll bring the coffee.'), ('Do you cut curly hair?', 'We do, Jon, and we cut it dry.'), ('Any space this Saturday?', 'One spot left, at 4.')),
        praise='Best my hair has ever looked.', cheer='Booked for Friday, thanks!',
        art=('Make a picture of makeup on a sand background for Thursday&rsquo;s post.', 'makeup', 'Party season.', 'Three looks, twenty minutes each. Book yours.', 'ideogram', 'Ideogram'),
        prompt='Makeup brushes and lipstick on a sand background, hard shadows, top view', links=('Book now', 'Watch the blow-dry', 'Buy a gift card'),
        body='Two for one on nails, every Tuesday in December. Bring a friend, and pick the same color or don&rsquo;t.', bit='Two for one on nails, every Tuesday&hellip;',
        own=('Two for one on nails this Tuesday.', 'Bring a friend. Matching is optional.', 'We&rsquo;re treating two of you on Tuesday.')),
}

PAGES = {
    '/social-media-scheduler': 'stride', '/social-media-calendar': 'ramen', '/posting-queue': 'gym', '/bulk-scheduling': 'oak', '/media-library': 'thread', '/social-media-automation': 'fern',
    '/social-media-inbox': 'drift', '/social-media-analytics': 'gym', '/client-reports': 'stride', '/link-in-bio': 'sideb', '/brands-and-teams': 'thread', '/post-approval': 'ramen',
    '/ai-studio': 'drift', '/ai-social-media-agent': 'oak', '/mcp': 'penny',
    'instagram': 'thread', 'facebook': 'ramen', 'tiktok': 'gym', 'linkedin': 'penny', 'youtube': 'sideb', 'x': 'stride', 'threads': 'fern', 'pinterest': 'oak', 'bluesky': 'sideb', 'mastodon': 'drift', 'discord': 'penny',
    'chatgpt': 'drift', 'claude': 'fern', 'claude-code': 'penny', 'claude-cowork': 'oak', 'codex': 'penny', 'cursor': 'penny', 'gemini-cli': 'penny', 'github-copilot': 'penny', 'windsurf': 'penny',
    'perplexity': 'gym', 'manus': 'thread', 'grok': 'sideb', 'n8n': 'stride',
}
ORDER = [k for k in BRANDS if k not in ('larkstone', 'loop')]  # the ones that take turns on the feature, network and AI app pages
_now = ['stride']


def use(key):
    """Pick the business for what comes next: its own key, or a page's."""
    _now[0] = key if key in BRANDS else PAGES[key]


def now():
    return _now[0]


def b(key=None):
    return BRANDS[key or _now[0]]


def post(key):
    """(picture, title) of one of the business's posts, or of its season or third campaign."""
    if key in ('season', 'third'):
        return b()['me' if key == 'season' else 'top'], b()[key]
    return b()['post'][key][:2]


def four(key):
    """Four businesses for the four scenes of a page's demo, so each tab tells a new story. The page's own one goes first."""
    key = key if key in BRANDS else PAGES[key]
    if key not in ORDER:
        return [key] + [ORDER[s] for s in (3, 5, 1)]
    i = ORDER.index(key)
    return [ORDER[(i + s) % len(ORDER)] for s in (0, 3, 5, 1)]
