import './build-worker.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {default:worker}=await import('../work/500-queens.mjs');
const db=new DatabaseSync(':memory:');
db.exec('PRAGMA foreign_keys=ON;'+readFileSync('worker/participants.sql','utf8'));
const env={PARTICIPATION_LIMIT:{limit:()=>({success:true})},PARTICIPANTS:{
  prepare(sql){const s=db.prepare(sql);return {bind(...v){return {
    first:()=>s.get(...v),all:()=>({results:s.all(...v)}),
    run:()=>sql.includes('RETURNING')?{results:s.all(...v)}:{meta:s.run(...v)}
  }}}},
  batch(stmts){db.exec('BEGIN');try{const r=stmts.map(s=>s.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}
}};
const origin='https://500queens.xyz', cookies={};
async function api(user,action,fields={},expected=200){
 const body=JSON.stringify({action,...fields});
 const r=await worker.fetch(new Request(origin+'/api/participant',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','Content-Length':String(Buffer.byteLength(body)),Cookie:cookies[user]||''},body}),env);
 const data=await r.json();
 assert.equal(r.status,expected,action+' '+JSON.stringify(data.error));
 if(r.headers.has('Set-Cookie'))cookies[user]=r.headers.get('Set-Cookie').split(';')[0];
 assert.match(r.headers.get('Cache-Control'),/no-store/);
 return data;
}
const proof='a'.repeat(64);
const create=async username=>api(username,'create',{username,proof,interests:['first500','supporter','investor'],consent:true});
const {recovery}=await create('alice');await create('betty');await create('casey');
const a=await api('alice','read'),b=await api('betty','read');
await api('none','read',{},401);
const offer={topic:'street',terms:'Calendar for one event',rights:['editor','calendar'],invitees:[b.id]};
await api('alice','invite',{...offer,invitees:['0'.repeat(32)]},400);
const {discussions:[d]}=await api('alice','invite',offer);
assert.equal(d.active,0);assert.equal((await api('casey','read')).discussions.length,0);
const event={kind:'event',title:'First meeting',room:d.id,wording:1,scheduled:'2027-04-21T09:30',content:'Agenda',channel:'Ballroom',stage:'Draft'};
await api('alice','save',event,409);
const yes={id:d.id,answer:'assent',revision:1};
await api('casey','answer',yes,404);
await api('alice','answer',yes);
await api('betty','answer',yes,409);
await api('betty','answer',{...yes,revision:2});
const draft={...event,kind:'constitution',scheduled:'',title:'Trust deed',content:'Draft for discussion'};
const saved=await api('alice','save',draft);
await api('alice','save',{...draft,id:saved.id,version:1},400);
await api('alice','save',{...draft,stage:'Ready'},400);
await api('betty','save',draft,409);
assert.equal((await api('betty','list',draft)).items[0].id,saved.id);
assert.equal((await api('casey','list',draft)).items.length,0);
const row=await api('betty','save',event);
assert.equal((await api('alice','list',event)).items.length,1);
assert.equal((await api('casey','list',event)).items.length,0);
await api('casey','save',event,409);
await api('betty','save',{...event,kind:'social'},409);
await api('alice','save',{...event,id:row.id,version:1});
await api('betty','save',{...event,id:row.id,version:1},409);
const updated=await api('betty','revise',{...offer,id:d.id,terms:'Second event',revision:3});
assert.equal((await api('alice','list',draft)).items.length,0);
await api('alice','save',draft,409);
assert.deepEqual(updated.discussions[0].answers,{});assert.equal((await api('alice','list',event)).items.length,0);
await api('alice','answer',{...yes,revision:4,answer:'withdraw'});
await api('betty','answer',{...yes,revision:5},409);
await api('alice','recover',{username:'alice',proof,code:recovery});
await api('alice','recover',{username:'alice',proof,code:recovery},401);
await api('alice','delete',{confirm:a.id});
assert.equal((await api('betty','read')).discussions.length,0);
assert.equal((await api('betty','list',{kind:'event'})).items.length,1);
assert.equal((await api('betty','month',{kind:'event',month:'2027-04'})).days[0].events,1);
assert.equal((await api('betty','reminders')).items.length,1);
await api('betty','logout');await api('betty','read',{},401);
console.log('PASS accounts, invite rollback, three identities, roles, edits, renewed assent, withdrawal, recovery and removal');
