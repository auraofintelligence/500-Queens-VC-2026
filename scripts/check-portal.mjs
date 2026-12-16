import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import assert from 'node:assert/strict';
import './build-worker.mjs';
const {default:worker}=await import('../work/500-queens.mjs');
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright');
const base=process.env.SITE_BASE||'http://127.0.0.1:8768/';
assert.match(base,/^http:\/\/127\.0\.0\.1:/);
const db=new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys=ON;'+readFileSync('worker/participants.sql','utf8'));
const env={PARTICIPATION_LIMIT:{limit:()=>({success:true})},PARTICIPANTS:{
 prepare(sql){const s=db.prepare(sql);return {bind(...v){return {
 first:()=>s.get(...v),all:()=>({results:s.all(...v)}),run:()=>sql.includes('RETURNING')?{results:s.all(...v)}:{meta:s.run(...v)}
 }}}},batch:stmts=>stmts.map(s=>s.run())}};
const b=await chromium.launch({headless:true,channel:'msedge'}),errors=[];
try {
const open=async(width)=>{
 const p=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
 p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message));let cookie='';
 await p.route('**/api/participant',async route=>{
  const body=route.request().postData();
  const r=await worker.fetch(new Request('https://500queens.xyz/api/participant',{method:'POST',body,headers:{'Content-Type':'application/json',Origin:'https://500queens.xyz','Content-Length':String(Buffer.byteLength(body)),Cookie:cookie}}),env);
  if(r.headers.has('Set-Cookie'))cookie=r.headers.get('Set-Cookie').split(';')[0];
  await route.fulfill({status:r.status,body:await r.text(),contentType:'application/json'});
 });
 return p;
};
const fits=async p=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,p.url()+' '+p.viewportSize().width);
const a=await open(390),z=await open(1370);
for(const width of (process.env.QUICK?[]:[320,390,768,1120,1450])){
 await a.setViewportSize({width,height:900});
 for(const loc of ['index','site-map','system','portal','queens-terms','queens-wharf','startup-cinematic-universe']){
 await a.goto(base+loc+'.html');await a.evaluate(()=>document.fonts.ready);await fits(a);
 await a.locator('.menu-toggle').click();await fits(a);
 await a.fill('#site-search','database');assert.ok(await a.locator('#site-results a[href="system.html"]').isVisible());await a.keyboard.press('Escape');
 }
}
await a.setViewportSize({width:390,height:900});
for(const [p,name] of [[a,'alice'],[z,'betty']]){
 await p.goto(base+'portal.html');await p.fill('#register [name=username]',name);
 await p.fill('#register [name=password]','only a local test passphrase');
 await p.check('#register [value=supporter]');await p.check('#register [name=consent]');await p.click('#register button');await p.waitForSelector('#new-code').catch(async e=>{console.log(errors,await p.locator('#desk-message').innerText(),await p.evaluate(()=>[...document.querySelectorAll('#register :invalid')].map(x=>x.name)));throw e});await p.click('#hide-code');await fits(p);
 await p.evaluate(()=>location.hash='groups');await p.waitForSelector('[data-action=new]');
}
const id=await z.locator('#desk-content code').first().innerText();
await a.click('[data-action=new]');await a.fill('[name=terms]','Planning for the Wharf');await a.locator('[name=person]').last().fill(id);
await a.locator('[name=role]').first().selectOption('editor');await a.locator('[name=role]').last().selectOption('calendar');
await a.click('#propose button:not([type])');await a.click('[data-action=assent]');await a.waitForSelector('[data-action=withdraw]');
await z.click('[data-action=refresh]');await z.click('[data-action=assent]');await z.click('[data-action=open]');
await z.click('[href="#event"]');await z.click('[data-action=new]');
await z.fill('[name=title]','First event');await z.fill('[name=scheduled]','2027-02-02T12:00');
await z.click('#edit-work button:not([type])');await z.waitForSelector('[data-action=remind]');
await z.click('[href="#social"]');await z.getByText('Read only under the current agreement.').waitFor();
await a.click('[data-action=refresh]');await a.click('[data-action=open]');await a.waitForSelector('[data-action=remind]');
await fits(a);await a.screenshot({path:'work/portal-phone.png'});
await z.screenshot({path:'work/portal-desktop.png'});
await a.selectOption('#desk-tool','social');await a.click('[data-action=new]');await a.fill('[name=title]','Plan post');
await a.click('#edit-work button:not([type])');await a.waitForSelector('[data-action=copy]');
await a.click('.signout');await a.waitForSelector('#sign-in');assert.deepEqual(errors,[]);console.log('PASS 35 layout checks, site search, two accounts, accepted team, calendar, reminders, social permissions, sign out.');
}finally{await b.close()}
