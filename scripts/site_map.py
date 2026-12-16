"""Build the visual site map from the site's actual navigation records."""
import html
import json
from collections import defaultdict
from pathlib import Path


def build_site_map(root, helpers):
    root = Path(root)
    e = html.escape

    def read(name, default):
        path = root / 'data' / name
        return json.loads(path.read_text(encoding='utf-8-sig')) if path.exists() else default

    network = read('network.json', {})
    records = network.get('records', [])
    record_map = {record['id']: record for record in records}
    queens = network.get('queens', [])
    categories = network.get('categories', [])
    startups = network.get('startups', [])
    library = read('reference-library.json', {})
    documents = library.get('documents', [])
    readers = read('reference-readers.json', [])
    if isinstance(readers, dict):
        readers = readers.get('records', readers.get('documents', []))
    reader_map = {reader.get('sourceHref', ''): reader for reader in readers}
    image = helpers.get('image')

    def artwork(name, alt, css_class):
        if image:
            return image(name, alt, css_class)
        return ('<picture class="' + css_class + '"><img src="assets/images/' +
                e(name, quote=True) + '.webp" alt="' + e(alt, quote=True) +
                '" width="1536" height="1024" loading="lazy" decoding="async"></picture>')

    def count(value, label):
        return f'<span class="map-count"><strong>{value}</strong> {e(label)}</span>'

    def heading(anchor, title, description, count_text):
        return (f'<div class="map-branch-head"><span class="map-junction" aria-hidden="true"></span>'
                f'<div><h2 id="{anchor}-heading">{e(title)}</h2><p>{e(description)}</p></div>'
                f'<span class="map-branch-total">{e(count_text)}</span></div>')

    chapter_groups = [
        ('Begin with purpose', [
            ('index', 'Home', 'The opening invitation'),
            ('vision', 'The vision', 'The ambition and its purpose'),
            ('designing-equality', 'Designing equality', 'What women want to shape'),
            ('community', 'The community', 'Find people and useful work')]),
        ('Lead and learn', [
            ('leadership', 'Develop leadership', 'Practise real responsibility'),
            ('ai-queens', 'Meet the AI Queens', 'Individual mentors and learning routes'),
            ('shared-intelligence', 'Shared intelligence', 'Tools, learning and collaboration'),
            ('care', 'Care and reciprocity', 'Recognise contribution and connection')]),
        ('Build your direction', [
            ('ventures', 'Connected projects', '18 wider public concepts'),
            ('catalogue', 'The enterprise catalogue', 'Explore the original 120 ideas'),
            ('network', 'Explore the network', 'Keep your own pathway'),
            ('capital', 'Capital and opportunity', 'How backing could support the work')]),
        ('Member area', [
            ('portal','My workbench','Sign in or create an account'),
            ('webmaster','Webmaster','Register with an invitation or sign in'),
            ('constitution','Constitution builder','Write and compare draft rules'),
            ('system','System & database','Public records and private work'),
            ('queens-layer','Who decides?','Roles, limits and consent'),
            ('queens-terms','The first 500','Negotiate a role'),
            ('queens-council','Ask the 24 Queens','Ideas for your next meeting'),
            ('queens-australia','Light the Wharf','Try the funding illustration'),
            ('queens-origins','The early plans','Trace 27 sources')]),
        ('Brisbane and beyond', [
            ('brisbane','Brisbane beginnings','A proposed shared home'),
            ('global', 'Wider horizons', 'Local leadership, global connections'),
            ('join', 'Find your place', 'Bring an interest or contribution'),
            ('references', 'The source library', 'Read the planning and source material'),
            ('licence', 'The licence', 'How this work can be used')])]

    from desk import wharf
    chapter_groups.append(('Queen’s Wharf',[(slug,label,'Tour cover' if not i else f'Chapter {i}') for i,(slug,label) in enumerate(wharf)]))
    total=sum(len(items) for _,items in chapter_groups)
    chapter_cards = []
    for title, items in chapter_groups:
        links = ''.join(f'<li><a href="{slug}.html"><strong>{e(label)}</strong>'
                        f'<span>{e(description)}</span></a></li>' for slug, label, description in items)
        chapter_cards.append(f'<article class="map-chapter"><h3>{e(title)}</h3>'
                             f'<ul class="map-child-links">{links}</ul></article>')

    queen_groups = []
    for group, title, description in [
        ('pillar', 'The Civilisation Pillars', 'Archetypes of ideas, care, science, enterprise and leadership.'),
        ('cultural', 'The Cultural Anchor Queens', 'Twelve source-defined cultural archetypes, each with her own identity and presence.')]:
        members = [queen for queen in queens if queen.get('group') == group]
        faces = ''.join(artwork(record_map.get('queen:' + queen['id'], {}).get('art', 'queens/' + queen['id']),
                                '', 'map-peek-image') for queen in members[:3])
        cards = []
        for queen in members:
            art = record_map.get('queen:' + queen['id'], {}).get('art', 'queens/' + queen['id'])
            cards.append(f'<a class="map-queen" href="{e(queen["href"], quote=True)}">' +
                         artwork(art, 'GenAI portrait of ' + queen['title'], 'map-portrait') +
                         f'<span class="map-queen-copy"><strong>{e(queen["title"])}</strong>'
                         f'<span>{e(queen["summary"])}</span></span></a>')
        queen_groups.append(f'<details class="map-queen-group"><summary><span class="map-peek" aria-hidden="true">{faces}</span>'
                            f'<span class="map-summary-copy"><strong>{e(title)}</strong><span>{e(description)}</span></span>'
                            f'<span class="map-summary-count">{len(members)} Queens</span></summary>'
                            f'<div class="map-queen-grid">{"".join(cards)}</div></details>')

    category_cards = []
    icons=[
        'M5 8h14v12H5z M12 4v4 M9 13h.1 M15 13h.1 M9 17h6 M2 12v4 M22 12v4',
        'M8 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M12 2v3 M12 19v3 M2 12h3 M19 12h3 M5 5l2 2 M17 17l2 2 M5 19l2-2 M17 7l2-2',
        'M12 22V9 M12 14Q2 15 3 4Q12 4 12 14 M12 18Q21 18 21 9Q12 10 12 18',
        'M4 11A8 8 0 0 1 18 7l2 2 M20 4v5h-5 M20 13A8 8 0 0 1 6 17l-2-2 M4 20v-5h5',
        'M2 9h20 M4 9V6h5v3 M12 9V2h5v7 M3 13h18 M6 13v6h12v-6 M10 19v3h4v-3',
        'M3 9l4-6h10l4 6-9 12z M3 9h18 M12 21L9 9l3-6 3 6-3 12',
        'M7 14Q9 3 21 3Q21 15 10 17z M8 10l-4 1-2 4 5-1 M14 16l-1 4-4 2 1-5 M6 18l-3 3 M14 8a1.5 1.5 0 1 0 3 0a1.5 1.5 0 1 0-3 0',
        'M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3',
        'M3 9h18v12H3z M3 9L2 5l18-3 1 4z M7 4l3 3 M13 3l3 3 M10 12l5 3-5 3z',
        'M3 3v18h18 M6 14l5-5 4 3 6-7 M16 5h5v5 M8 17v1 M13 15v3 M18 13v5',
        'M4 12a8 8 0 1 0 16 0a8 8 0 1 0-16 0 M12 8l1.4 2.6L16 12l-2.6 1.4L12 16l-1.4-2.6L8 12l2.6-1.4z M12 1v3 M23 12h-3 M12 20v3 M4 12H1']
    for number,category in enumerate(categories):
        members = [startup for startup in startups if startup.get('categoryId') == category['id']]
        art = record_map.get('category:' + category['id'], {}).get('art', 'categories/' + category['id'])
        children = ''.join(f'<li><a href="{e(startup["href"], quote=True)}">{e(startup["title"])}</a></li>' for startup in members)
        category_cards.append('<article class="map-category">' +
                              f'<a class="map-category-link" href="{e(category["href"], quote=True)}">' +
                              f'<span class="field-symbol" aria-hidden="true"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="{icons[number%len(icons)]}"/></svg></span>' +
                              f'<h3>{e(category["title"])}</h3><span>Explore this field <span aria-hidden="true">→</span></span></a>'
                              f'<details class="map-startup-list"><summary>Show {len(members)} startup ideas</summary>'
                              f'<ul class="map-child-links">{children}</ul></details></article>')

    source_groups = defaultdict(list)
    for document in documents:
        reader = reader_map.get(document['href'])
        href = reader['slug'] + '.html#read' if reader else document['href']
        label = 'Read online' if reader else 'Open original'
        source_groups[document.get('category', 'Source material')].append(
            f'<li><a href="{e(href, quote=True)}"><strong>{e(document["title"].strip())}</strong>'
            f'<span>{label} · {e(document["format"])}</span></a></li>')
    sources = ''.join(f'<details class="map-source-group"><summary><span>{e(title)}</span>'
                      f'<span class="map-summary-count">{len(items)} references</span></summary>'
                      f'<ul class="map-child-links">{"".join(items)}</ul></details>' for title, items in source_groups.items())

    body = '<div class="visual-site-map">'
    body += ('<section class="map-overview section-tight" aria-labelledby="map-start"><div class="wrap">'
             '<div class="map-root"><a href="index.html"><img src="assets/brand/favicon.png" alt="" width="64" height="64">'
             '<span><strong id="map-start">500 Queens Venture Capital</strong><span>Home</span></span></a></div>'
             '<div class="desk-map"><a href="portal.html">My workbench</a><a href="webmaster.html">Webmaster</a><a href="constitution.html">Constitution builder</a><a href="system.html">System &amp; database</a><a href="queens-wharf.html">Wharf tour</a><a href="portal.html#help">Cheat sheets</a></div>'
             '<nav class="map-branches" aria-label="Site map branches">'
             '<a href="#map-chapters"><strong>The story</strong>' + count(total, 'pages and tools') + '<span>Understand the vision and find your place.</span></a>'
             '<a href="#map-queens"><strong>The Queens</strong>' + count(len(queens), 'individual mentors') + '<span>Meet the characters and their work.</span></a>'
             '<a href="#map-enterprises"><strong>The enterprises</strong>' + count(len(startups), 'startup ideas') + '<span>Follow a field into its possibilities.</span></a>'
             '<a href="#map-sources"><strong>The source library</strong>' + count(len(documents), 'original references') + '<span>Read the material behind the proposal.</span></a>'
             '</nav><p class="map-instruction">Follow a branch, open a group, or choose a page. Each Queen and enterprise links onwards into the wider network.</p>'
             '</div></section>')
    body += ('<section class="map-section" id="map-chapters" aria-labelledby="map-chapters-heading"><div class="wrap map-section-inner">' +
             heading('map-chapters', 'The story', 'A connected introduction to the vision, people and practical work.', f'{total} pages and tools') +
             '<div class="map-chapter-grid">' + ''.join(chapter_cards) + '</div></div></section>')
    body += ('<section class="map-section" id="map-queens" aria-labelledby="map-queens-heading"><div class="wrap map-section-inner">' +
             heading('map-queens', 'The Queens', 'Open either council to see every individual portrait and profile.', f'{len(queens)} profiles') +
             '<div class="map-councils">' + ''.join(queen_groups) + '</div><p class="map-section-link"><a href="ai-queens.html">Meet the full Council <span aria-hidden="true">→</span></a></p></div></section>')
    body += ('<section class="map-section" id="map-enterprises" aria-labelledby="map-enterprises-heading"><div class="wrap map-section-inner">' +
             heading('map-enterprises', 'The enterprises', 'Each field has its own guide. Open a branch to find all its individual startup pages.', f'{len(categories)} fields · {len(startups)} ideas') +
             '<div class="map-category-grid">' + ''.join(category_cards) + '</div>'
             '<div class="map-network-bridge"><div><h3>Keep exploring the connections.</h3><p>Bring Queens and ideas together in your own pathway, or visit the 18 wider public project concepts.</p></div>'
             '<div class="actions"><a class="button" href="network.html">Explore the network →</a><a class="button secondary" href="ventures.html">Connected projects →</a></div></div></div></section>')
    body += ('<section class="map-section" id="map-sources" aria-labelledby="map-sources-heading"><div class="wrap map-section-inner">' +
             heading('map-sources', 'The source library', 'Open a collection to explore the complete supplied reference material.', f'{len(documents)} references') +
             '<div class="map-source-grid">' + sources + '</div><p class="map-section-link"><a href="references.html">Visit the full source library <span aria-hidden="true">→</span></a></p></div></section>')
    body += '<div class="map-return wrap"><a href="#map-start">Back to the map beginning ↑</a></div></div>'
    return body
