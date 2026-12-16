"""Shared navigation and the Queens workspace."""
from html import escape as esc
from wharf import CHAPTERS

wharf=[('queens-wharf'+('-'+r[1] if r[1] else ''),r[2] if r[1] else 'Start the tour') for r in CHAPTERS]
groups=[
 ('Member area',[('portal','My workbench'),('webmaster','Webmaster registration & sign in'),('constitution','Constitution builder'),('system','System & database'),('queens-terms','The first 500 · draft terms'),('queens-layer','Roles & decisions'),('queens-council','Ask the AI Queens'),('queens-australia','Light the Wharf'),('queens-origins','Early plans')]),
 ('500 Queens',[('index','Home'),('vision','The vision'),('designing-equality','Designing equality'),('community','Community'),('leadership','Leadership'),('care','Care & reciprocity'),('join','Ways to join')]),
 ('Build & invest',[('network','Network & saved pathway'),('ai-queens','24 AI Queens'),('catalogue','120 enterprise ideas'),('ventures','Connected projects'),('capital','Capital & grants'),('shared-intelligence','Shared intelligence'),('brisbane','Brisbane'),('global','Global plans')]),
 ('Queen’s Wharf',wharf),
 ('Library',[('site-map','Site map'),('references','Source library'),('licence','Licence & credits')])]
def links(items,slug):
    return ''.join('<a href="'+s+'.html"'+(' aria-current="page"' if slug==s else '')+'>'+esc(label)+'</a>' for s,label in items)
def navigation(slug):
    return ''.join('<div><h3>'+label+'</h3>'+links(items,slug)+'</div>' for label,items in groups)
def shortcuts(slug):
    return links([('queens-wharf','Queen’s Wharf'),('network','Network'),('system','System & database'),('site-map','Site map')],slug)
def desk_page(root,slug):
    if slug=='constitution':
        return (root/'data/constitution.html').read_text(encoding='utf-8')+'<script defer src="assets/constitution.js?v=2"></script>'
    if slug in ('portal','webmaster'):
        body=(root/'data/portal.html').read_text(encoding='utf-8')
        if slug=='webmaster':
            login=body.split('<!-- login-start -->')[1].split('<!-- login-end -->')[0]
            login=login.replace('<section><h2>Sign in</h2>', '<section id="existing-account" tabindex="-1"><h2>Sign in</h2><p>If you already have an account, sign in here. You can enter your invitation code next.</p>')
            entry=(root/'data/webmaster.html').read_text(encoding='utf-8')
            body=entry.replace('<!-- existing-login -->',login)+body[body.index('<div id="desk-inside"'):]
        return body+'<script defer src="assets/portal.js?v=5"></script>'
    return """<div class="desk-page wrap"><p class="desk-tag">500 Queens · System &amp; database</p><h1>Where everything lives</h1>
    <p class="desk-lead">Start with what you want to do. Browsing is open. Sign in when you want to save work or invite someone to decide with you.</p>
    <div class="desk-grid">
    <section><h2>My workbench</h2><p>Your profile, invitations, calendar, reminders, social posts and working documents. Each group has its own permissions.</p><a class="button" href="portal.html">Open member area →</a></section>
    <section><h2>The first 500</h2><p>Describe what you want to lead. Explore a role at the Wharf, 500 Queen Street or in a co-op. Everyone can propose changes.</p><a href="queens-terms.html">Draft terms</a> · <a href="queens-layer.html">Who decides?</a> · <a href="portal.html#groups">My groups</a></section>
    <section><h2>Constitution builder</h2><p>Draft the rules for the company, fund, foundation or network. Explore how the Wharf, the incubator and local co-ops fit together.</p><a href="constitution.html">Start a draft or open a saved version →</a></section>
    <section><h2>Supporters &amp; investors</h2><p>Choose separate interests in backing enterprises, crowdfunding, volunteering or legislative change. Everyone chooses which proposals they support.</p><a href="portal.html#profile">My interests</a> · <a href="queens-australia.html">Funding illustration</a> · <a href="queens-wharf-model.html">Purchase model</a></section>
    <section><h2>Projects &amp; AI Queens</h2><p>Explore 120 ventures and 24 AI guides. Your saved pathway stays in this browser. Bring a guide’s question into a draft when you choose.</p><a href="network.html">Saved pathway</a> · <a href="queens-council.html">Ask a Queen</a> · <a href="queens-origins.html">Original plans</a></section>
    <section><h2>Site development</h2><p>The Webmaster can plan changes, check live pages and track releases. Access requires a personal account and a single-use invitation.</p><a href="webmaster.html">Webmaster registration &amp; sign in →</a></section>
    <section><h2>Public database</h2><p>Search the catalogue, fields and Queens. Download the same public records the site uses.</p><a href="network.html">Browse records</a> · <a href="data/network.json">Network data</a> · <a href="data/queens-layer.json">Decision map</a></section>
    <section><h2>Participant database</h2><p>Cloudflare D1 · <code>500-queens-participants</code>. The 500 Queens Worker checks access to accounts, invitations, responses and work. A group sees its agreed work. Only authorised database administrators have access to the underlying tables.</p><a href="portal.html#security">Manage my account</a> · <a href="https://dash.cloudflare.com/?to=/:account/workers/d1">Cloudflare D1 console ↗</a></section>
    </div><h2>The wider family</h2><p>Each community has its own accounts and agreements. You decide what to bring from one to another.</p>
    <div class="actions"><a href="https://sandysportsclub.com/">Sandy Sports</a><a href="https://readysetco-op.com/">Ready SETCO</a><a href="https://p4a.xyz/">P4A</a><a href="portal.html#help">Workflow cheat sheets</a></div></div>"""
