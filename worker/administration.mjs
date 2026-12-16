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
 if(!account.webmaster)return fail('Only the current Webmaster can use this desk.',403);
 const guard='EXISTS(SELECT 1 FROM webmaster_setup w JOIN admin_consent c ON c.holder=w.holder WHERE w.holder=?)';
 const change=async(statement,event,subject,reason='',extra=[])=>{
   // D1 runs the statements as one transaction. A stale or unauthorised write logs nothing.
   const rs=await db.batch([statement,q('INSERT INTO admin_log(actor,event,subject,reason,recorded) SELECT ?,?,?,?,? WHERE changes()=1',me,event,subject,reason,now),...extra]);
   if(!rs[0].meta.changes)return fail('Access or the record changed. Refresh this view.',409);
   return reply({ok:true});
 };
 if(action==='admin-accept'&&d.accept===true)
   return change(q('INSERT OR IGNORE INTO admin_consent(holder,accepted_at) SELECT holder,? FROM webmaster_setup WHERE holder=?',now,me),'Accepted administration','Webmaster');
 if(!account.admin)return fail('Review the administration role first.',403);
 if(action==='admin-home'){
   const totals=await q(`SELECT (SELECT count(*) FROM participants) AS people,
     (SELECT count(*) FROM access_pause) AS paused,
     (SELECT count(*) FROM discussions WHERE active=1) AS agreed,
     (SELECT count(*) FROM help_requests WHERE status!='Closed') AS waiting,
     (SELECT count(*) FROM work WHERE creator=? AND kind='webmaster' AND stage!='Done') AS changes,
     (SELECT live_title FROM site_notice WHERE slot=1) AS notice`,me).first();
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
