"""Generate a browsable illustrated Queen’s Wharf chapter sequence."""
import json
import re
from html import escape

# Old anchor, new URL suffix, contents label, headline, lead, artwork, alternative text.
CHAPTERS = [
    ('mandate', '', 'Cover', 'Queen’s Wharf', 'One skyline for 500 Queens.', 'beacon',
     'The Queen and lotus emblem in golden light across the imagined Brisbane riverfront'),
    ('ownership', 'buildings', 'The buildings', 'Inside Queen’s Wharf', 'The Neville Bonner Bridge connects South Bank directly to Queen’s Wharf. The curved roofline above the two riverfront hotel towers is the Sky Deck.', 'precinct',
     'View from South Bank with the Neville Bonner Bridge leading into Queen’s Wharf beneath the two curved hotel towers and Sky Deck'),
    ('facilities', 'facilities', 'Cinema & ballroom', 'A night for 500', 'Gather all 500 Queens for dinner in the Brisbane Ballroom. There would still be room for 690 guests at the published banquet maximum.', 'ballroom',
     'An imagined gala with round tables facing the Queen and lotus emblem'),
    ('purpose', 'vision', 'The 24 Queens', 'The city looks up', 'Imagine walking beneath 24 illuminated portraits. Beyond the art, women are running companies and deciding which moonshots to fund.', 'skydeck',
     'Two founders look along an imagined trail of 24 illuminated portraits high above the river'),
    ('deal', 'history', 'The A$53m deal', 'What did A$53m buy?', 'The Star sold its half of the resort in a larger property deal. That headline cash figure included an advance and tells us little about a bid for the whole business today.', 'river',
     'Queen’s Wharf and Neville Bonner Bridge at dusk in October 2024'),
    ('execution', 'acquisition', 'The acquisition', 'An open bid for Queen’s Wharf', '500 Queens proposes to buy both halves of Destination Brisbane Consortium (DBC). Anyone should be able to see where the money comes from, who makes the decisions and what the public gets in return.', 'table',
     'Three women comparing an architectural model and papers at a riverfront meeting'),
    ('model', 'model', 'The calculator', 'Model the purchase', 'Test the A$2.5bn acquisition. The figures are targets in A$ millions. No funding is committed.', 'arrival',
     'A golden chess queen illuminates a possible skyline across the river'),
    ('network-capital', 'capital', 'The A$25bn plan', 'Beyond the river', 'In a regional workshop, a team unlocks the last door. Multiply that experience across 500 venues. Organise the capital for them, the Missing Middle and Mutual Futures alongside the Wharf purchase.', 'network',
     'A team in a Queensland workshop solving a brass puzzle together as a door opens'),
    ('income', 'cinema', 'Crystal Cities', 'The premiere', 'The lights fall. A Timeless Land, The Crystal Cities of OZ fills the screen. When the lights return, the women building the technology you just saw are in the room.', 'premiere',
     'A proposed cinema premiere of a luminous subterranean city in a giant crystal cavern'),
    ('cbd', 'cbd', 'Queens & Kings', 'The next skyline', 'Look back across Brisbane towards the 2032 Games.', 'future',
     'Two people and a pair of chess pieces facing an imagined Brisbane skyline at sunset'),
]


def build_wharf(root, render, meta, base):
    directory = root / 'assets/wharf'
    photos = json.loads((directory / 'credits.json').read_text(encoding='utf-8'))['photos']
    document = (root / 'data/queens-wharf.html').read_text(encoding='utf-8')
    chapters = dict(re.findall(r'<section id="([^"]+)">(.*?)</section>', document, re.S))
    slugs = ['queens-wharf' + ('-' + row[1] if row[1] else '') for row in CHAPTERS]
    assert list(chapters) == [row[0] for row in CHAPTERS]
    for key, row in zip(slugs, CHAPTERS):
        meta[key] = ('Queen’s Wharf' if key == slugs[0] else row[2], row[3], row[4], 'brisbane-hero')
    redirects = {row[0]: f'{key}.html' for key, row in zip(slugs[1:], CHAPTERS[1:])}
    redirects.update({'assumptions': 'queens-wharf-model.html#assumptions',
                      'wh-results': 'queens-wharf-model.html#wh-results', 'pilot': 'queens-wharf-cinema.html'})
    for i, (slug, row) in enumerate(zip(slugs, CHAPTERS)):
        anchor, suffix, label, heading, lead, art, alt = row
        title = 'Queen’s Wharf' if not i else label + ' | Queen’s Wharf'
        sequence = ['brisbane', *slugs, 'capital']
        current = ' aria-current="page"'
        contents = ''.join(f'<a href="{target}.html"{current if target==slug else ""}><span>{n:02}</span>{escape(item[2])}</a>'
                           for n, (target, item) in enumerate(zip(slugs, CHAPTERS)) if n)
        previous = f'<a class="wh-back" href="{slugs[i-1]}.html" rel="prev" aria-label="Previous chapter">←</a>' if i else ''
        next_i = (i+1) % len(slugs)
        next_label = ('Start the journey' if not i else 'Back to the cover' if not next_i else CHAPTERS[next_i][2])
        next_link = f'<a class="wh-next" href="{slugs[next_i]}.html" rel="next">{escape(next_label)} <span>→</span></a>'
        count = f'{i:02} / {len(slugs)-1:02}' if i else 'Brisbane · Australia'
        credit = ''
        if art in photos:
            p = photos[art]
            credit = (f'<figcaption>Photo by <a href="{p["source"]}">{p["author"]}</a> · {p["date"]} · '
                      f'<a href="{p["url"]}">{p["licence"]}</a> · Resized for web</figcaption>')
        src = f'assets/wharf/{art}.webp'
        picture = f'<figure><a href="{src}" aria-label="View full image"><img src="{src}" alt="{escape(alt)}" fetchpriority="high"></a>{credit}</figure>'
        series = f'<nav class="wh-toolbar" aria-label="Queen’s Wharf chapters"><a href="queens-wharf.html">Queen’s Wharf</a><span>{count}</span><details><summary>Chapters</summary><div class="wh-contents">{contents}</div></details></nav>'
        actions = f'<nav class="wh-turn" aria-label="Turn the page">{previous}{next_link}</nav>'
        special = anchor == 'model'
        extra = chapters[anchor]
        text = f'<div class="wh-copy"><h1>{escape(heading)}</h1><p class="wh-lead">{escape(lead)}</p>'
        if not i:
            text += extra + actions + f'<nav class="wh-contents" aria-label="Illustrated contents">{contents}</nav>'
        else:
            text += actions + ('' if special else extra)
        mode = 'wh-cover' if not i else 'wh-calculator' if special else 'wh-chapter'
        main = (f'<div class="wharf {mode}"><div class="wh-inner">{series if i else ""}'
                f'<div class="wh-spread">{picture}{text}</div></div>'
                f'{extra if special else ""}</div></div>')
        html = render(slug,(title,heading,lead,'brisbane-hero'),'',sequence,custom_main=main)
        head = '<link rel="stylesheet" href="assets/wharf.css?v=3">'
        if special:
            head += '<script defer src="assets/wharf.js?v=3"></script>'
        if not i:
            # Preserve shared links to sections from the earlier single-page edition.
            head += ('<script>{const pages='+json.dumps(redirects)+';function route(){const key=location.hash.slice(1);'
                     'if(Object.hasOwn(pages,key)) location.replace(pages[key])}route();'
                     'window.addEventListener("hashchange",route)}</script>')
        html = html.replace('</head>', head+'</head>').replace(base+'assets/images/home-hero.webp',base+src)
        (root/f'{slug}.html').write_text(html, encoding='utf-8')
    return slugs
