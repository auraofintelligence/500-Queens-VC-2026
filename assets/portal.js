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
const tabs={overview:'Overview',profile:'My details',join:'Use a group invitation',groups:'My groups & roles',task:'Tasks & reminders',event:'Calendar',record:'Records & content',social:'Social Studio',learn:'Learning & work',security:'Account security',support:'Ask the Webmaster',webmaster:'Webmaster',help:'Cheat sheets'};
const opts=(obj,key)=>Object.entries(obj).map(([k,v])=>'<option value="'+esc(k)+'" '+(key===k?'selected':'')+'>'+esc(v)+'</option>').join('');
const button=(id,label)=>'<button type="button" class="button secondary" data-action="'+id+'">'+label+'</button>';

el('desk-tool').onchange=()=>{const tool=el('desk-tool').value;if(tool==='constitution')location.assign('constitution.html');else location.hash=tool};
let month='',day='',pageChoice='';
let me,room='',tab='overview',offset=0,version=0,busy=false;
const group=()=>me?.discussions.find(x=>x.id===room);
const role=()=>group()?.permissions[me.id]||(room?'reader':'editor');
const allowed=k=>k==='webmaster'?me.webmaster&&!room:role()==='editor'||role()===({record:'records',task:'records',event:'calendar',social:'social'}[k]);
const area=el('desk-content');
function hint(){
 if(!webmasterPage){
  const tip=el('setup-hint');
  if(!tip.dataset.original)tip.dataset.original=tip.innerHTML;
  tip.innerHTML=location.hash==='#join'?'Sign in or create your account to review a group invitation. Have your code ready.':tip.dataset.original;
 }
 show('setup-hint',!webmasterPage&&['#join','#webmaster'].includes(location.hash))}
hint();
const headerLink=document.querySelector('#desk .desk-heading > a'), headerOriginal=headerLink?.outerHTML;
function signedOut(){
 if(headerOriginal)document.querySelector('#desk .desk-heading > a').outerHTML=headerOriginal;
  focusGroup='';inAdmin=webmasterPage;inviteSearch=inviteState=personQuery=interestFilter=requestFilter='';invitePerson=null;el('desk').classList.remove('admin-mode');document.querySelector('#desk h1').textContent=webmasterPage?'Webmaster':'My workbench';
  document.querySelector('#desk .desk-heading .desk-tag').textContent=webmasterPage?'500 Queens · Site administration':'500 Queens · Member area';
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
 const a=new FormData(f).getAll('interests');if(!a.length&&!(me?.webmaster&&f.id==='profile-form'))throw Error('Select at least one interest.');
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

 await render();
}
el('room').onchange=()=>{room=el('room').value;offset=0;msg('');render().catch(e=>msg(e.message,true))};
const labels={task:'Task',event:'Event',social:'Post',webmaster:'Site change',record:'Record'};
function personal(){
 area.innerHTML='<p>Participant ID <code>'+me.id+'</code></p><p>Use this ID for group invitations. Your email stays out of shared workbenches.</p><form id="profile-form">'+choices(me.interests)+'<label>Optional contact email<input type="email" name="contact" maxlength="254" value="'+esc(me.contact)+'"></label><label class="tick"><input type="checkbox" name="contactConsent" '+(me.contact?'checked':'')+'> 500 Queens may use this email to follow up on the interests I selected. Clear the email to opt out.</label><button class="button">Save my details</button></form>';
 el('profile-form').onsubmit=e=>{e.preventDefault();run(async()=>{await refresh('profile',prefs(el('profile-form')));msg('Details saved.')})};
}
function negotiation(g,person){
 const current=g||{topic:'wharf',terms:'',members:[me.id,person?.id||''],permissions:{}};
 area.innerHTML='<h3>'+(g?'Propose new wording':'Start a group')+'</h3><p>Each person reviews the wording and their permissions. Anyone in the group can suggest a revision. A revision immediately pauses shared access until everyone agrees again.</p><form id="propose"><label>Bring in an optional <a href="queens-terms.html">Queens draft</a><input type="file" id="bring" accept=".json"></label><label>Topic<select name="topic">'+opts(topics,current.topic)+'</select></label><label>Work, scope, limits and review date<textarea name="terms" rows="6" maxlength="8000" required>'+esc(current.terms)+'</textarea></label><div id="people"></div>'+(!g?button('add','Add participant'):'')+'<p>All invitees see IDs, wording, permissions and responses. Everyone in an active group can read its work. Edit permissions include removal. If someone leaves or deletes their account, shared items return to their creators. Leave out sensitive information.</p><div class="actions"><button class="button">'+(g?'Propose changes':'Invite participants')+'</button>'+button('back','Cancel')+'</div></form>';
 const f=el('propose');
 if(person)f.insertAdjacentHTML('afterbegin','<p>Proposing a role to <strong>'+esc(person.username)+'</strong>. Both of you review the same terms before work opens.</p>');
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
async function joinGroup(){
 area.innerHTML='<form id="review-invite"><p>Paste the code from your 500 Queens group invitation to read the proposal. You can review it without joining.</p><label>Group invitation code<input name="code" autocomplete="off" required maxlength="64"></label><button class="button">Review invitation</button></form><div id="proposal"></div>';
 const form=el('review-invite');
 form.oninput=()=>el('proposal').replaceChildren();
 form.onsubmit=e=>{e.preventDefault();run(async()=>{
  const code=form.elements.code.value.trim(),r=await api('invite-review',{code});
  if(code!==form.elements.code.value.trim())return;
  el('proposal').innerHTML='<h3>'+topics[r.topic]+'</h3><p class="preserve">'+esc(r.terms)+'</p><p>Your proposed role · '+roles[r.permission]+'<br>Webmaster · Edit all work areas in this group</p><p>Opening a discussion shares your participant ID with the Webmaster. You can then agree, propose changes or decline. Both people must agree before shared work opens.</p><div class="actions">'+button('discuss','Open discussion')+'<a href="#overview">Leave for now</a></div>';
  el('proposal').querySelector('button').onclick=()=>run(async()=>{
    await api('invite-open',{code,confirm:true});
    me.offset=0;location.hash='groups';await refresh();
  });
 })};
}
function groups(){
 area.innerHTML='<a href="#join">Use a group invitation →</a><p>My participant ID <code>'+me.id+'</code></p><div class="actions">'+button('new','Start a group')+button('refresh','Refresh')+'</div><p>Only the named accounts can respond. Agreement opens these digital tools. Employment, public representation, venue rights and financial commitments need separate agreements.</p>';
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
  card.id='discussion-'+g.id;area.append(card);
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
 const k=tab==='development'?'webmaster':tab;
 const stages={'Draft':'Draft','For review':'For review',Ready:'Ready',Done:'Done'};
 area.innerHTML='<h3>'+(row.id?'Edit ':'New ')+labels[k].toLowerCase()+'</h3><form id="edit-work"><label>Title<input name="title" maxlength="140" required value="'+esc(row.title)+'"></label><label>'+({event:'Where',record:'Project or source',task:'Who is involved?',social:'Channel or audience',webmaster:'Page or component'})[k]+'<input name="channel" maxlength="80" value="'+esc(row.channel)+'"></label><label>'+(k==='social'?'Post copy':'Details')+'<textarea name="content" maxlength="6000" rows="6">'+esc(row.content)+'</textarea></label><label>When · Brisbane time<input type="datetime-local" min="2000-01-01T00:00" max="2099-12-31T23:59" name="scheduled" '+(k==='event'?'required':'')+' value="'+esc(row.scheduled)+'"></label><label>Status<select name="stage">'+opts(stages,row.stage)+'</select></label><p>'+(room?'Everyone in this group can read this item.':'Saved to your own desk.')+' Nothing is posted externally.</p><div class="actions"><button class="button">Save '+labels[k].toLowerCase()+'</button>'+button('back','Cancel')+'</div></form>';
 el('edit-work').querySelector('[data-action=back]').onclick=()=>render().catch(e=>msg(e.message,true));
 const context={kind:k,room,wording:group()?.wording,id:row.id,version:row.version};
 el('edit-work').onsubmit=e=>{e.preventDefault();const fields=inputs(e.target);run(async()=>{await api('save',{...context,...fields});await render();msg('Saved.')})};
}
function item(row,preview=false){
 const card=document.createElement('article');card.className='desk-row';
 const when=row.scheduled && row.stage!=='Done'&&row.scheduled<brisbaneNow()?'Due · ':'';
 card.innerHTML='<p class="desk-tag">'+when+labels[row.kind]+' · '+esc(row.stage)+'</p><h3>'+esc(row.title)+'</h3><p>'+dateLabel(row.scheduled)+' '+esc(row.channel)+'</p>'+(preview?'':'<p class="preserve">'+esc(row.content)+'</p>')+'<div class="actions">'+(row.scheduled?button('remind','Add reminder'):'')+(preview?'<a href="#'+(row.kind==='webmaster'?'development':row.kind)+'">View '+(row.kind==='webmaster'?'site development':tabs[row.kind])+'</a>':(row.kind==='social'?button('copy','Copy post'):'')+(allowed(row.kind)?button('edit','Edit')+button('remove','Remove'):''))+'</div>';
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
 area.innerHTML='<p class="desk-tag">Site development · '+esc(me.username)+'</p><p>Track page changes here. Publish code through GitHub and Cloudflare.</p>'+
  '<div class="desk-shortcuts"><a href="https://github.com/auraofintelligence/500-Queens-VC-2026" target="_blank" rel="noopener">Repository ↗</a><a href="https://github.com/auraofintelligence/500-Queens-VC-2026/actions" target="_blank" rel="noopener">Deployments ↗</a><a href="https://dash.cloudflare.com/?to=/:account/workers/services/view/500-queens" target="_blank" rel="noopener">Cloudflare Worker ↗</a><a href="system.html">System &amp; database</a></div>'+
  '<p><a href="#tour">Edit a Wharf page →</a> · <a href="#notices">Homepage notice →</a></p><h3>Check a page</h3><label>Find by name or address<input id="web-search" type="search" placeholder="Wharf, constitution, AI Queens…"></label><label>Site pages<select id="web-page"></select></label>'+
  '<div class="actions"><a id="web-open" target="_blank" rel="noopener">Open page ↗</a>'+button('verify','Check live page')+button('track','Plan a change')+'</div><p id="web-result" role="status"></p>'+
  '<details><summary>Release checklist</summary><ol><li>Pick a page and record the change, why it matters and how to test it.</li><li>Check the source, permissions, mobile view and desktop view. Move the change to For review.</li><li>Review the diff and run the project checks. When ready, publish through the existing repository.</li><li>Check the live page and try the affected feature. Record the commit and result before marking it Done.</li></ol></details>'+
  '<details><summary>Leave this role</summary><p>Leaving removes your invitation register and ends access to administration, your development list and its reminders. Existing discussions and site drafts stay in place. Your other work stays in your account. The used setup code cannot be reused.</p>'+button('leave','Leave Webmaster role')+'</details><h3>Development list</h3>';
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
  if(confirm('End your Webmaster role and close the development list?'))run(async()=>{await api('leave-webmaster',{confirm:me.id});history.replaceState(null,'',location.pathname+'#overview');await refresh();msg('Webmaster access ended.')});
 };
}

const adminTabs={webmaster:'Administration',tour:'Wharf page editor',people:'People & access',invitations:'Invitation register',groups:'Groups & roles',requests:'Webmaster requests',notices:'Homepage notice',development:'Site development',history:'Audit history'};
const adminTools={...adminTabs,help:'Workflow cheat sheets',event:'Calendar',task:'Tasks & reminders',record:'Records & content',social:'Social Studio',constitution:'Constitution builder',security:'Account security',overview:'Open participant view'};
let tourPage='queens-wharf.html',focusGroup='',inAdmin=webmasterPage,inviteSearch='',inviteState='',personQuery='',interestFilter='',requestFilter='',invitePerson=null;
const dateTime=n=>new Date(n).toLocaleString('en-AU',{timeZone:'Australia/Brisbane',dateStyle:'medium',timeStyle:'short'});
function navigation(){
 const scoped=Object.hasOwn(adminTabs,tab);
 if(['overview','profile','learn','support','join'].includes(tab))inAdmin=false;
 else if(scoped&&tab!=='groups')inAdmin=true;
 const admin=me.webmaster&&inAdmin;
 const menu=admin?adminTools:{...tabs,constitution:'Constitution builder'};
 const link=k=>k==='constitution'?'constitution.html':'#'+k;
 el('room').parentElement.hidden=admin&&scoped;
 if(admin&&scoped){room='';el('room').value=''}
 el('desk-tool').innerHTML=opts(menu,tab);
 el('desk-nav').innerHTML=Object.entries(menu).map(([k,v])=>'<a href="'+link(k)+'" '+(k===tab?'aria-current="page"':'')+'>'+v+'</a>').join('');
 el('identity').innerHTML=esc(me.username)+(me.webmaster?'<small class="admin-switch"><a href="'+(admin?'#overview':'#webmaster')+'">'+(admin?'Participant view':'Webmaster administration')+' →</a></small>':'');
 el('desk').classList.toggle('admin-mode',admin);
 const homeLink=document.querySelector('#desk .desk-heading > a');
 if(homeLink&&!me.webmaster)homeLink.outerHTML=headerOriginal;
 if(homeLink&&me.webmaster){homeLink.href=admin?'#webmaster':'#overview';homeLink.textContent=admin?'All Webmaster tools':'My workbench'}
 document.querySelector('#desk .desk-heading .desk-tag').textContent=admin?'500 Queens · Administration':'500 Queens · Member area';
 document.querySelector('#desk h1').textContent=admin?'Webmaster':'My workbench';
}
async function management(stamp){
 const stay=()=>stamp===version&&me;
 const draw=html=>{if(stay())area.innerHTML=html};
 const card=(to,title,description)=>'<a href="#'+to+'"><strong>'+esc(title)+'</strong><span>'+esc(description)+'</span></a>';
 const action=(what,data,message)=>run(async()=>{await api(what,data);await render();msg(message)});
 const submit=(form,fn)=>{form.onsubmit=e=>{e.preventDefault();fn(inputs(form))}};
 const page=more=>pager(offset,20,more,n=>{offset=n;run(render)});
 const changeView=()=>{offset=0;run(render)};
 const addRow=html=>{const row=document.createElement('article');row.className='desk-row';row.innerHTML=html;area.append(row);return row};
 const work='<div class="admin-cards">'+card('tour','Wharf page editor','Edit a heading and introduction')+card('development','Site development','Check a page or plan a release')+card('groups','Groups & roles','Review terms and responses')+card('event','Calendar','Plan a meeting or review')+card('task','Tasks & reminders','Set priorities and due dates')+card('record','Records & content','Write a brief or record a decision')+card('social','Social Studio','Draft posts and plan a campaign')+'<a href="constitution.html"><strong>Constitution builder</strong><span>Draft and compare clauses</span></a>'+card('help','Workflow cheat sheets','Step by step guides')+'</div>';
 const duties={people:'Find accounts by name or interest. Pause or restore sign-in with a recorded reason.',invitations:'Create, track, cancel and replace invitations to discuss a group role.',requests:'Read questions from members and reply to each person.',notices:'Preview, save, publish or withdraw a homepage announcement.',history:'Review changes to access, invitations, replies and publishing.'};
 const protectedTools='<div class="admin-cards">'+Object.entries(duties).map(([k,v])=>card(k,adminTabs[k],v)).join('')+'</div>';
 if(tab==='tour'){
   const r=await api('admin-tour',{page:tourPage});if(!stay())return;
   tourPage=r.page;
   const live={title:r.live_title||r.original.title,body:r.live_body||r.original.body};
   const draft={title:r.draft_title||live.title,body:r.draft_body||live.body};
   draw('<label>Wharf tour page<select id="tour-page">'+opts(r.pages,r.page)+'</select></label><p><a target="_blank" rel="noopener" href="'+esc(r.page)+'">View live page ↗</a> · '+(r.live_title?'Edited introduction':'Original introduction')+'</p>'+
    '<details><summary>Current public wording</summary><strong>'+esc(live.title)+'</strong><p>'+esc(live.body)+'</p></details>'+
    '<form id="tour-editor"><label>Page heading<input name="title" maxlength="120" required value="'+esc(draft.title)+'"></label><label>Introduction<textarea name="body" rows="4" maxlength="650" required>'+esc(draft.body)+'</textarea></label>'+
    '<p class="desk-tag">Preview</p><div class="site-notice"><strong></strong><p></p></div><div class="actions"><button class="button">Save draft</button>'+button('original','Load original into editor')+(me.admin?button('go-live','Publish this page'):'<a href="#webmaster">Review publishing duties</a>')+'</div>'+
    '<p>Saving keeps this draft in site administration. Publishing changes the heading and introduction on 500queens.xyz. The GitHub copy stays as it is.</p></form>'+
    (r.live_title&&me.admin?button('restore','Restore original on live site'):''));
   const form=el('tour-editor'),publish=form.querySelector('[data-action=go-live]'),key={revision:r.revision,page:r.page};
   let dirty=false;
   form.oninput=()=>{
    const v=inputs(form);dirty=v.title!==draft.title||v.body!==draft.body;
    form.querySelector('strong').textContent=v.title;form.querySelector('.site-notice p').textContent=v.body;
    if(publish)publish.disabled=dirty||!r.draft_title||(v.title===live.title&&v.body===live.body);
   };
   form.oninput();
   el('tour-page').onchange=e=>{
    if(dirty&&!confirm('Discard unsaved edits to change pages?')){e.target.value=r.page;return}
    tourPage=e.target.value;changeView();
   };
   form.querySelector('[data-action=original]').onclick=()=>{form.elements.title.value=r.original.title;form.elements.body.value=r.original.body;form.oninput()};
   submit(form,v=>action('admin-tour-save',{...v,...key},'Tour draft saved.'));
   if(publish)publish.onclick=()=>{if(confirm('Publish the saved introduction on '+r.page+'?'))action('admin-tour-publish',{...key,confirm:true},'Tour introduction published.')};
   const restore=area.querySelector('[data-action=restore]');
   if(restore)restore.onclick=()=>{if(confirm('Restore the original wording on '+r.page+' and keep your saved draft?'))action('admin-tour-restore',{...key,confirm:true},'Original introduction restored.')};
   return;
 }
 if(tab!=='support'&&!me.admin){
   const home=tab==='webmaster';
   const panel='<div class="admin-accept"><strong>Member services & publishing</strong><p>Accept once to manage account access, issue invitations, reply to members and publish notices and Wharf introductions. Changes appear in the audit history. Group roles still need agreement.</p><button class="button" id="accept-admin">Accept these Webmaster duties</button></div>';
   draw(home?'<div class="actions"><a class="button" href="#development">Manage the site</a><a class="button secondary" href="#tour">Edit the Wharf tour</a></div>'+panel+protectedTools+'<h3>My workbenches</h3>'+work:
     '<p>'+duties[tab]+'</p>'+panel+'<p><a href="#webmaster">← All Webmaster tools</a></p>');
   el('accept-admin').onclick=()=>run(async()=>{await api('admin-accept',{accept:true});await refresh();el('desk-inside').scrollIntoView()});
   if(home)upcoming().catch(()=>{});
   return;
 }
 async function upcoming(){
   const list=await api('reminders');if(!stay())return;
   if(list.items.length){
    const section=document.createElement('section');section.innerHTML='<h3>My next reminders</h3>';
    for(const r of list.items.slice(0,3))section.insertAdjacentHTML('beforeend','<p><a href="#'+(r.kind==='webmaster'?'development':r.kind)+'">'+esc(r.title)+'</a><br><small>'+dateLabel(r.scheduled)+'</small></p>');
    area.append(section);
   }
 }
 if(tab==='webmaster'){
  const {totals:t,counts}=await api('admin-home');if(!stay())return;
  draw('<div class="admin-cards stats">'+card('people',t.people,'Accounts · '+t.paused+' paused')+card('invitations',t.invites,'Invitations waiting')+card('requests',t.waiting,'Unresolved requests')+card('development',t.changes,'My open site changes')+card('groups',t.agreed,'Agreed groups across Queens')+card('notices',t.notice?'Live':'Off','Homepage notice')+'</div>'+
    '<div class="actions"><a href="#tour" class="button">Edit the Wharf tour</a><a href="#people" class="button secondary">Find people & propose roles</a><a class="button secondary" href="#invitations">Invite someone</a><a href="#history">Audit history →</a></div>'+
    '<h3>Participant interests</h3><p>People can choose more than one interest.</p><div class="admin-tags">'+
    Object.entries(interests).map(([k,v])=>'<button type="button" class="button secondary" data-interest="'+k+'">'+v+' · '+(counts.find(r=>r.interest===k)?.n||0)+'</button>').join('')+'</div>'+
    '<h3>Workbenches</h3>'+work);
  area.querySelectorAll('[data-interest]').forEach(b=>b.onclick=()=>{personQuery='';interestFilter=b.dataset.interest;location.hash='people'});
  upcoming().catch(()=>{});return;
 }
 if(tab==='invitations'){
   const {items,more}=await api('admin-invitations',{search:inviteSearch,state:inviteState,offset});if(!stay())return;
   const states=['Waiting','Expired','Cancelled','Discussing','Agreed','Closed'];
   draw('<div id="issued" role="status" tabindex="-1"></div><details id="onboarding" '+(!items.length&&!inviteSearch&&!inviteState?'open':'')+'><summary>New invitation</summary>'+
    '<p>Invite one person to discuss a group role. Anyone with the code can open the proposal once. For someone already registered, you can <a href="#people">invite their exact account</a> instead.</p>'+
    '<form id="issue"><label>Label for your register only<input name="label" maxlength="80" placeholder="Wharf events team" required></label><label>Topic<select name="topic">'+opts(topics)+'</select></label>'+
    '<label>Proposed permission in this group<select name="permission">'+opts(roles,'reader')+'</select></label><label>What would you work on together? Include limits and a review date.<textarea rows="5" name="terms" maxlength="8000" required></textarea></label>'+
    '<label>Code expires in<select name="days">'+opts({7:'7 days',14:'14 days',30:'30 days'},'14')+'</select></label><p>You propose full editing access for yourself in this group. Either person can change the proposal. Both must agree before work opens.</p><button class="button">Create invitation</button></form></details>'+
    '<form id="find-invites"><label>Find a label<input name="search" type="search" maxlength="80" value="'+esc(inviteSearch)+'"></label><label>Status<select name="state">'+opts({"":"All invitations",...Object.fromEntries(states.map(k=>[k,k]))},inviteState)+'</select></label><div class="actions"><button class="button">Search</button>'+button('clear','Show all')+'</div></form>'+(items.length?'':'<p>No invitations here yet.</p>'));
   const issue=(verb,data)=>run(async()=>{
    const r=await api(verb,data);
    inviteSearch=inviteState='';offset=0;
    if(!stay())return;
    await render();
    if(!el('issued'))return;
    el('issued').innerHTML='<h3>Invitation ready</h3><p>Copy this now. The code appears once. Share it directly with one person. Nothing has been sent.</p><textarea readonly rows="6" aria-label="Invitation message"></textarea>'+button('copy','Copy invitation')+' '+button('hide','Hide code');
    const note=el('issued').querySelector('textarea');
    note.value='Would you like to work with me on '+topics[data.topic]+' at 500 Queens? Sign in or create an account at https://500queens.xyz/portal.html#join and review the proposal.\n\nGroup invitation code\n'+r.code+'\n\nExpires '+dateTime(r.expires)+' Brisbane time.';
    el('issued').querySelector('[data-action=copy]').onclick=async e=>{const btn=e.currentTarget;try{await navigator.clipboard.writeText(note.value);btn.textContent='Copied'}catch{note.select();btn.textContent='Copy selected text'}};
    el('issued').querySelector('[data-action=hide]').onclick=()=>el('issued').replaceChildren();
    el('issued').focus();
   });
   submit(el('issue'),v=>issue('admin-issue',{...v,days:Number(v.days)}));
   submit(el('find-invites'),v=>{inviteSearch=v.search;inviteState=v.state;changeView()});
   area.querySelector('[data-action=clear]').onclick=()=>{inviteSearch=inviteState='';changeView()};
   for(const r of items){
    const pending=['Waiting','Expired'].includes(r.state);
    const row=addRow('<p class="desk-tag">'+esc(r.state)+' · '+topics[r.topic]+'</p><h3>'+esc(r.label)+'</h3><details><summary>Original invitation</summary><p>'+roles[r.permission]+'</p><p class="preserve">'+esc(r.terms)+'</p></details>'+
      (pending?'<p>Code expiry · '+dateTime(r.expires)+'</p><div class="actions">'+button('renew','Replace code for 14 days')+button('cancel','Cancel invitation')+'</div>':r.discussion?'<a href="#groups">Review group '+esc(r.discussion.slice(0,6))+' →</a>':''));
    if(r.discussion)row.querySelector('a').onclick=()=>{focusGroup=r.discussion};
    if(pending){
     const key={id:r.id,revision:r.revision};
     row.querySelector('[data-action=renew]').onclick=()=>{if(confirm('Replace the old code? It will stop working immediately.'))issue('admin-renew',{...key,topic:r.topic,days:14})};
     row.querySelector('[data-action=cancel]').onclick=()=>{if(confirm('Cancel this invitation?'))action('admin-cancel',key,'Invitation cancelled.')};
    }
   }
   page(more);return;
 }
 if(tab==='people'){
  const {items,more}=await api('admin-people',{search:personQuery,interest:interestFilter,offset});if(!stay())return;
  draw('<p><a href="#invitations">Invite someone new or check an invitation →</a></p><form id="directory"><label>Find a username or participant ID<input type="search" name="search" maxlength="40" value="'+esc(personQuery)+'"></label><label>Interest<select name="interest">'+opts({'':'All interests',...interests},interestFilter)+'</select></label><div class="actions"><button class="button">Search</button>'+button('reset-list','Show all')+'</div></form>'+(items.length?'':'<p>No accounts match these filters.</p>'));
  submit(el('directory'),v=>{personQuery=v.search;interestFilter=v.interest;changeView()});
  area.querySelector('[data-action=reset-list]').onclick=()=>{personQuery=interestFilter='';changeView()};
  for(const r of items){
    const self=r.id===me.id,paused=!!r.started;
    const row=addRow('<p class="desk-tag">'+(self?'You · Webmaster':paused?'Paused':'Active')+' · Joined '+dateTime(r.created_at)+'</p><h3>'+esc(r.username)+'</h3><p>'+esc(JSON.parse(r.interests).map(i=>interests[i]).join(' · ')||'No interests selected')+'</p><code>'+r.id+'</code>'+
      (self?'':(paused?'':'<div class="actions">'+button('invite-user','Propose a group role')+'</div>')+
       '<details><summary>'+(paused?'Restore access':'Pause access')+'</summary><form><p>'+(paused?'They can sign in again with their existing details.':'Ends all their current sessions. Group agreements stay in place.')+'</p><label>Reason for the audit history<input name="reason" maxlength="180" required></label><button class="button secondary">'+(paused?'Restore':'Pause')+' access</button></form></details>'));
    if(self)continue;
    if(!paused)row.querySelector('button').onclick=()=>{invitePerson=r;location.hash='groups'};
    submit(row.querySelector('form'),v=>{if(confirm((paused?'Restore':'Pause')+' access for '+r.username+'?'))action(paused?'admin-restore':'admin-pause',{id:r.id,reason:v.reason,started:r.started},'Account access updated.')});
  }
  page(more);return;
 }
 if(tab==='requests'||tab==='support'){
  const admin=tab==='requests';
  const {items,more}=await api(admin?'admin-requests':'help-mine',{state:requestFilter,offset});if(!stay())return;
  draw(admin?'<label>Request status<select id="requests-filter">'+opts({'':'All requests',Open:'Open','In progress':'In progress',Closed:'Closed'},requestFilter)+'</select></label>':
   '<form id="ask-webmaster"><p>Share a question, a correction or a problem with the Webmaster. Leave out passwords and recovery codes. Check this page for a reply.</p><label>Subject<input name="subject" maxlength="120" required></label><label>Message<textarea name="message" rows="4" maxlength="3000" required></textarea></label><button class="button">Send to Webmaster</button></form><h3>My requests</h3>');
  if(admin)el('requests-filter').onchange=e=>{requestFilter=e.target.value;changeView()};
  else submit(el('ask-webmaster'),v=>{offset=0;action('help-create',v,'Request saved for the Webmaster.')});
  if(!items.length)addRow('<p>No requests here yet.</p>');
  for(const r of items){
   const row=addRow('<p class="desk-tag">'+esc(r.status)+' · '+dateTime(r.updated)+(admin?' · '+esc(r.username):'')+'</p><h3>'+esc(r.subject)+'</h3><p class="preserve">'+esc(r.message)+'</p>'+
    (admin?'<form><label>Reply visible to this person<textarea name="response" required maxlength="3000" rows="3">'+esc(r.response)+'</textarea></label><label>Status<select name="status">'+opts({'In progress':'In progress',Closed:'Closed'},r.status)+'</select></label><button class="button">Update reply</button></form>':r.response?'<strong>Webmaster reply</strong><p class="preserve">'+esc(r.response)+'</p>':''));
   if(admin)submit(row.querySelector('form'),v=>action('admin-reply',{...v,id:r.id,revision:r.revision},'Reply updated in the member’s workbench.'));
  }
  page(more);return;
 }
 if(tab==='notices'){
  const r=await api('admin-notice');if(!stay())return;
  draw('<p class="desk-tag">Public · <a href="index.html" target="_blank" rel="noopener">500queens.xyz ↗</a></p>'+
   (r.live_title?'<h3>'+esc(r.live_title)+'</h3><p class="preserve">'+esc(r.live_body)+'</p>'+button('withdraw-notice','Take down notice'):'<p>No notice is live.</p>')+
   '<form id="notice-form" class="desk-row"><h3>Draft</h3><label>Heading<input required name="title" maxlength="90" value="'+esc(r.draft_title)+'"></label><label>Message<textarea name="body" maxlength="650" required rows="5">'+esc(r.draft_body)+'</textarea></label><p class="desk-tag">Preview</p><div class="site-notice"><strong></strong><p></p></div><div class="actions"><button class="button">Save draft</button>'+button('publish','Publish on homepage')+'</div><p>Publishing replaces the current notice. Taking it down keeps your saved draft.</p></form>');
  const form=el('notice-form'),publish=form.querySelector('[data-action=publish]');
  form.oninput=()=>{const v=inputs(form);form.querySelector('strong').textContent=v.title;form.querySelector('.site-notice p').textContent=v.body;publish.disabled=!r.draft_title||v.title!==r.draft_title||v.body!==r.draft_body||(v.title===r.live_title&&v.body===r.live_body)};
  form.oninput();
  submit(form,v=>action('admin-save',{...v,revision:r.revision},'Draft saved. The homepage is unchanged.'));
  publish.onclick=()=>{if(confirm('Publish this saved notice on the public 500 Queens homepage?'))action('admin-publish',{revision:r.revision,confirm:true},'Homepage notice published.')};
  if(r.live_title)area.querySelector('[data-action=withdraw-notice]').onclick=()=>{if(confirm('Remove this notice from the public homepage?'))action('admin-withdraw',{revision:r.revision,confirm:true},'Notice taken down.')};
  return;
 }
 const {items,more}=await api('admin-history',{offset});if(!stay())return;
 draw('<p>Webmaster duties, account access, invitations, request replies and publishing. Times are shown in Brisbane time.</p>');
 for(const r of items)addRow('<p class="desk-tag">'+dateTime(r.recorded)+' · '+esc(r.username||'Former account')+'</p><h3>'+esc(r.event)+'</h3><p>'+esc(r.subject)+'</p><p>'+esc(r.reason)+'</p>');
 page(more);
}

async function render(){
 if(!me)return;
 const stamp=++version,key=location.hash.slice(1);
 const adminKey=me.webmaster&&Object.hasOwn(adminTabs,key);
 tab=Object.hasOwn(tabs,key)||adminKey?key:(webmasterPage||me.webmaster?'webmaster':'overview');
 navigation();
 area.parentNode.querySelector('h2')?.remove();
 const heading=document.createElement('h2');heading.textContent=me.webmaster&&Object.hasOwn(adminTabs,tab)?adminTabs[tab]:tabs[tab];area.before(heading);
 area.replaceChildren();
 if(tab==='webmaster'&&!me.webmaster)return webmasterPanel();
 if(tab==='help'){area.innerHTML='<a href="#help">Open the workflow cheat sheets below ↓</a>';el('help').scrollIntoView();return}
 if(tab==='join')return joinGroup();
 if(tab==='profile')return personal();
 if(tab==='groups'){
  if(focusGroup){const target=focusGroup;focusGroup='';await refresh('read',{focus:target});const chosen=el('discussion-'+target);if(chosen){chosen.tabIndex=-1;chosen.focus();chosen.scrollIntoView({block:'center'})}return}
  if(invitePerson&&me.admin){const person=invitePerson;invitePerson=null;return negotiation(null,person)}
  return groups();
 }
 if(tab==='support'||(me.webmaster&&Object.hasOwn(adminTabs,tab)&&tab!=='development'))return management(stamp);
 if(tab==='security'){
   area.innerHTML='<p>Signed in as <b>'+esc(me.username)+'</b>. Use your recovery code at sign-in to replace a lost password. This signs out all current sessions and issues a new code.</p><p>Deleting your account also removes your work and any discussions you are a party to, including items you created. Other creators keep their items on their personal desks.</p>'+button('delete','Delete my account');
   area.querySelector('button').onclick=()=>{if(prompt('Type your participant ID to delete your account and associated group records. '+me.id)===me.id)run(async()=>{await api('delete',{confirm:me.id});signedOut();msg('Account removed.')})};return;
 }
 if(tab==='learn'){
   area.innerHTML='<p><a href="queens-council.html">Ask one of the 24 Queens</a> about an enterprise, then bring the draft into My groups. Your saved pathway is local to this browser.</p><p><a href="network.html">My pathway</a> · <a href="queens-terms.html">Draft terms</a> · <a href="queens-layer.html">Decisions at the Wharf and 500 Queen Street</a></p><p><a href="system.html">Other family workspaces →</a></p>';return;
 }
 if(tab==='overview'){
   area.innerHTML=(me.webmaster?'<a class="button" href="#webmaster">Open Webmaster desk →</a>':'<a href="#join">Use a group invitation →</a>')+'<p>'+(room?'Your permission · '+roles[role()]:'Choose a personal task or open a group you have agreed to work with.')+'</p><div class="desk-shortcuts"><a href="#groups">My groups &amp; invitations</a><a href="#task">Plan a task</a><a href="#event">Calendar</a><a href="#social">Social Studio</a></div><h3>Reminders</h3><p>Next dated items in this workbench. Import an alert into your calendar with Add reminder.</p>';
   const lists=await api('reminders',{room});if(version!==stamp)return;
   if(!lists.items.length)area.insertAdjacentHTML('beforeend','<p>No dated work waiting.</p>');
   lists.items.forEach(r=>item(r,true));return;
 }
 const k=tab==='development'?'webmaster':tab;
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
