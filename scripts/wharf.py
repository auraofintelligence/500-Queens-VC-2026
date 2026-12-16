"""Generate a browsable illustrated Queen’s Wharf chapter sequence."""
import json
import re
from html import escape

# Old anchor, new URL suffix, contents label, headline, lead, artwork, alternative text.
CHAPTERS = [
    ('mandate', '', 'Cover', 'Queen’s Wharf', 'Queens-Land! Who should we trust to run Queen’s Wharf?', 'beacon',
     'The Queen and lotus emblem in golden light across the imagined Brisbane riverfront'),
    ('trust', 'trust', 'Who runs the Wharf?', 'Who should be in charge?', 'In October 2026, the Federal Court imposed A$260 million in penalties on two Star companies for breaches of Australia’s anti-money laundering laws. The case concerned Star’s operations at Treasury Brisbane, The Star Sydney and The Star Gold Coast before Queen’s Wharf opened.', 'river',
     'Queen’s Wharf and Neville Bonner Bridge across the Brisbane River at dusk in October 2024'),
    ('ownership', 'buildings', 'The buildings', 'Inside Queen’s Wharf', 'The Neville Bonner Bridge connects South Bank to Queen’s Wharf. The curved roof above the two hotel towers is the Sky Deck. What could a buyer actually own here?', 'precinct',
     'View from South Bank with the Neville Bonner Bridge leading into Queen’s Wharf beneath the two curved hotel towers and Sky Deck'),
    ('facilities', 'facilities', 'Cinema & ballroom', 'A room for 500 ideas', 'What could happen in a room full of people who make films, build companies and fund research? A young person wondering what to do after school or university could meet someone who does the work they dream about.', 'ballroom',
     'An imagined gala with round tables facing the Queen and lotus emblem'),
    ('purpose', 'vision', 'Work & family', 'What would your ideal workplace look like?', 'What do you want your life to look like? What would work need to give you and your family today? How might that change in ten years?', 'skydeck',
     'Two founders look along an imagined trail of 24 illuminated portraits high above the river'),
    ('deal', 'history', 'The A$53m deal', 'What did A$53m buy?', 'The Star sold its half of the resort as part of a larger deal. The A$53m included an advance on future property sales. It tells us little about what the two owners would accept today.', 'wharf-history',
     'Queen’s Wharf towers and the Neville Bonner Bridge seen from South Bank in June 2025'),
    ('execution', 'acquisition', 'Buying the resort', 'How could a purchase work?', 'The plan brings two questions together. What would it take to buy the resort business outright? How would women keep control of the decisions once the money came in?', 'table',
     'Three women comparing an architectural model and papers at a riverfront meeting'),
    ('model', 'model', 'The numbers', 'What would it cost?', 'The A$2.5 billion example includes gaming income. After loan payments, it leaves about A$1.66 a year per A$100 invested. What happens if the price rises or the income falls?', 'arrival',
     'A golden chess queen illuminates a possible skyline across the river'),
    ('network-capital', 'capital', 'Local co-ops', 'Who runs the computers?', 'A team making a film in Brisbane could use computers run by a local co-op hundreds of kilometres away. The same equipment could help a student learn, a business design a product or a researcher test an idea.', 'local-node',
     'People gather around a model of the island beside a shared computing rack in a coastal workshop'),
    ('income', 'cinema', 'Crystal Cities', 'The premiere', 'Imagine the lights coming up after A Timeless Land, The Crystal Cities of OZ. The women behind the film introduce the engineers working on the technology you just saw on screen.', 'premiere',
     'A proposed cinema premiere of a luminous subterranean city in a giant crystal cavern'),
    ('cbd', 'cbd', 'Your questions', 'What would you build?', 'Imagine coming back to Queen’s Wharf in a few years. Someone points across the river and says, “I helped make that happen.” What would you love to be pointing at?', 'future',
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
        next_label = ('Why 500 Queens?' if not i else 'Back to the cover' if not next_i else CHAPTERS[next_i][2])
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
            if anchor == 'trust':
                case, notes = extra.split('<div class="wh-notes">', 1)
                text += case + actions + '<div class="wh-notes">' + notes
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
