// The suggestions are starting points. Only text the author enters or selects becomes draft wording.
(()=>{
'use strict';
const el=id=>document.getElementById(id);
const refs={
 plan:['Global Scale Plan','source-document-08.html'],
 terms:['The first 500','queens-terms.html'],
 grants:['Original grant proposal','source-planning-document.html#source-page-12'],
 look:['Later funding options','source-planning-document.html#source-page-14'],
 wharf:['Wharf purchase model','queens-wharf-model.html'],
 deal:['Transaction announcement','https://www.hkexnews.hk/listedco/listconews/sehk/2026/0331/2026033104379.pdf#page=5'],
 law:['Queen’s Wharf Brisbane Act','https://www.legislation.qld.gov.au/view/whole/html/inforce/current/act-2016-017'],
 company:['ASIC company rules','https://www.asic.gov.au/for-business-and-companies/companies/company-building-blocks/company-rules-and-constitutions'],
 setup:['ASIC registration','https://www.asic.gov.au/for-business-and-companies/companies/register-a-company'],
 trust:['Trust deeds','https://business.gov.au/Planning/Business-structures-and-types/Business-structures/Trust'],
 scheme:['ASIC managed schemes','https://www.asic.gov.au/for-finance-professionals/fund-operators/register-a-managed-investment-scheme'],
 shares:['ASIC crowd funding','https://www.asic.gov.au/crowd-sourced-funding'],
 charity:['ACNC governing documents','https://www.acnc.gov.au/tools/factsheets/governing-document'],
 coop:['Queensland co-op formation','https://www.qld.gov.au/community/fair-trading/associations-charities-and-non-for-profits/cooperatives/registering-a-cooperative/hold-a-formation-meeting']
};
const routes={
 open:['Still exploring','Who receives the money? What does the contributor expect in return? The answers affect which documents apply.'],
 support:['Support or gifts','Keep the purpose, use of funds and any refund terms clear. Check fundraising rules and tax status before describing a gift as deductible.'],
 wholesale:['Pooled investment by wholesale investors','A wholesale-only scheme may qualify for a registration exception. Check each investor’s eligibility and the Australian financial services (AFS) licence required for the activities.'],
 retail:['Pooled investment open to the public','Check managed investment scheme registration and retail disclosure before any invitation. A registered scheme needs an appropriately licensed Australian public company as responsible entity, a scheme constitution and a compliance plan. A proprietary company alone cannot fill that role.'],
 shares:['Crowd-sourced company shares','Eligible companies can offer fully paid ordinary shares through a licensed intermediary with an offer document, up to A$5 million over 12 months. This route does not issue trust units or cover a multibillion-dollar purchase.']
};
const books={
 company:{
 title:'500 Queens · Company constitution',
 about:'The early plan proposes 500 Queens Venture Capital Pty Ltd as trustee. Its constitution could set out how directors are chosen, who can sign and which decisions members keep.',
 papers:['Eligible companies may use replaceable rules, a constitution or a combination. Identify any rules the members want to change.','Formation records include written consents, member and share records and any appointment as trustee.','Consider a shareholders’ agreement for transfers, disputes and exits. Record signing limits in board resolutions.'],
 refs:['plan','company','setup'],
 clauses:[
 ['Purpose','Which work belongs to the company itself and which belongs to it as trustee?','The company will record whether it acts for itself or as trustee in each contract and keep separate accounts for each capacity.'],
 ['Directors','Who can nominate, appoint or remove directors? How long can they serve?','A candidate must agree to the proposed duties before appointment. Membership of the first 500 alone gives no board seat.'],
 ['Decisions','Which matters go to members? What notice, quorum and voting rules apply?','Before a vote, members receive the proposal, financial implications and declared interests. The minutes record the outcome and reasons.'],
 ['Conflicts','What if a director also owns a venture seeking finance?','A director with a personal interest will disclose it before discussion. The minutes will record who considered the matter and who stood aside.'],
 ['Signing powers','Who can sign, for how much and until when? How is authority withdrawn?','Each delegation will identify the person, permitted actions, spending limit, expiry date and revocation process.'],
 ['Changes','How can members propose amendments, resolve deadlocks or wind up the company?','Proposed amendments will show the old and new wording together. A drafting session cannot amend an adopted constitution.']
 ]},
 trust:{
 title:'Venture fund · Unit trust deed',
 about:'The proposed fund would pool investment. Its deed would set out what a unit represents, how the trustee manages assets and how investors enter and leave.',
 papers:['A trust needs a formal deed. Check whether the fund would be a managed investment scheme and which licences, registration and disclosure rules apply.','For a registered scheme, check whether the deed can also meet the scheme constitution requirements. Prepare the compliance plan and identify a qualified responsible entity.','Plan the unit register, application terms, investor disclosures, accounts and investment management agreement.'],
 refs:['plan','trust','scheme'],
 clauses:[
 ['Mandate','What can the fund invest in? Are grants, the Wharf or property borrowing in scope?','The fund will identify its permitted investments and limits before accepting subscriptions. Grant money will be accounted for separately.'],
 ['Trustee','Who holds assets, what may they delegate and how are they replaced?','A proposed trustee will disclose its other roles, fees and interests before appointment. Any replacement must meet the applicable licensing requirements.'],
 ['Units','What does each unit cost and how will further issues affect existing holders?','The register will show the class, number, issue date and rights of each holding. The fund will explain its valuation method before issue.'],
 ['Returns','How are fees, losses and distributions calculated and reported?','Reports will distinguish realised income, changes in asset valuations, expenses and cash available for distribution.'],
 ['Exit','Can an investor withdraw? How would a dispute, illiquid asset or winding up be handled?','The fund will explain when transfers or withdrawals are possible, how prices are set and where a holder may raise a complaint.'],
 ['Changes','Which decisions belong to unit holders and how can the deed change?','Proposed changes will identify the affected classes and the approvals required under the deed and applicable law.']
 ]},
 network:{
 title:'Members & supporters · Network charter',
 about:'The wider network can bring proposals to the first 500, debate public policy and organise campaigns. Draft how each person chooses to take part.',
 papers:['Proposed working papers include member terms, privacy choices, a role register and a process for handling concerns.','A group can document its mandate for one campaign. Formal company and trust decisions follow their own rules.'],
 refs:['terms','plan'],
 clauses:[
 ['Participation','How can someone join, change roles or leave? How can younger participants contribute safely?','Each person chooses the activities they support. Joining the network gives nobody permission to speak for them on another issue.'],
 ['The first 500','How are places offered, reviewed and handed on across different life stages?','Each participant may accept, renegotiate or decline a role. A change in care commitments can prompt a review of hours, resources and responsibilities.'],
 ['24 AI Queens','What may the AI Queens help with and who checks their work?','The 24 AI Queens can compare proposals and surface unanswered questions. People check the evidence and make decisions. AI has no vote.'],
 ['Public voice','Who may speak to government? How do members question a result?','A public statement will name the proposal, how many people responded, what they supported and who agreed to present it.'],
 ['Consent','How does a group change its terms?','A change to a group’s authority pauses the affected work until everyone involved agrees to the revised terms.']
 ]},
 foundation:{
 title:'Alpha Infinity Foundation · Constitution',
 about:'The plan proposes a company limited by guarantee to protect the mission and core intellectual property. The Foundation’s domain is alphainfinityfoundation.com. Charitable status would require its own assessment.',
 papers:['For a charity application, prepare a governing document covering charitable purposes, public benefit, use of income and winding up.','Document ownership before licensing any intellectual property. Record permitted uses, fees, attribution and termination.'],
 refs:['plan','charity','setup'],
 clauses:[
 ['Purpose','Which public benefit would the foundation deliver and for whom?','The foundation will report which communities benefit from its work and how it assesses those benefits.'],
 ['Members','Who can join, resign and vote? What guarantee does each member accept?','Applicants receive the proposed guarantee amount and membership obligations before deciding whether to join.'],
 ['Board','Who appoints directors and reviews related party arrangements?','Directors disclose links to licensees. Independent reviewers record how each related transaction advances the foundation’s purposes.'],
 ['IP','Which works could the foundation own or license?','Each licence will identify the rights holder, work, permitted uses, duration and arrangements for ending the licence.'],
 ['Surplus','How should income and any assets remaining at closure be applied?','Income and assets will be used for the foundation’s purposes. Members will receive no distribution of surplus.']
 ]},
 wharf:{
 title:'Queen’s Wharf · Buyer’s mandate',
 about:'Set out what a prospective buyer could negotiate. An acquisition vehicle could be a company or a trust. Its own rules and the purchase contracts would follow the chosen structure.',
 papers:['Possible purchase documents include heads of terms, share and trust unit transfer agreements, debt and security documents, consent schedules and completion accounts.','Check leases, operating arrangements, gaming approvals and changes of control against the actual interests proposed for sale.','Negotiate naming, events and use of space separately where needed. Private homes and public spaces need their own evidence of rights.'],
 refs:['wharf','deal','law'],
 clauses:[
 ['Scope','Which interests would the buyer seek and which would remain outside?','The proposed purchase schedule will identify each interest, its holder and the rights that transfer. Homes are outside the proposal unless separately agreed with their owners.'],
 ['Finance','Who could commit equity, assume debt or give guarantees?','Any offer will separate the price to sellers from debt, refinancing costs and working capital. Each proposed guarantor must agree to its exposure.'],
 ['Operations','How could Queens work with existing operators, staff and communities?','The proposal will identify where existing services continue and where the Queens programme needs a new agreement for space, events or branding.'],
 ['Casino','What would women across Australia want for the casino and for reducing gambling harm?','The buyer will distinguish ownership of facilities, the gaming licence and the operator’s responsibilities. Public feedback will inform the options put to the relevant parties.'],
 ['Completion','What must happen before an offer can bind the buyer or ownership changes?','Negotiating authority and signing authority will be recorded separately. Completion depends on the required seller, lender and government approvals.']
 ]},
 grants:{
 title:'500 Queen Street · Grants & incubator',
 about:'The plan sets out A$50,000 each for 500 ventures, or A$25 million. The grant, the incubator space and any later investment have separate terms.',
 papers:['Draft grant terms, selection criteria, milestone reports and an incubator services schedule.','A proposed use of 500 Queen Street needs its own premises agreement.','For a later equity round, negotiate investment rights and any subscription and shareholder agreements separately.'],
 refs:['grants','look','plan'],
 clauses:[
 ['Selection','Who can apply, assess a grant and review a disputed decision?','Assessors will publish the selection criteria and declare any connection to applicants before reviewing a proposal.'],
 ['Grant','What may each A$50,000 grant pay for and when is it released?','The proposed grant takes no equity and requires no routine repayment. The grant agreement will specify permitted use, milestones and how unused funds are handled.'],
 ['Support','How are workspace, compute, mentoring and care needs met?','The programme will list the services available to each venture, any shared costs and arrangements for a change in participation.'],
 ['Next round','The early plan proposes exclusive Series A rights. A later option gives Queens a time-limited first look. Which, if either, suits both sides?','Any right to consider a later investment will be separately agreed with the founder, with a defined scope and expiry.'],
 ['Ownership','Who owns the work created by a venture or together with others?','Each project will record existing intellectual property, ownership of new work and the rights each contributor agrees to share.']
 ]},
 coop:{
 title:'Local co-op · Rules',
 about:'Each participating co-op can choose its structure. For a Queensland co-op running a Missing Middle node, start with the members who would own and run it.',
 papers:['For Queensland formation, prepare rules including active membership, meeting records and registration paperwork. A distributing co-op or one directed by the Registrar needs a disclosure statement.','Use a separate service agreement for compute, data handling, pricing, maintenance and continuity.'],
 refs:['coop','terms'],
 clauses:[
 ['Membership','What counts as active participation in this co-op?','The local members will define active membership, how it is reviewed and how a member can challenge a decision.'],
 ['Economics','Will the co-op distribute surplus? Who funds equipment and replacement?','The co-op will explain how operating costs, reserves and any permitted distributions are determined.'],
 ['Local board','How are directors elected? Who can commit the co-op to a contract?','Every delegation will name the local decision, its limits and when the members can review it.'],
 ['Compute','Which services might this node provide to Queens and on what terms?','Any capacity supplied to 500 Queens will be agreed locally. The service agreement will cover availability, data access, pricing and responsibilities during outages.'],
 ['Exit','What happens if the arrangement changes or ends?','The parties will agree how to return data, settle costs and support continuity of service before ending the agreement.']
 ]}
};
const format='500Queens/constitution/1';
const blank=type=>({format,type,route:'open',note:'',parent:'',clauses:books[type].clauses.map(()=>'')});
let draft,baseline,step=0,origin,me,groups=[],rows=[],busy=false;
const book=()=>books[draft.type];
const changed=()=>JSON.stringify(draft)!==JSON.stringify(baseline);
const discard=()=>!changed()||confirm('Replace your unsaved edits? Download an editable copy first if you want to keep them.');
const safeString=(v,max)=>typeof v==='string'&&v.length<=max;
function parse(s){
 const d=JSON.parse(s);
 if(d?.format!==format||!safeString(d.type,30)||!Object.hasOwn(books,d.type)||!safeString(d.route,30)||!Object.hasOwn(routes,d.route)||
    !safeString(d.note,100)||!safeString(d.parent,32)||!/^([a-f0-9]{32})?$/.test(d.parent)||
    !Array.isArray(d.clauses)||d.clauses.length!==books[d.type].clauses.length||!d.clauses.every(v=>safeString(v,900)))throw Error();
 return {format,type:d.type,route:d.route,note:d.note,parent:d.parent,clauses:d.clauses};
}
const shortTitles={company:'Company constitution',trust:'Unit trust deed',foundation:'Foundation constitution',network:'Network charter',grants:'Grants & incubator',wharf:'Wharf buyer’s mandate',coop:'Local co-op rules'};
for(const k of Object.keys(books))el('instrument').add(new Option(shortTitles[k],k));
for(const [k,v] of Object.entries(routes))el('route').add(new Option(v[0],k));
function open(d,id='',label='New draft'){
 draft=d;baseline=structuredClone(d);origin=id;
 el('instrument').value=d.type;el('purpose').textContent=book().about;
 el('papers').replaceChildren(...book().papers.map(t=>{const li=document.createElement('li');li.textContent=t;return li}));
 el('sources').replaceChildren();
 for(const key of new Set([...book().refs,'scheme','shares'])){
  const a=document.createElement('a');[a.textContent,a.href]=refs[key];a.target='_blank';a.rel='noopener';
  el('sources').append(a,document.createElement('br'));
 }
 el('base-version').textContent=label+(d.parent?' · Based on '+d.parent.slice(0,8):'');
 el('route').value=d.route;el('note').value=d.note;el('outcome').textContent='';
 el('sections').replaceChildren(...book().clauses.map(([name],i)=>{
  const btn=document.createElement('button');btn.className='button secondary';btn.onclick=()=>choose(i);return btn;
 }));
 choose(0);
}
function choose(i){
 step=i;
 const [title,prompt,suggestion]=book().clauses[i];
 el('heading').textContent=title;el('prompt').textContent=prompt;
 el('starter').textContent='Possible wording · '+suggestion;
 el('words').value=draft.clauses[i];
 el('next-clause').textContent=i===draft.clauses.length-1?'Review draft ↓':'Next clause →';
 update();
}
function update(){
 const count=draft.clauses.filter(t=>t.trim()).length,total=draft.clauses.length;
 const output=['DISCUSSION DRAFT · No authority or investment offer',book().title,el('base-version').textContent,draft.note,'Funding question · '+routes[draft.route][0]];
 const edits=[];
 const compare=(name,a,b)=>{if(a!==b)edits.push(name+'\nEarlier · '+(a||'Open')+'\nNow · '+(b||'Open'))};
 compare('Version note',baseline.note,draft.note);
 compare('Funding',routes[baseline.route][0],routes[draft.route][0]);
 book().clauses.forEach(([name,q],i)=>{
  const btn=el('sections').children[i],value=draft.clauses[i];
  btn.setAttribute('aria-pressed',String(step===i));
  btn.textContent=(value.trim()?'✓ ':'')+(i+1)+' '+name;
  output.push((i+1)+'. '+name+'\n'+(value.trim()||'Open question · '+q));
  compare(name,baseline.clauses[i],value);
 });
 el('step').textContent='03 · Write the rules · '+count+' of '+total+' drafted';
 el('progress').max=total;el('progress').value=count;
 el('guidance').textContent=routes[draft.route][1];
 el('summary').textContent='Read the draft · '+(total-count)+' open';
 output.push('For review before adoption',routes[draft.route][1],...book().papers);
 el('paper').textContent=output.filter(Boolean).join('\n\n');
 el('changes').textContent=edits.join('\n\n')||'No edits yet.';
 target();
}
function edit(){
 draft.note=el('note').value;draft.route=el('route').value;draft.clauses[step]=el('words').value;
 el('outcome').textContent='';update();
}
el('instrument').onchange=e=>{if(discard())open(blank(e.target.value));else e.target.value=draft.type};
el('fresh').onclick=()=>{if(discard())open(blank(draft.type))};
el('note').oninput=el('route').onchange=el('words').oninput=edit;
el('begin').onclick=()=>el('writing').focus();
el('use').onclick=()=>{
 if(!el('words').value.trim()||confirm('Replace this clause with the suggested wording?')){
  el('words').value=book().clauses[step][2];edit();el('words').focus();
 }
};
el('next-clause').onclick=()=>{
 if(step+1===draft.clauses.length){el('preview').open=true;el('review').focus()}
 else{choose(step+1);el('writing').focus()}
};
window.addEventListener('beforeunload',e=>{if(changed()){e.preventDefault();e.returnValue=true}});
function download(editable){
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([editable?JSON.stringify({...draft,parent:origin||draft.parent},null,2):el('paper').textContent],{type:editable?'application/json':'text/plain;charset=utf-8'}));
 a.download='500-queens-'+draft.type+'-draft.'+(editable?'json':'txt');a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
el('backup').onclick=()=>download(true);el('export').onclick=()=>download(false);
el('import').onclick=()=>el('file').click();
el('file').onchange=async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return;
 try{
  if(f.size>50000)throw Error();
  const data=parse(await f.text());
  if(discard()){open(data,'','Imported draft');el('notice').textContent='Imported in this tab only.'}
 }catch{el('notice').textContent='Choose an editable JSON draft downloaded from this builder.'}
};
const group=()=>groups.find(g=>g.id===el('workspace').value);
const editable=()=>me&&(!group()||['records','editor'].includes(group().permissions[me.id]));
const destination=()=>el('workspace').selectedOptions[0]?.textContent;
function target(){
 el('target').textContent=me?(editable()?'New version for '+destination():'Read only in '+destination()):'Working in this tab only. Connect my desk above to save online.';
 el('save').hidden=!editable();
 el('save').disabled=busy||!draft.clauses.some(c=>c.trim());
}
async function api(action,fields={}){
 const body=JSON.stringify({action,actor:me?.id,kind:'constitution',room:group()?.id,wording:group()?.wording,...fields});
 if(new TextEncoder().encode(body).length>32768)throw Error('This version is too large. Shorten the wording or download your copy.');
 const res=await fetch('/api/participant',{method:'POST',headers:{'Content-Type':'application/json'},body});
 const data=await res.json();if(!res.ok)throw Error(data.error||'Please reconnect your desk.');
 return data;
}
async function run(fn){
 if(busy)return;
 busy=true;
 for(const id of ['workspace','connect','load-version','more','save','import','instrument','fresh','note','words','use','route'])el(id).disabled=true;
 el('notice').textContent=el('outcome').textContent='';
 try{await fn()}catch(err){el('notice').textContent=el('outcome').textContent=err.message+' Your draft is still in this tab.'}
 finally{
  busy=false;
  for(const id of ['workspace','connect','load-version','more','import','instrument','fresh','note','words','use','route'])el(id).disabled=false;
  el('load-version').disabled=!rows.length;target();
 }
}
function describe(row){
 return row.id.slice(0,8)+' · '+(row.creator===me.id?'You':row.creator.slice(0,6))+' · '+row.title+' · '+new Date(row.updated_at).toLocaleString('en-AU');
}
async function list(append=false){
 if(!append){rows=[];el('history').replaceChildren();el('more').hidden=true}
 el('access').textContent=group()?'All members of this group can read shared drafts. '+(editable()?'You can save new versions.':'You have read access.'):'Only your account can open these drafts in the workbench.';
 const data=await api('list',{offset:rows.length});
 for(const r of data.items){rows.push(r);el('history').add(new Option(describe(r),r.id))}
 if(!rows.length)el('history').add(new Option('No versions here yet',''));
 el('more').hidden=!data.more;
}
if(!['500queens.xyz','127.0.0.1','localhost'].includes(location.hostname)){
 const link=document.createElement('a');link.href='https://500queens.xyz/constitution.html';link.textContent='Open on 500queens.xyz to connect';el('connect').hidden=true;el('connect').after(link);
}
el('connect').onclick=()=>run(async()=>{
 if(!['500queens.xyz','127.0.0.1','localhost'].includes(location.hostname))throw Error('Open the builder at 500queens.xyz to connect.');
 const prior=me?.id;let page=await api('read',{offset:0});
 if(prior&&prior!==page.id)throw Error('Account changed. Reopen the builder.');
 me=page;groups=[];el('workspace').replaceChildren(new Option('My desk · '+me.username,''));
 for(;;){
  for(const g of page.discussions.filter(g=>g.active)){
   groups.push(g);el('workspace').add(new Option(g.topic+' · '+g.id.slice(0,6)+' · '+g.terms.slice(0,50),g.id));
  }
  if(!page.more)break;
  page=await api('read',{offset:page.offset+10});
 }
 el('storage').hidden=false;el('connect').textContent='Refresh my desk';await list();
});
el('workspace').onchange=()=>run(()=>list());
el('more').onclick=()=>run(()=>list(true));
el('load-version').onclick=()=>run(async()=>{
 const row=rows.find(r=>r.id===el('history').value);
 if(!row||!discard())return;
 const page=await api('list',{offset:Math.floor(rows.indexOf(row)/30)*30});
 if(!page.items.some(v=>v.id===row.id))throw Error('The version list or access has changed. Refresh your desk.');
 try{open(parse(row.content),row.id,describe(row));el('notice').textContent='Opened '+row.id.slice(0,8)+' from '+destination()}
 catch{throw Error('This version could not be opened.')}
});
el('save').onclick=()=>run(async()=>{
 const content=JSON.stringify({...draft,parent:origin||draft.parent});
 if(content.length>6000)throw Error('Shorten this version or download the editable file.');
 if(group()&&!confirm('Share the entire draft and version note with everyone in '+destination()+'?'))return;
 const title=(book().title+(draft.note?' · '+draft.note:'')).slice(0,140);
 const saved=await api('save',{title,stage:'Draft',content,channel:format,scheduled:''});
 origin=saved.id;draft=JSON.parse(content);baseline=structuredClone(draft);
 el('base-version').textContent='Saved '+origin.slice(0,8)+(draft.parent?' · Based on '+draft.parent.slice(0,8):'');
 update();el('outcome').textContent='Saved '+origin.slice(0,8)+' to '+destination()+'.';
 try{await list()}catch{el('outcome').textContent+=' Reconnect to refresh the version list.'}
});
open(blank('company'));
})();
