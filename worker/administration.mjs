// The role belongs to one account. A second, explicit agreement covers site administration.
async function administration(db, q, account, d, now){
 const me=account.id, action=d.action;
 if(d.actor!==me)return fail('Reopen the current account.',409);
 const valid=(s,n)=>typeof s==='string'&&s.trim()&&s.length<=n;
 const offset=Number.isSafeInteger(d.offset)&&d.offset>=0?d.offset:0;
 const list=async(sql,...args)=>{
   const r=await q(sql+' LIMIT 21 OFFSET ?',...args,offset).all();
   return reply({items:r.results.slice(0,20),more:r.results.length>20});
 };
 if(action==='help-create'){
   if(!valid(d.subject,120)||!valid(d.message,3000))return fail('Add a short subject and message.');
   await q('INSERT INTO help_requests(id,author,subject,message,updated) VALUES(?,?,?,?,?)',uid(),me,d.subject.trim(),d.message.trim(),now).run();
   return reply({ok:true});
 }
 if(action==='help-mine')return list('SELECT id,subject,message,status,response,updated FROM help_requests WHERE author=? ORDER BY updated DESC,id',me);
 if(action==='invite-review'||action==='invite-open'){
   if(typeof d.code!=='string'||!/^[a-f0-9]{32}$/.test(d.code))return fail('Paste your group invitation code.');
   const hash=await digest(d.code);
   const match="code_hash=? AND expires>? AND issuer<>? AND EXISTS(SELECT 1 FROM webmaster_setup WHERE holder=issuer)";
   const r=await q('SELECT id,issuer,topic,terms,permission,expires FROM admin_invites WHERE '+match,hash,now,me).first();
   if(!r)return fail('This invitation is unavailable. Check the code or request a new one.',404);
   if(action==='invite-review')return reply({topic:r.topic,terms:r.terms,permission:r.permission,expires:r.expires});
   if(d.confirm!==true)return fail('Confirm you want to start the discussion.');
   const id=uid(),members=[r.issuer,me],permissions={[r.issuer]:'editor',[me]:r.permission};
   // A link can be cancelled, replaced or used between preview and opening.
   const result=await db.batch([
     q('INSERT INTO discussions(id,topic,terms,members,edited_by,updated_at,permissions) SELECT ?,topic,terms,?,issuer,?,? FROM admin_invites WHERE '+match,
       id,JSON.stringify(members),now,JSON.stringify(permissions),hash,now,me),
     ...members.map(person=>q('INSERT INTO invitations SELECT ?,id FROM discussions WHERE id=?',person,id)),
     q('UPDATE admin_invites SET code_hash=NULL,opened=?,discussion=?,updated=?,revision=revision+1 WHERE code_hash=? AND EXISTS(SELECT 1 FROM discussions WHERE id=?)',now,id,now,hash,id),
     q("INSERT INTO admin_log(actor,event,subject,reason,recorded) SELECT issuer,'Opened discussion',id,'',? FROM admin_invites WHERE discussion=?",now,id)
   ]);
   return result[0].meta.changes?reply({ok:true}):fail('This invitation has changed.',409);
 }
 if(!account.webmaster)return fail('Only the current Webmaster can use this desk.',403);
 const guard='EXISTS(SELECT 1 FROM webmaster_setup w JOIN admin_consent c ON c.holder=w.holder WHERE w.holder=?)';
 const change=async(statement,event,subject,reason='',extra=[],result={})=>{
   // D1 runs the statements as one transaction. A stale or unauthorised write logs nothing.
   const rs=await db.batch([statement,q('INSERT INTO admin_log(actor,event,subject,reason,recorded) SELECT ?,?,?,?,? WHERE changes()=1',me,event,subject,reason,now),...extra]);
   if(!rs[0].meta.changes)return fail('Access or the record changed. Refresh this view.',409);
   return reply({ok:true,...result});
 };
 if(action==='admin-accept'&&d.accept===true)
   return change(q('INSERT OR IGNORE INTO admin_consent(holder,accepted_at) SELECT holder,? FROM webmaster_setup WHERE holder=?',now,me),'Accepted administration','Webmaster');
 if(action==='admin-tour'){
   const page=typeof d.page==='string'&&Object.hasOwn(tourOriginals,d.page)?d.page:'queens-wharf.html';
   const copy=await q('SELECT * FROM tour_copy WHERE page=?',page).first();
   return reply({page,revision:0,...copy,original:tourOriginals[page],pages:Object.fromEntries(Object.entries(tourOriginals).map(([file,o])=>[file,o.title]))});
 }
 if(action==='admin-tour-save'){
   if(typeof d.page!=='string'||!Object.hasOwn(tourOriginals,d.page)||!Number.isSafeInteger(d.revision)||!valid(d.title,120)||!valid(d.body,650))return fail('Check the page and its wording.');
   const owns='EXISTS(SELECT 1 FROM webmaster_setup WHERE holder=?)';
   const args=[d.title.trim(),d.body.trim(),d.page];
   const stmt=d.revision===0?q('INSERT OR IGNORE INTO tour_copy(draft_title,draft_body,page,revision) SELECT ?,?,?,1 WHERE '+owns,...args,me):
    q('UPDATE tour_copy SET draft_title=?,draft_body=?,revision=revision+1 WHERE page=? AND revision=? AND '+owns,...args,d.revision,me);
   return change(stmt,'Saved tour draft',d.page);
 }
 if(!account.admin)return fail('Review the administration role first.',403);
 if(action==='admin-tour-publish'||action==='admin-tour-restore'){
   if(d.confirm!==true||typeof d.page!=='string'||!Object.hasOwn(tourOriginals,d.page)||!Number.isSafeInteger(d.revision))return fail('Confirm the page and revision.');
   const publish=action==='admin-tour-publish';
   const fields=publish?'live_title=draft_title,live_body=draft_body':"live_title='',live_body=''";
   return change(q('UPDATE tour_copy SET '+fields+',revision=revision+1 WHERE page=? AND revision=? AND '+guard+(publish?" AND draft_title<>''":" AND live_title<>''"),d.page,d.revision,me),
    publish?'Published tour wording':'Restored tour original',d.page);
 }
 if(action==='admin-invitations'){
   const state=['Waiting','Expired','Cancelled','Discussing','Agreed','Closed'].includes(d.state)?d.state:'';
   const search=typeof d.search==='string'?d.search.trim().slice(0,80):'';
   return list(`SELECT * FROM (
    SELECT i.id,i.label,i.topic,i.permission,i.terms,i.expires,i.updated,i.revision,i.discussion,
    CASE WHEN i.cancelled IS NOT NULL THEN 'Cancelled'
      WHEN g.active=1 THEN 'Agreed'
      WHEN i.opened IS NOT NULL AND (g.id IS NULL OR EXISTS(SELECT 1 FROM json_each(g.answers) WHERE value IN ('decline','withdraw'))) THEN 'Closed'
      WHEN i.opened IS NOT NULL THEN 'Discussing'
      WHEN i.expires<=? THEN 'Expired' ELSE 'Waiting' END AS state
    FROM admin_invites i LEFT JOIN discussions g ON g.id=i.discussion WHERE i.issuer=?)
    WHERE (?='' OR state=?) AND instr(lower(label),lower(?))>0 ORDER BY updated DESC,id`,now,me,state,state,search);
 }
 if(action==='admin-issue'||action==='admin-renew'||action==='admin-cancel'){
   const issue=action==='admin-issue',id=issue?uid():d.id;
   if(!issue&&(!valid(id,32)||!Number.isSafeInteger(d.revision)))return fail('Choose an invitation.');
   const cond=' WHERE issuer=? AND id=? AND revision=? AND opened IS NULL AND cancelled IS NULL AND '+guard;
   if(action==='admin-cancel')
     return change(q('UPDATE admin_invites SET code_hash=NULL,cancelled=?,updated=?,revision=revision+1'+cond,now,now,me,id,d.revision,me),'Cancelled invitation',id);
   if(![7,14,30].includes(d.days))return fail('Choose an expiry period.');
   const code=uid(),hash=await digest(code),expires=now+86400000*d.days;
   if(!issue)return change(q('UPDATE admin_invites SET code_hash=?,expires=?,updated=?,revision=revision+1'+cond,hash,expires,now,me,id,d.revision,me),'Replaced invitation',id,'',[],{code,expires});
   if(!valid(d.label,80)||!valid(d.terms,8000)||!topics.includes(d.topic)||!['reader','records','social','calendar','editor'].includes(d.permission))return fail('Check the label, work and proposed permission.');
   return change(q('INSERT INTO admin_invites(id,issuer,label,topic,terms,permission,code_hash,expires,updated) SELECT ?,?,?,?,?,?,?,?,? WHERE '+guard,
     id,me,d.label.trim(),d.topic,d.terms.trim(),d.permission,hash,expires,now,me),'Created invitation',id,'',[],{code,expires});
 }
 if(action==='admin-home'){
   const totals=await q(`SELECT (SELECT count(*) FROM participants) AS people,
     (SELECT count(*) FROM admin_invites WHERE issuer=? AND code_hash IS NOT NULL AND expires>?) AS invites,
     (SELECT count(*) FROM access_pause) AS paused,
     (SELECT count(*) FROM discussions WHERE active=1) AS agreed,
     (SELECT count(*) FROM help_requests WHERE status!='Closed') AS waiting,
     (SELECT count(*) FROM work WHERE creator=? AND kind='webmaster' AND stage!='Done') AS changes,
     (SELECT live_title FROM site_notice WHERE slot=1) AS notice`,me,now,me).first();
   const counts=await q("SELECT j.value AS interest,count(*) AS n FROM participants p,json_each(p.interests) j GROUP BY j.value").all();
   return reply({totals,counts:counts.results});
 }
 if(action==='admin-people'){
   const search=typeof d.search==='string'?d.search.trim().toLowerCase().slice(0,40):'';
   const interest=roles.includes(d.interest)?d.interest:'';
   return list(`SELECT p.id,p.username,p.created_at,p.interests,a.started FROM participants p LEFT JOIN access_pause a ON a.participant=p.id
    WHERE (instr(p.username,?)>0 OR p.id=?) AND (?='' OR EXISTS(SELECT 1 FROM json_each(p.interests) WHERE value=?))
    ORDER BY p.created_at DESC,p.id`,search,search,interest,interest);
 }
 if(action==='admin-pause'||action==='admin-restore'){
   if(!valid(d.reason,180)||!valid(d.id,32)||d.id===me)return fail('Choose another account and give a reason.');
   const pause=action==='admin-pause';
   const write=pause?q('INSERT OR IGNORE INTO access_pause(participant,started) SELECT id,? FROM participants WHERE id=? AND '+guard,now,d.id,me):
    q('DELETE FROM access_pause WHERE participant=? AND started=? AND '+guard,d.id,Number.isSafeInteger(d.started)?d.started:-1,me);
   return change(write,pause?'Paused account':'Restored account',d.id,d.reason.trim(),pause?[q('DELETE FROM sessions WHERE participant=? AND EXISTS(SELECT 1 FROM access_pause WHERE participant=?) AND '+guard,d.id,d.id,me)]:[]);
 }
 if(action==='admin-requests'){
   const state=['Open','In progress','Closed'].includes(d.state)?d.state:'';
   return list("SELECT h.*,p.username FROM help_requests h JOIN participants p ON p.id=h.author WHERE (?='' OR h.status=?) ORDER BY h.updated DESC,h.id",state,state);
 }
 if(action==='admin-reply'){
   if(!valid(d.id,32)||!Number.isSafeInteger(d.revision)||!valid(d.response,3000)||!['In progress','Closed'].includes(d.status))return fail('Write a response and select a status.');
   return change(q('UPDATE help_requests SET response=?,status=?,updated=?,revision=revision+1 WHERE id=? AND revision=? AND '+guard,d.response.trim(),d.status,now,d.id,d.revision,me),'Request · '+d.status,d.id);
 }
 if(action==='admin-history')return list('SELECT a.*,p.username FROM admin_log a LEFT JOIN participants p ON p.id=a.actor ORDER BY seq DESC');
 if(action==='admin-notice')return reply(await q('SELECT * FROM site_notice WHERE slot=1').first());
 if(['admin-save','admin-publish','admin-withdraw'].includes(action)){
   if(!Number.isSafeInteger(d.revision))return fail('Reload the current notice.');
   const cond=' WHERE slot=1 AND revision=? AND '+guard;
   if(action==='admin-save'&&valid(d.title,90)&&valid(d.body,650))
     return change(q('UPDATE site_notice SET draft_title=?,draft_body=?,revision=revision+1'+cond,d.title.trim(),d.body.trim(),d.revision,me),'Saved draft','Homepage');
   if(action==='admin-publish'&&d.confirm===true)
     return change(q("UPDATE site_notice SET live_title=draft_title,live_body=draft_body,revision=revision+1"+cond+" AND draft_title<>''",d.revision,me),'Published notice','Homepage');
   if(action==='admin-withdraw'&&d.confirm===true)
     return change(q("UPDATE site_notice SET live_title='',live_body='',revision=revision+1"+cond+" AND live_title<>''",d.revision,me),'Withdrew notice','Homepage');
   return fail('Check the draft and confirm the action.');
 }
 return fail('Unknown administration tool.');
}
