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
db.exec('PRAGMA foreign_keys=ON;'+readFileSync('worker/participants.sql','utf8')+readFileSync('worker/administration.sql','utf8'));
const env={PARTICIPATION_LIMIT:{limit:()=>({success:true})},PARTICIPANTS:{
 prepare(sql){const s=db.prepare(sql);return {bind(...v){return {
 first:()=>s.get(...v),all:()=>({results:s.all(...v)}),run:()=>sql.includes('RETURNING')?{results:s.all(...v)}:{meta:s.run(...v)}
 }}}},batch:stmts=>stmts.map(s=>s.run())}};
const setupCode='f'.repeat(64);
db.prepare('INSERT INTO webmaster_setup(slot,invitation_hash,expires) VALUES(1,?,?)').run(Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(setupCode))).toString('hex'),Date.now()+600000);
const b=await chromium.launch({headless:true,channel:'msedge'}),errors=[];
try {
const open=async(width)=>{
 const p=await b.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
 p.setDefaultTimeout(4500);p.on('pageerror',e=>errors.push(e.message));let cookie='';
 await p.route('**/api/participant',async route=>{
  const body=route.request().postData();
  if(JSON.parse(body).action==='reminders')await new Promise(r=>setTimeout(r,280));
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
 for(const loc of ['index','site-map','system','portal','webmaster','constitution','queens-terms','queens-wharf','startup-cinematic-universe']){
 await a.goto(base+loc+'.html');await a.evaluate(()=>document.fonts.ready);await fits(a);
 await a.locator('.menu-toggle').click();await fits(a);
 await a.fill('#site-search','database');assert.ok(await a.locator('#site-results a[href="system.html"]').isVisible());await a.keyboard.press('Escape');
 }
}
await a.setViewportSize({width:390,height:900});
for(const [p,name] of [[a,'alice'],[z,'betty']]){
 await p.goto(base+'portal.html');await p.fill('#register [name=username]',name);
 for(const selector of ['#register','#recover']){
  const password=p.locator(selector+' [name=password]');
  assert.equal(await password.getAttribute('minlength'),'7');
 }
 await p.fill('#register [name=password]','seventh');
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
await a.selectOption('#desk-tool','constitution');
await a.waitForSelector('#instrument option',{state:'attached'});
await fits(a);await a.screenshot({path:'work/constitution-phone.png'});
for(const option of await a.locator('#instrument option').evaluateAll(nodes=>nodes.map(n=>n.value))){
 await a.selectOption('#instrument',option);
 assert.ok((await a.locator('#sections button').count())>=5);await fits(a);
}
await a.selectOption('#instrument','trust');await a.selectOption('#route','retail');
assert.match(await a.innerText('#guidance'),/public company/);
await a.click('#use');await a.click('#next-clause');await a.fill('#words','The draft trustee term');
await a.click('#connect');await a.waitForSelector('#storage');
await a.selectOption('#workspace',{index:1});await a.waitForSelector('#save:enabled');await fits(a);
a.on('dialog',d=>d.accept());
await a.click('#save');await a.waitForFunction(()=>document.querySelector('#outcome').textContent.startsWith('Saved'));
await a.fill('#words','The revised trustee term');
assert.match(await a.locator('#changes').textContent(),/Earlier · The draft trustee term/);
await a.click('#save');await a.waitForFunction(()=>document.querySelector('#history').options.length===2);
await a.selectOption('#history',{index:1});await a.click('#load-version');await a.waitForSelector('#connect:enabled');
await a.locator('#sections button').nth(1).click();assert.equal(await a.inputValue('#words'),'The draft trustee term');
const [backup]=await Promise.all([a.waitForEvent('download'),a.click('#backup')]);
await a.click('#fresh');await a.setInputFiles('#file',await backup.path());
await a.waitForFunction(()=>document.querySelector('#notice').textContent.startsWith('Imported'));
assert.match(await a.locator('#paper').textContent(),/The draft trustee term/);
await a.setInputFiles('#file',{name:'bad.json',mimeType:'application/json',buffer:Buffer.from('{"type":"__proto__"}')});
await a.waitForFunction(()=>document.querySelector('#notice').textContent.startsWith('Choose'));
assert.match(await a.locator('#paper').textContent(),/The draft trustee term/);
await z.goto(base+'constitution.html');await z.screenshot({path:'work/constitution-desktop.png'});
await z.click('#connect');await z.waitForSelector('#storage');await z.selectOption('#workspace',{index:1});
await z.waitForSelector('#load-version:enabled');await z.click('#load-version');await z.waitForSelector('#connect:enabled');
assert.match(await z.locator('#paper').textContent(),/The revised trustee term/);assert.equal(await z.isVisible('#save'),false);
console.log('PASS seven document drafts, shared versions, review, permissions, download and validated import.');
await a.goto(base+'portal.html#webmaster');
await a.fill('#web-activate [name=code]',setupCode);await a.check('#web-activate [name=accept]');await a.click('#web-activate button');
await a.waitForSelector('#accept-admin');await a.click('#accept-admin');
await a.waitForSelector('.stats');await fits(a);
await a.screenshot({path:'work/administration.png'});
await a.goto(base+'portal.html');await a.waitForSelector('.stats');await a.selectOption('#desk-tool','overview');await a.waitForSelector('#desk-content a[href="#webmaster"]');
await a.click('#desk-content a[href="#webmaster"]');await a.waitForSelector('.stats');
await z.goto(base+'portal.html#support');await z.fill('#ask-webmaster [name=subject]','Wharf credits');
await z.fill('#ask-webmaster [name=message]','Please check this image.');
await z.click('#ask-webmaster button');await z.getByText('Wharf credits').waitFor();
await a.selectOption('#desk-tool','requests');await a.fill('[name=response]','Thanks, checking now.');
await a.click('.desk-row button');await a.waitForFunction(()=>document.querySelector('.desk-row .desk-tag')?.textContent.includes('In progress'));
await z.reload();await z.getByText('Thanks, checking now.').waitFor();
await a.selectOption('#desk-tool','people');await a.waitForSelector('#directory');
await a.fill('#directory [name=search]','betty');await a.click('#directory button:not([type])');
await a.waitForFunction(()=>document.querySelectorAll('#desk-area .desk-row').length===1);
await a.click('[data-action=invite-user]');await a.waitForSelector('#propose');
assert.equal(await a.locator('#propose [name=person]').last().inputValue(),id);
await a.selectOption('#desk-tool','notices');await a.fill('#notice-form [name=title]','Wharf open day');
await a.fill('#notice-form [name=body]','<b>Test only</b>');assert.equal(await a.locator('.site-notice b').count(),0);
await a.click('#notice-form button:not([type])');await a.click('[data-action=publish]');
await a.waitForSelector('[data-action=withdraw-notice]');await a.click('[data-action=withdraw-notice]');
await a.getByText('No notice is live.').waitFor();await a.selectOption('#desk-tool','history');
await a.getByText('Withdrew notice').waitFor();await fits(a);
await a.selectOption('#desk-tool','development');
console.log('PASS admin landing, member view, directory, role proposals, request and response, CMS, audit history');
await a.waitForSelector('#web-search');await fits(a);await a.fill('#web-search','constitution');
await a.click('[data-action=verify]');await a.waitForFunction(()=>document.querySelector('#web-result').textContent.includes('HTTP 200'));
await a.click('[data-action=track]');assert.equal(await a.inputValue('[name=channel]'),'constitution.html');
await a.fill('[name=title]','Review builder');await a.fill('[name=scheduled]','2027-03-01T12:00');await a.click('#edit-work button:not([type])');
await a.waitForSelector('[data-action=remind]');await a.click('[data-action=edit]');await a.selectOption('[name=stage]','Ready');await a.click('#edit-work button:not([type])');
await a.waitForSelector('[data-action=edit]');await fits(a);await a.locator('#desk-area').screenshot({path:'work/webmaster-phone.png'});
await z.goto(base+'portal.html#webmaster');await z.waitForSelector('#web-activate');assert.equal(await z.isVisible('#web-search'),false);
await a.reload();await a.waitForSelector('#web-search');assert.match(await a.innerText('#desk-area'),/Review builder/);
await a.getByText('Leave this role').click();await a.click('[data-action=leave]');await a.waitForSelector('#desk-content a[href="#webmaster"]');
console.log('PASS Webmaster scope, page check, plan, reminder, edit, refresh, separation and release');
await a.goto(base+'portal.html');await a.selectOption('#desk-tool','event');await a.waitForSelector('.month-days');await a.click('.signout');await a.waitForSelector('#sign-in');
assert.doesNotMatch(await a.innerText('#desk-entry'),/Sandy Sports|Ready SETCO|P4A/);
await a.click('#web-entry a');await a.waitForSelector('#register [name=code]');await fits(a);
assert.equal(await a.locator('#register [name=interests]').count(),0);
await a.screenshot({path:'work/register-webmaster.png'});
await z.goto(base+'webmaster.html');await z.waitForSelector('#web-activate');
await z.click('.signout');await z.waitForSelector('#sign-in');
await z.screenshot({path:'work/register-webmaster-wide.png'});
await z.fill('#sign-in [name=username]','betty');await z.fill('#sign-in [name=password]','seventh');
await z.click('#sign-in button');await z.waitForSelector('#web-activate');
const code2='e'.repeat(64);
db.prepare('UPDATE webmaster_setup SET invitation_hash=?,accepted_at=NULL,expires=?').run(Buffer.from(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code2))).toString('hex'),Date.now()+60000);
await a.fill('#register [name=code]',setupCode);
await a.fill('#register [name=username]','owner');await a.fill('#register [name=password]','shorty');
assert.equal(await a.locator('#register [name=password]').evaluate(e=>e.validity.tooShort),true);
await a.fill('#register [name=password]','orchard');
await a.check('#register [name=consent]');await a.check('#register [name=accept]');await a.click('#register button');
await a.waitForFunction(()=>document.querySelector('#desk-message').textContent.includes('invalid'));
await a.fill('#register [name=code]',code2);await a.click('#register button');
await a.waitForSelector('#new-code');await a.waitForSelector('#accept-admin');await a.click('#accept-admin');await a.waitForSelector('.stats');
const resetCode=await a.locator('#new-code').innerText();
await a.click('#hide-code');await fits(a);
await a.reload();await a.waitForSelector('.stats');await a.click('.signout');await a.waitForSelector('#sign-in');
await a.getByText('Recover access',{exact:true}).click();
await a.fill('#recover [name=username]','owner');await a.fill('#recover [name=code]',resetCode);
await a.fill('#recover [name=password]','newword');await a.click('#recover button');
await a.waitForSelector('#new-code');await a.waitForSelector('.stats');
console.log('PASS seven lowercase letters for registration, sign-in and Webmaster recovery');
console.log('PASS signed-out entry, single-step Webmaster signup, invalid code, persisted access, existing sign-in');
assert.deepEqual(errors,[]);console.log('PASS 45 layout checks, site search, two accounts, accepted team, calendar, reminders, social permissions, sign out.');
}finally{await b.close()}
