// The build supplies defaults, names, cases and calculate from the live calculator.
const origin = 'https://auraofintelligence.github.io/500-Queens-VC-2026/';
const home = 'https://500queens.xyz/';
const headers = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Cache-Control': 'public, max-age=120'
};
const rows = Object.entries(names).map(([key, label]) => {
  const [changes, note] = cases[key];
  const inputs = {...defaults, ...changes};
  const results = calculate(inputs);
  // Keep the original key for existing API clients.
  results.equityShare = results.votes;
  return {key, label, note, inputs, results};
});

function compare(csv) {
  if (!csv) return Response.json({
    model: home + 'queens-wharf-model.html',
    status: 'Illustrative scenarios. Gaming income is included in the base case. No funding is committed.',
    units: 'AUD millions. Rates in inputs are percentages. Yield and equityShare are fractions. The legacy votes field repeats equityShare. Voting rights remain open to negotiation.',
    scenarios: rows
  }, {headers});
  const lines = [['Scenario','Cost (A$m)','Loan (A$m)','Equity (A$m)','Annual loan payments (A$m)',
    'Annual cash after payments (A$m)','Cash return (%)','Illustrative equity share for 500 Queens backers (%)','Documented funding (A$m)','Assumption']];
  for (const {label, results:r, note} of rows) {
    lines.push([label, r.uses, r.loan, r.equity, r.service, r.residual,
      r.yield == null ? '' : 100*r.yield, r.equityShare == null ? '' : 100*r.equityShare, r.evidenced, note]);
  }
  const body = lines.map(line => line.map(value => typeof value === 'number'
    ? value.toFixed(2) : '"' + value.replaceAll('"','""') + '"').join(',')).join('\r\n');
  return new Response('\uFEFF' + body + '\r\n', {headers:{...headers,
    'Content-Type':'text/csv; charset=utf-8',
    'Content-Disposition':'attachment; filename="500-queens-wharf-six-scenarios.csv"'}});
}

function rewritePage(page,notice,copy) {
  const rewriter = new HTMLRewriter();
  for (const [selector, attr] of [['link[rel="canonical"]','href'],['base','href'],['meta[property^="og:"]','content']]) {
    rewriter.on(selector, {element(el) {
      const value = el.getAttribute(attr);
      if (value?.startsWith(origin)) el.setAttribute(attr, home + value.slice(origin.length));
    }});
  }
  rewriter.on('#wh-export', {element(el) {
    el.after('<a class="button secondary" href="/api/wharf/scenarios.csv">Compare all six presets (CSV)</a>', {html:true});
  }});
  if(copy?.live_title){
    for(const [selector,value] of [['main h1',copy.live_title],['main p.wh-lead',copy.live_body]]){
      rewriter.on(selector,{element(el){el.setInnerContent(value,{html:false})}});
    }
  }
  if(notice?.live_title){
    rewriter.on('main', {element(el){
      // Insert plain text only. No links, markup or scripting supplied by the editor.
      el.prepend('<aside class="wrap site-notice" aria-label="500 Queens announcement"><strong>'+htmlText(notice.live_title)+'</strong><p>'+htmlText(notice.live_body)+'</p></aside>',{html:true});
    }});
  }
  return rewriter.transform(page);
}

const htmlText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
async function serve(req,env) {
  const url = new URL(req.url);
  let path = url.pathname;
  if (url.hostname === 'www.500queens.xyz' || url.protocol === 'http:') {
    url.host = '500queens.xyz';
    url.port = '';
    url.protocol = 'https:';
    return Response.redirect(url.href, 308);
  }
  if (path === '/api/health') return Response.json({site:'500 Queens',status:'ok',scenarios:rows.length},
    {headers:{...headers,'Cache-Control':'no-store'}});
  if (path === '/api/wharf/scenarios') return compare(false);
  if (path === '/api/wharf/scenarios.csv') return compare(true);
  if (path === '/api/queens') return Response.json({
    network:'/data/network.json', guides:'/data/queens.json', decisions:'/data/queens-layer.json',
    sources:'/data/reference-readers.json', wharf:'/api/wharf/scenarios', start:'/queens-australia.html',
    participation:'/portal.html', system:'/system.html', status:'Private accounts and shared workbenches. No verified ballots or payments.'
  },{headers});
  if (path.startsWith('/api/')) return Response.json({error:'Unknown endpoint'},{status:404,headers});

  // Only published site paths. Never forward browser credentials, search parameters or arbitrary hosts.
  if (path === '/') path = '/index.html';
  if (/^\/[a-z0-9-]+$/.test(path)) {
    url.pathname += '.html';
    return Response.redirect(url.href, 308);
  }
  const published = /^\/(?:[a-z0-9-]+\.html|robots\.txt|sitemap\.xml|(?:assets|sessions|references|data|docs)\/[A-Za-z0-9_./-]+)$/.test(path);
  const file = published ? path.slice(1) : '404.html';
  const versioned=['portal.html','webmaster.html','assets/portal.js','assets/desk.css'].includes(file);
  const upstream = await fetch(origin + file + (versioned?'?release=queens-admin-2':''), {
    redirect:'manual', cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':120,'400-599':0}}
  });
  if (!upstream.ok && upstream.status !== 404) throw Error('Site unavailable');
  const status = !published || upstream.status === 404 ? 404 : 200;
  const type = upstream.headers.get('Content-Type') || 'application/octet-stream';
  const options = {status,headers:{...headers,'Content-Type':type}};
  if (status === 404) options.headers['Cache-Control'] = 'no-store';
  if (['portal.html','webmaster.html','constitution.html'].includes(file)) {
    options.headers['Content-Security-Policy']="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'";
    options.headers['Cache-Control']='private, no-store';
  }
  if (type.startsWith('text/html')) {
    let notice,copy;
    if(status===200&&Object.hasOwn(tourOriginals,file)){
      options.headers['Cache-Control']='no-cache';
      try{copy=await env?.PARTICIPANTS?.prepare('SELECT live_title,live_body FROM tour_copy WHERE page=?').bind(file).first()}catch{ /* Use the published HTML if the editor is unavailable. */ }
    }
    if(file==='index.html' && status===200){
      options.headers['Cache-Control']='no-cache';
      try{notice=await env?.PARTICIPANTS?.prepare('SELECT live_title,live_body FROM site_notice WHERE slot=1').first()}catch{ /* The public site remains available during D1 outages. */ }
    }
    return rewritePage(new Response(upstream.body,options),notice,copy);
  }
  if (['sitemap.xml','robots.txt','assets/network.js','assets/site.js'].includes(file)) {
    // Small generated text files. Never buffer large images or document downloads.
    return new Response((await upstream.text()).replaceAll(origin, home),options);
  }
  if (/\.(?:woff2|webp|png|jpe?g|ico)$/.test(file)) options.headers['Cache-Control'] = 'public, max-age=86400';
  return new Response(upstream.body,options);
}

export default {
  async fetch(req,env) {
    if(new URL(req.url).pathname==='/api/participant'){
      try{return await participantAPI(req,env);}
      catch{return fail('Could not complete this request. Check the latest record before retrying.',503);}
    }
    if (!['GET','HEAD'].includes(req.method)) return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    try {
      const response = await serve(req,env);
      return req.method === 'HEAD' ? new Response(null,response) : response;
    } catch {
      console.error(JSON.stringify({event:'origin_error'}));
      return new Response(req.method === 'HEAD' ? null : 'The site is temporarily unavailable. Please try again shortly.',
        {status:502,headers:{'Cache-Control':'no-store','Retry-After':'60'}});
    }
  }
};
