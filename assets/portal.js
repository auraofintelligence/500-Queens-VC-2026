(()=>{
'use strict';
const el=id=>document.getElementById(id), show=(id,v)=>el(id).hidden=!v;
const msg=(s,alert=false)=>{el('desk-message').textContent=s;el('desk-message').hidden=!s;if(alert)el('desk-message').focus()};
const webmasterPage=el('desk').hasAttribute('data-webmaster');
if(location.origin!=='https://500queens.xyz' && !['127.0.0.1','localhost'].includes(location.hostname)){
  el('desk-message').innerHTML=webmasterPage?'<a class="button" href="https://500queens.xyz/webmaster.html">Open Webmaster registration &amp; sign in →</a>':'<a class="button" href="https://500queens.xyz/portal.html">Open the secure member area →</a>';return;
}
const esc=v=>String(v??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
const inputs=f=>Object.fromEntries(new FormData(f));
const interests={first500:'The first 500',member:'Member',supporter:'Supporter',investor:'Investor',mentor:'Mentor',coop:'Co-op',partner:'Project partner',policy:'Legislative change',crowdfunding:'Crowdfunding'};
const topics={wharf:'Queen’s Wharf',street:'500 Queen Street',capital:'Capital & ownership',compute:'Co-ops & compute',work:'Work & succession',voice:'Public decisions',mission:'Ideas & identity',member:'Joining the network',giving:'Crowdfunding',policy:'Legislative change'};
const roles={reader:'Read only',records:'Records & tasks',social:'Social Studio',calendar:'Calendar',editor:'Edit all work areas'};
const tabs={overview:'Overview',profile:'My details',groups:'My groups & roles',task:'Tasks & reminders',event:'Calendar',record:'Records & content',social:'Social Studio',learn:'Learning & work',security:'Account security',webmaster:'Webmaster',help:'Cheat sheets'};
const opts=(obj,key)=>Object.entries(obj).map(([k,v])=>'<option value="'+esc(k)+'" '+(key===k?'selected':'')+'>'+esc(v)+'</option>').join('');
const button=(id,label)=>'<button type="button" class="button secondary" data-action="'+id+'">'+label+'</button>';
el('desk-tool').innerHTML=opts({...tabs,constitution:'Constitution builder'});
el('desk-tool').onchange=()=>{const tool=el('desk-tool').value;if(tool==='constitution')location.assign('constitution.html');else location.hash=tool};
let month='',day='',pageChoice='';
let me,room='',tab='overview',offset=0,version=0,busy=false;
const group=()=>me?.discussions.find(x=>x.id===room);
const role=()=>group()?.permissions[me.id]||(room?'reader':'editor');
const allowed=k=>k==='webmaster'?me.webmaster&&!room:role()==='editor'||role()===({record:'records',task:'records',event:'calendar',social:'social'}[k]);
const area=el('desk-content');
function hint(){show('setup-hint',!webmasterPage&&location.hash==='#webmaster')}
hint();
function signedOut(){
  document.querySelectorAll("#desk-entry form").forEach(f=>f.reset());
  me=null;room='';pageChoice='';offset=0;version++;area.replaceChildren();
  for(const id of ['identity','new-code','room'])el(id).replaceChildren();
  if(!webmasterPage)show('web-entry',true);
  show('recovery-card',false);show('desk-inside',false);show('desk-entry',true);
}
async function api(action,data={}){
  const r=await fetch('/api/participant',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,action,actor:me?.id})});
  const x=await r.json().catch(()=>({error:'Member service unavailable.'}));
  if(!r.ok){if(r.status===401&&me)signedOut();throw Error(x.error||'Please try again.');}
  return x;
}
let pendingView=false;
async function run(work){
  // Remember the last navigation choice while a previous request is still running.
  if(busy){if(work===render)pendingView=true;return}
  busy=true;msg('');
  try{await work()}catch(e){msg(e.message,true)}finally{
    busy=false;
    if(pendingView){pendingView=false;if(me)await run(render)}
  }
}
function choices(list=[]){
 return '<fieldset><legend>My interests</legend>'+Object.entries(interests).map(([k,v])=>'<label class="tick"><input name="interests" type="checkbox" value="'+k+'" '+(list.includes(k)?'checked':'')+'> '+v+'</label>').join('')+'</fieldset>';
}
function prefs(f){
 const a=new FormData(f).getAll('interests');if(!a.length)throw Error('Select at least one interest.');
 return {interests:a,contact:f.elements.contact?.value.trim()||'',contactConsent:f.elements.contactConsent?.checked||false};
}
async function proof(username,pw){
 const bytes=s=>new TextEncoder().encode(s);
 const key=await crypto.subtle.importKey('raw',bytes(pw),'PBKDF2',false,['deriveBits']);
 const hash=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:bytes('500queens.xyz/v1/'+username)},key,256);
 return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
if(!webmasterPage)el('register').querySelector('.interest-options').innerHTML=choices();
for(const [id,action] of [['sign-in','login'],['recover','recover'],['register',webmasterPage?'create-webmaster':'create']]){
 el(id).onsubmit=e=>{e.preventDefault();run(async()=>{
   const f=el(id),v=inputs(f),username=v.username.toLowerCase().trim(),p=action==='create'?prefs(f):{};
   const submit=f.querySelector('button');
   submit.disabled=true;
   try{
    const r=await api(action,{username,proof:await proof(username,v.password),code:v.code?.trim(),accept:!!v.accept,consent:!!v.consent,...p});
    f.reset();
    if(webmasterPage)history.replaceState(null,'',location.pathname+'#webmaster');
    if(r.recovery){
     show('desk-entry',false);show('desk-inside',true);
     el('new-code').textContent=r.recovery;show('recovery-card',true);
    }
    await refresh();
    if(r.activated)msg('Webmaster account created. Save your recovery code below.');
    el('desk').scrollIntoView();
   }finally{submit.disabled=false}
 })};
}
el('hide-code').onclick=()=>{el('new-code').textContent='';show('recovery-card',false);if(tab==='webmaster'){msg('');el('desk-area').scrollIntoView()}};
document.querySelector('.signout').onclick=()=>run(async()=>{await api('logout');signedOut();msg('Signed out.');el('desk').scrollIntoView()});
async function refresh(action='read',p={}){
 me=await api(action,{offset:me?.offset||0,...p});
 if(!webmasterPage)show('web-entry',false);
 show('desk-entry',false);show('desk-inside',true);
 if(!group()?.active)room='';
 el('identity').textContent=me.username;
 const rooms={'':'My personal desk'};
 for(const g of me.discussions.filter(g=>g.active))rooms[g.id]=topics[g.topic]+' · '+g.id.slice(0,6);
 el('room').innerHTML=opts(rooms,room);
 el('desk-nav').innerHTML=Object.entries(tabs).map(([k,v])=>'<a href="#'+k+'">'+v+'</a>').join('')+'<a href="constitution.html">Constitution builder</a>';
 await render();
}
el('room').onchange=()=>{room=el('room').value;offset=0;msg('');render().catch(e=>msg(e.message,true))};
const labels={task:'Task',event:'Event',social:'Post',webmaster:'Site change',record:'Record'};
function personal(){
 area.innerHTML='<p>Participant ID <code>'+me.id+'</code></p><p>Use this ID for group invitations. Your email stays out of shared workbenches.</p><form id="profile-form">'+choices(me.interests)+'<label>Optional contact email<input type="email" name="contact" maxlength="254" value="'+esc(me.contact)+'"></label><label class="tick"><input type="checkbox" name="contactConsent" '+(me.contact?'checked':'')+'> 500 Queens may use this email to follow up on the interests I selected. Clear the email to opt out.</label><button class="button">Save my details</button></form>';
 el('profile-form').onsubmit=e=>{e.preventDefault();run(async()=>{await refresh('profile',prefs(el('profile-form')));msg('Details saved.')})};
}
function negotiation(g){
 const current=g||{topic:'wharf',terms:'',members:[me.id,''],permissions:{}};
 area.innerHTML='<h3>'+(g?'Propose new wording':'Start a group')+'</h3><p>Each person reviews the wording and their permissions. Anyone in the group can suggest a revision. A revision immediately pauses shared access until everyone agrees again.</p><form id="propose"><label>Bring in an optional <a href="queens-terms.html">Queens draft</a><input type="file" id="bring" accept=".json"></label><label>Topic<select name="topic">'+opts(topics,current.topic)+'</select></label><label>Work, scope, limits and review date<textarea name="terms" rows="6" maxlength="8000" required>'+esc(current.terms)+'</textarea></label><div id="people"></div>'+(!g?button('add','Add participant'):'')+'<p>All invitees see IDs, wording, permissions and responses. Everyone in an active group can read its work. Edit permissions include removal. If someone leaves or deletes their account, shared items return to their creators. Leave out sensitive information.</p><div class="actions"><button class="button">'+(g?'Propose changes':'Invite participants')+'</button>'+button('back','Cancel')+'</div></form>';
 const f=el('propose');
 function add(id=''){
  let i=el('people').children.length;if(i>=12)return;
  const row=document.createElement('div');row.className='who';
  row.innerHTML='<label>'+(i?'Participant ID':'My ID')+'<input name="person" value="'+esc(id)+'" pattern="[a-f0-9]{32}" required '+(id?'readonly':'')+'></label><label>Proposed permission<select name="role">'+opts(roles,current.permissions[id]||'reader')+'</select></label>'+(!id?button('drop','Remove'):'');
  if(!id)row.querySelector('button').onclick=()=>row.remove();
  el('people').append(row);
 }
 current.members.forEach(add);
 if(!g)f.querySelector('[data-action=add]').onclick=()=>add();
 f.querySelector('[data-action=back]').onclick=groups;
 el('bring').onchange=async e=>{
  try{let file=e.target.files[0];if(!file||file.size>48000)throw Error();
   const d=JSON.parse(await file.text());if(d.format!=='500Queens/1'||!Object.hasOwn(topics,d.topic))throw Error();
   const words=['proposal','parties','scope','support','review'].map(k=>k+' · '+String(d[k]||'')).join('\n\n');
   if(words.length>8000)throw Error(); f.elements.terms.value=words;f.elements.topic.value=d.topic;msg('Review the wording. Previous answers were left out.');
  }catch{msg('Choose a valid 500 Queens draft.',true)}
 };
 f.onsubmit=e=>{e.preventDefault();run(async()=>{
  const v=new FormData(f);const p={topic:v.get('topic'),terms:v.get('terms'),rights:v.getAll('role'),invitees:v.getAll('person').slice(1),offset:0};
  if(g)Object.assign(p,{id:g.id,revision:g.revision});
  await refresh(g?'revise':'invite',p);msg('Waiting for each participant, including you, to respond.');
 })};
}
function groups(){
 area.innerHTML='<p>My participant ID <code>'+me.id+'</code></p><div class="actions">'+button('new','Start a group')+button('refresh','Refresh')+'</div><p>Only the named accounts can respond. Agreement opens these digital tools. Employment, public representation, venue rights and financial commitments need separate agreements.</p>';
 area.querySelector('[data-action=new]').onclick=()=>negotiation();
 area.querySelector('[data-action=refresh]').onclick=()=>run(()=>refresh());
 for(const g of me.discussions){
  const closed=Object.values(g.answers).some(a=>['withdraw','decline'].includes(a));
  const card=document.createElement('article');card.className='desk-row';
  card.innerHTML='<p class="desk-tag">'+(closed?'Closed':g.active?'Agreed':'Open')+' · Wording '+g.wording+' · '+g.id.slice(0,6)+'</p><h3>'+topics[g.topic]+'</h3><p class="preserve">'+esc(g.terms)+'</p><small>Last wording by '+(g.edited_by===me.id?'you':g.edited_by)+'</small>'+g.members.map(id=>'<p><code>'+(id===me.id?'You':id)+'</code> · '+roles[g.permissions[id]]+' · '+({assent:'Agreed',decline:'Declined',withdraw:'Withdrawn'}[g.answers[id]]||'Pending')+'</p>').join('')+'<div class="actions">'+(closed?'':(g.active?button('open','Open group'):'')+(g.answers[me.id]?button('withdraw','Withdraw'):button('assent','I assent for myself')+button('decline','Decline'))+button('edit','Propose changes'))+'</div>';
  card.onclick=e=>{
   const a=e.target.dataset.action;if(!a)return;
   if(a==='edit')return negotiation(g);
   if(a==='open'){room=g.id;el('room').value=room;location.hash='overview';return}
   if(['decline','withdraw'].includes(a)&&!confirm('Close this discussion and stop shared access?'))return;
   run(()=>refresh('answer',{answer:a,id:g.id,revision:g.revision}));
  };
  area.append(card);
 }
 pager(me.offset,10,me.more,n=>run(()=>refresh('read',{offset:n})));
}
function pager(start,size,more,go){
 for(const [v,n] of [['Previous',start-size],['Next',start+size]]){
   if(n<0||n>start&&!more)continue;
   const b=document.createElement('button');b.className='button secondary';b.textContent=v;b.onclick=()=>go(n);area.append(b);
 }
}
const dateLabel=s=>s?s.replace('T',' at ')+' Brisbane time':'No date set';
const brisbaneNow=()=>new Date(Date.now()+36000000).toISOString().slice(0,16);
function calendarFile(row){
 const start=Date.parse(row.scheduled+':00+10:00');
 const fmt=t=>new Date(t).toISOString().replace(/[-:]/g,'').slice(0,15)+'Z';
 const text=s=>s.replaceAll('\\','\\\\').replace(/[\r\n]+/g,'\\n').replace(/[,;]/g,'\\$&');
 const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//500 Queens//Desk//EN','BEGIN:VEVENT','UID:'+row.id+'@500queens.xyz','SEQUENCE:'+row.version,'DTSTAMP:'+fmt(Date.now()),'DTSTART:'+fmt(start),'SUMMARY:'+text(row.title),'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:500 Queens reminder','TRIGGER:-PT30M','END:VALARM','END:VEVENT','END:VCALENDAR',''];
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar'}));a.download='queens-'+row.kind+'.ics';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function editor(row={}){
 const k=tab;
 const stages={'Draft':'Draft','For review':'For review',Ready:'Ready',Done:'Done'};
 area.innerHTML='<h3>'+(row.id?'Edit ':'New ')+labels[k].toLowerCase()+'</h3><form id="edit-work"><label>Title<input name="title" maxlength="140" required value="'+esc(row.title)+'"></label><label>'+({event:'Where',record:'Project or source',task:'Who is involved?',social:'Channel or audience',webmaster:'Page or component'})[k]+'<input name="channel" maxlength="80" value="'+esc(row.channel)+'"></label><label>'+(k==='social'?'Post copy':'Details')+'<textarea name="content" maxlength="6000" rows="6">'+esc(row.content)+'</textarea></label><label>When · Brisbane time<input type="datetime-local" min="2000-01-01T00:00" max="2099-12-31T23:59" name="scheduled" '+(k==='event'?'required':'')+' value="'+esc(row.scheduled)+'"></label><label>Status<select name="stage">'+opts(stages,row.stage)+'</select></label><p>'+(room?'Everyone in this group can read this item.':'Saved to your own desk.')+' Nothing is posted externally.</p><div class="actions"><button class="button">Save '+labels[k].toLowerCase()+'</button>'+button('back','Cancel')+'</div></form>';
 el('edit-work').querySelector('[data-action=back]').onclick=()=>render().catch(e=>msg(e.message,true));
 const context={kind:k,room,wording:group()?.wording,id:row.id,version:row.version};
 el('edit-work').onsubmit=e=>{e.preventDefault();const fields=inputs(e.target);run(async()=>{await api('save',{...context,...fields});await render();msg('Saved.')})};
}
function item(row,preview=false){
 const card=document.createElement('article');card.className='desk-row';
 const when=row.scheduled && row.stage!=='Done'&&row.scheduled<brisbaneNow()?'Due · ':'';
 card.innerHTML='<p class="desk-tag">'+when+labels[row.kind]+' · '+esc(row.stage)+'</p><h3>'+esc(row.title)+'</h3><p>'+dateLabel(row.scheduled)+' '+esc(row.channel)+'</p>'+(preview?'':'<p class="preserve">'+esc(row.content)+'</p>')+'<div class="actions">'+(row.scheduled?button('remind','Add reminder'):'')+(preview?'<a href="#'+row.kind+'">View '+tabs[row.kind]+'</a>':(row.kind==='social'?button('copy','Copy post'):'')+(allowed(row.kind)?button('edit','Edit')+button('remove','Remove'):''))+'</div>';
 if(row.kind==='webmaster'&&/^[a-z0-9-]+\.html$/.test(row.channel)&&Object.hasOwn(window.queensPages||{},row.channel.slice(0,-5))){
   const link=document.createElement('a');link.href=row.channel;link.textContent='View page ↗';link.target='_blank';link.rel='noopener';
   card.querySelector('.actions').append(link);
 }
 card.onclick=e=>{
  const a=e.target.dataset.action;
  if(a==='edit')editor(row);
  if(a==='remind')calendarFile(row);
  if(a==='copy')run(async()=>{await navigator.clipboard.writeText(row.content);msg('Copied to your clipboard.')});
  if(a==='remove'&&confirm('Remove this item from this workbench?'))run(async()=>{
    await api('remove',{room,kind:row.kind,wording:group()?.wording,id:row.id,version:row.version});await render();
  });
 };area.append(card);
}

function webmasterPanel(){
 if(!me.webmaster){
  area.innerHTML='<h3>Set up the Webmaster desk</h3><p>Signed in as <strong>'+esc(me.username)+'</strong>. This role covers website development, page checks and your own release notes. It gives no access to other accounts, no publishing credentials and no authority over the organisation or its money.</p><form id="web-activate" method="post"><label>Single-use invitation code<input name="code" type="password" autocomplete="off" pattern="[a-f0-9]{64}" maxlength="64" required></label><label class="tick"><input type="checkbox" name="accept" required> I accept this role for website development on this account.</label><button class="button">Activate my desk</button></form>';
  el('web-activate').onsubmit=e=>{
   e.preventDefault();
   const f=e.target,code=f.elements.code.value,accept=f.elements.accept.checked;
   run(async()=>{
    await api('activate-webmaster',{code,accept});
    f.reset();await refresh();msg('Webmaster desk activated for '+me.username+'.');
   });
  };
  return;
 }
 const pages=Object.entries(window.queensPages||{}).filter(([key])=>/^[a-z0-9-]+$/.test(key));
 area.innerHTML='<p class="desk-tag">Site development · '+esc(me.username)+'</p><p>Track work on 500queens.xyz here. Publishing still happens through GitHub and Cloudflare.</p>'+
  '<div class="desk-shortcuts"><a href="https://github.com/auraofintelligence/500-Queens-VC-2026" target="_blank" rel="noopener">Repository ↗</a><a href="https://github.com/auraofintelligence/500-Queens-VC-2026/actions" target="_blank" rel="noopener">Deployments ↗</a><a href="https://dash.cloudflare.com/?to=/:account/workers/services/view/500-queens" target="_blank" rel="noopener">Cloudflare Worker ↗</a><a href="system.html">System &amp; database</a></div>'+
  '<h3>Check a page</h3><label>Find by name or address<input id="web-search" type="search" placeholder="Wharf, constitution, AI Queens…"></label><label>Site pages<select id="web-page"></select></label>'+
  '<div class="actions"><a id="web-open" target="_blank" rel="noopener">Open page ↗</a>'+button('verify','Check live page')+button('track','Plan a change')+'</div><p id="web-result" role="status"></p>'+
  '<details><summary>Release checklist</summary><ol><li>Pick a page and record the change, why it matters and how to test it.</li><li>Check the source, permissions, mobile view and desktop view. Move the change to For review.</li><li>Review the diff and run the project checks. When ready, publish through the existing repository.</li><li>Check the live page and try the affected feature. Record the commit and result before marking it Done.</li></ol></details>'+
  '<details><summary>Leave this role</summary><p>You will lose access to your development list and its reminders. Your other work stays in your account. The used setup code cannot be reused.</p>'+button('leave','Leave Webmaster role')+'</details><h3>Development list</h3>';
 const select=el('web-page'),open=el('web-open'),out=el('web-result');
 const verify=area.querySelector('[data-action=verify]'),track=area.querySelector('[data-action=track]');
 const point=()=>{
  out.textContent='';open.hidden=verify.disabled=track.disabled=!select.value;
  if(select.value)open.href=select.value+'.html';
 };
 el('web-search').oninput=()=>{
  const q=el('web-search').value.trim().toLowerCase();
  select.replaceChildren(...pages.filter(([k,v])=>(k+'.html '+v).toLowerCase().includes(q)).map(([k,v])=>new Option(v+' · '+k+'.html',k)));
  point();if(!select.value)out.textContent='No matching pages.';
 };
 select.onchange=point;el('web-search').oninput();
 if(pageChoice&&pages.some(([k])=>k===pageChoice)){select.value=pageChoice;point()}
 verify.onclick=async()=>{
  const path=select.value+'.html';out.textContent='Checking '+path+'…';
  try{
   const r=await fetch(path,{method:'HEAD',cache:'no-store'});
   if(path===select.value+'.html')out.textContent=path+' · HTTP '+r.status+(r.ok?' · Page responds. Open it to check how it works.':' · Check the deployment.');
  }catch{if(path===select.value+'.html')out.textContent='Could not reach '+path+'.'}
 };
 track.onclick=()=>{pageChoice=select.value;editor({channel:pageChoice+'.html'})};
 area.querySelector('[data-action=leave]').onclick=()=>{
  if(confirm('End your Webmaster role and close the development list?'))run(async()=>{await api('leave-webmaster',{confirm:me.id});await refresh();msg('Webmaster access ended.')});
 };
}

async function render(){
 if(!me)return;
 const stamp=++version,key=location.hash.slice(1);
 tab=Object.hasOwn(tabs,key)?key:(webmasterPage?'webmaster':'overview');el('desk-tool').value=tab;
 el('room').disabled=tab==='webmaster';
 if(tab==='webmaster'){room='';el('room').value=''}
 for(const a of el('desk-nav').children){if(a.hash==='#'+tab)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}
 area.parentNode.querySelector('h2')?.remove();
 const heading=document.createElement('h2');heading.textContent=tabs[tab];area.before(heading);
 area.replaceChildren();
 if(tab==='webmaster'&&!me.webmaster)return webmasterPanel();
 if(tab==='help'){area.innerHTML='<a href="#help">Open the workflow cheat sheets below ↓</a>';return}
 if(tab==='profile')return personal();
 if(tab==='groups')return groups();
 if(tab==='security'){
   area.innerHTML='<p>Signed in as <b>'+esc(me.username)+'</b>. Use your recovery code at sign-in to replace a lost password. This signs out all current sessions and issues a new code.</p><p>Deleting your account also removes your work and any discussions you are a party to, including items you created. Other creators keep their items on their personal desks.</p>'+button('delete','Delete my account');
   area.querySelector('button').onclick=()=>{if(prompt('Type your participant ID to delete your account and associated group records. '+me.id)===me.id)run(async()=>{await api('delete',{confirm:me.id});signedOut();msg('Account removed.')})};return;
 }
 if(tab==='learn'){
   area.innerHTML='<p><a href="queens-council.html">Ask one of the 24 Queens</a> about an enterprise, then bring the draft into My groups. Your saved pathway is local to this browser.</p><p><a href="network.html">My pathway</a> · <a href="queens-terms.html">Draft terms</a> · <a href="queens-layer.html">Decisions at the Wharf and 500 Queen Street</a></p><p><a href="system.html">Other family workspaces →</a></p>';return;
 }
 if(tab==='overview'){
   area.innerHTML=(me.webmaster?'<a class="button" href="#webmaster">Open Webmaster desk →</a>':'<a href="#webmaster">Activate Webmaster invitation →</a>')+'<p>'+(room?'Your permission · '+roles[role()]:'Choose a personal task or open a group you have agreed to work with.')+'</p><div class="desk-shortcuts"><a href="#groups">My groups &amp; invitations</a><a href="#task">Plan a task</a><a href="#event">Calendar</a><a href="#social">Social Studio</a></div><h3>Reminders</h3><p>Next dated items in this workbench. Import an alert into your calendar with Add reminder.</p>';
   const lists=await api('reminders',{room});if(version!==stamp)return;
   if(!lists.items.length)area.insertAdjacentHTML('beforeend','<p>No dated work waiting.</p>');
   lists.items.forEach(r=>item(r,true));return;
 }
 const k=tab;
 const result=await api('list',{kind:k,room,offset,day});if(version!==stamp)return;
 if(k==='webmaster'){
   webmasterPanel();
   if(!result.items.length)area.insertAdjacentHTML('beforeend','<p>Choose a page above to plan your first change.</p>');
   result.items.forEach(r=>item(r));pager(offset,30,result.more,n=>{offset=n;run(render)});return;
 }
 area.innerHTML='<p>'+({task:'Plan the next step. Give a task a date for a reminder.',record:'Write a brief, a decision record or a draft page for review.',social:'Plan posts and review wording before you copy it to your channel.',event:'Your agenda in Brisbane time. Add a reminder to your own calendar.'})[k]+'</p>';
 if(k==='event'){
   if(!month)month=brisbaneNow().slice(0,7);
   const counts=await api('month',{kind:k,room,month});if(version!==stamp)return;
   const date=new Date(month+'-01T00:00:00Z');
   const label=date.toLocaleString('en-AU',{month:'long',year:'numeric',timeZone:'UTC'});
   const shift=n=>{date.setUTCMonth(date.getUTCMonth()+n);return date.toISOString().slice(0,7)};
   const num=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
   const calendar=document.createElement('div');
   calendar.innerHTML='<div class="month-head"><button aria-label="Previous month" '+(month==='2000-01'?'disabled':'')+'>←</button><b>'+label+'</b><button aria-label="Next month" '+(month==='2099-12'?'disabled':'')+'>→</button></div><div class="month-days">'+['M','T','W','T','F','S','S'].map(d=>'<span>'+d+'</span>').join('')+'<span></span>'.repeat((date.getUTCDay()+6)%7)+'</div>';
   calendar.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{month=shift(i?1:-1);day='';offset=0;run(render)});
   for(let i=1;i<=num;i++){
     const key=month+'-'+String(i).padStart(2,'0'),b=document.createElement('button'),n=counts.days.find(c=>Number(c.day)===i)?.events||0;
     b.textContent=i+(n?' •':'');b.classList.toggle('has-event',!!n);b.setAttribute('aria-label',key+' · '+n+' events');b.setAttribute('aria-pressed',day===key);
     b.onclick=()=>{day=day===key?'':key;offset=0;run(render)};calendar.lastChild.append(b);
   }
   area.append(calendar);area.insertAdjacentHTML('beforeend','<p>'+(day?'Showing '+day+'. Tap again for all dates.':'All dates · Dots mark scheduled events.')+'</p>');
 }
 if(allowed(k)){
   area.insertAdjacentHTML('beforeend',button('new','New '+labels[k].toLowerCase()));area.querySelector('[data-action=new]').onclick=()=>editor(k==='event'&&day?{scheduled:day+'T09:00'}:{});
 }else area.insertAdjacentHTML('beforeend','<p>Read only under the current agreement.</p>');
 if(!result.items.length)area.insertAdjacentHTML('beforeend','<p>No items on this page.</p>');
 result.items.forEach(r=>item(r));pager(offset,30,result.more,n=>{offset=n;run(render)});
}
window.addEventListener('hashchange',()=>{hint();offset=0;msg('');if(me){run(render);if(location.hash!=='#help')el('desk-inside').scrollIntoView()}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
refresh().then(()=>msg('')).catch(e=>{signedOut();msg(e.message==='Please sign in.'?'':e.message)});
})();
