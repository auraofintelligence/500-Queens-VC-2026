"""Build the Queens pages alongside the existing tour and source readers."""
import json
from html import escape as esc

pages = [
    ('queens-australia','Light the Wharf','Under $200 a pop?', 'What would it take to buy the resort and back 500 enterprises?', 'wharf/beacon'),
    ('queens-layer','Who decides?','What would the Queens add?', 'The businesses, workers and public spaces already have a life of their own. Pick a decision to see what people could negotiate together.', 'wharf/table'),
    ('queens-council','24 AI Queens','Who would you ask?', 'Choose a venture or a portrait. Explore the questions a founder could take into her first meeting.', 'images/council-hero'),
    ('queens-terms','The first 500','What would you say yes to?', 'A way to negotiate one piece of work at a time. No titles, rights or obligations come with opening a draft.', 'images/leadership-hero'),
    ('queens-origins','The early plans','Where the ideas came from', 'Follow the Brisbane proposal from the early slide decks to the Council of Aura, local co-ops and a national movement.', 'images/library-hero')
]

def build_layer(root, render, meta, base):
    def load(name):
        return json.loads((root/'data'/name).read_text(encoding='utf-8'))
    routes=load('queens-layer.json')
    network=load('network.json')
    guides=load('queens.json')['queens']
    docs=load('reference-readers.json')
    ventures=network['startups']
    assert len(ventures)==120 and len(guides)==24 and len(docs)==27
    assert all(r['venture'] in {v['id'] for v in ventures} for r in routes)
    assert all(set(v['queenIds']) <= {q['id'] for q in guides} for v in ventures)
    ids=[row[0] for row in pages]
    for key,name,title,lead,art in pages:
        meta[key]=(name,title,lead,'council-hero')
    notes=load('queens-origins.json')
    assert len(notes)==len(docs)
    for i,(key,name,title,lead,art) in enumerate(pages):
        nav=''.join('<a href="'+k+'.html"'+(' aria-current="page"' if k==key else '')+'>'+label+'</a>' for k,label,*_ in pages)
        body=(root/'data'/f'{key}.html').read_text(encoding='utf-8')
        if i==1:
            body=body.replace('<!--routes-->', ''.join(f'<button type="button" data-place="{r["id"]}" aria-pressed="{str(n==0).lower()}">{esc(r["place"])}</button>' for n,r in enumerate(routes)))
        if i in (1,2,3):
            info={'routes':routes, 'ventures':ventures,
                  'queens':[{k:q[k] for k in ('id','name','role','hero','questions','limits','group')} for q in guides] if i in (2,3) else []}
            body+='<script type="application/json" id="q-data">'+json.dumps(info,ensure_ascii=False).replace('<',r'\u003c')+'</script>'
        if i==4:
            body=body.replace('<!--sources-->', ''.join(f'<li><a href="{d["slug"]}.html">{esc(d["title"])} · {esc(d["format"])}</a><p>{esc(note)}</p></li>' for d,note in zip(docs,notes)))
        intro=f'<div class="q-intro"><h1>{esc(title)}</h1><p>{esc(lead)}</p></div>'
        main=f'<div class="q-world"><nav aria-label="The Queens layer" class="q-nav">{nav}</nav>{intro}{body}</div>'
        page=render(key,meta[key],'',['queens-wharf',*ids,'network'],custom_main=main)
        page=page.replace('</head>','<link rel="stylesheet" href="assets/queens-layer.css?v=1"><script defer src="assets/queens-layer.js?v=1"></script></head>').replace(base+'assets/images/home-hero.webp',base+'assets/'+art+'.webp')
        (root/(key+'.html')).write_text(page,encoding='utf-8')
    return ids
