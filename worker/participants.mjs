// Private routes are only served on the canonical domain. No record or secret in a URL.
const reply = (value, status=200) => Response.json(value,{status,headers:{
  'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'
}});
const fail = (message,status=400) => reply({error:message},status);
const digest = async value => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',
  new TextEncoder().encode(value))), n=>n.toString(16).padStart(2,'0')).join('');
const uid = () => crypto.randomUUID().replaceAll('-','');
const topics = ['member','giving','policy','wharf','street','capital','compute','work','voice','mission'];
const roles = ['first500','member','supporter','investor','mentor','coop','partner','crowdfunding','policy'];
function profile(input, optional=false) {
  const {interests,contact=''} = input;
  if (!Array.isArray(interests) || (!optional&&!interests.length) || interests.length>roles.length ||
      !interests.every(x=>roles.includes(x)) || typeof contact!=='string' || contact.length>254 ||
      (contact && (input.contactConsent!==true || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)))) return null;
  return [JSON.stringify([...new Set(interests)]), contact||null];
}
async function participantAPI(req, env) {
  const origin = 'https://500queens.xyz';
  if (new URL(req.url).origin!==origin || req.headers.get('Origin')!==origin) return fail('Use 500queens.xyz to manage participation.',403);
  if (req.method!=='POST' || !/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||'')) return fail('JSON POST required.',405);
  if (!env?.PARTICIPANTS || !env?.PARTICIPATION_LIMIT) return fail('The participant database is unavailable.',503);
  if (!(await env.PARTICIPATION_LIMIT.limit({key:req.headers.get('CF-Connecting-IP')||'unknown'})).success)
    return fail('Please wait a minute before trying again.',429);
  const len=Number(req.headers.get('Content-Length'));
  if (!len || len>32768) return fail('Request is missing or too large.',413);
  const data=await req.json().catch(()=>null);
  if (!data || typeof data.action!=='string') return fail('Invalid request.');
  const db=env.PARTICIPANTS;
  const query=(sql,...values)=>db.prepare(sql).bind(...values);
  const {action}=data, now=Date.now();
  const cookie=(res,token='',max=0)=>{
    res.headers.set('Set-Cookie','__Host-queens='+token+'; Path=/; Max-Age='+max+'; HttpOnly; Secure; SameSite=Strict');
    return res;
  };
  const sid=await digest(req.headers.get('Cookie')?.match(/(?:^|; *)__Host-queens=([0-9a-f]{64})(?:;|$)/)?.[1]||'');
  if(action==='logout'){
    await query('DELETE FROM sessions WHERE hash=?',sid).run();
    return cookie(reply({signedOut:true}));
  }
  if(['create','create-webmaster','login','recover'].includes(action)){
    const {username,proof}=data;
    if(typeof username!=='string'||!/^[a-z0-9][a-z0-9_.-]{2,39}$/.test(username)||
       typeof proof!=='string'||!/^[0-9a-f]{64}$/.test(proof)) return fail('Check your username and password.');
    const hash=await digest(username+':'+proof);
    const recovery=uid()+uid();
    const code=await digest(recovery);
    let id;
    if(action==='create-webmaster'){
      if(data.consent!==true||data.accept!==true||typeof data.code!=='string'||!/^[a-f0-9]{64}$/.test(data.code))
        return fail('Enter the single-use invitation code and accept the Webmaster role.');
      id=uid();
      const invite=await digest(data.code), token=uid()+uid();
      // One D1 transaction. No account or session for an invalid or already used invitation.
      const created=await db.batch([
        query('INSERT OR IGNORE INTO participants (id,username,key_hash,recovery,interests,created_at,updated_at) SELECT ?,?,?,?,?,?,? FROM webmaster_setup WHERE slot=1 AND holder IS NULL AND invitation_hash=? AND expires>?',
          id,username,hash,code,'[]',now,now,invite,now),
        query('UPDATE webmaster_setup SET holder=?,accepted_at=?,invitation_hash=NULL WHERE slot=1 AND holder IS NULL AND invitation_hash=? AND expires>? AND EXISTS(SELECT 1 FROM participants WHERE id=? AND username=? AND key_hash=? AND recovery=?)',
          id,now,invite,now,id,username,hash,code),
        query('INSERT INTO sessions SELECT ?,holder,? FROM webmaster_setup WHERE slot=1 AND holder=? AND accepted_at=?',await digest(token),now+43200000,id,now)
      ]);
      if(!created[2].meta.changes){
        const taken=await query('SELECT 1 FROM participants WHERE username=?',username).first();
        return taken?fail('That username is in use. Sign in with your existing account or choose a different username.',409):fail('The invitation code is invalid, expired or already used.',403);
      }
      return cookie(reply({recovery,activated:true}),token,43200);
    }
    if(action==='create'){
      const p=profile(data);
      if(!p||data.consent!==true)return fail('Choose your interests and confirm storage.');
      id=uid();
      const result=await query('INSERT OR IGNORE INTO participants VALUES(?,?,?,?,?,?,?,?)',id,username,hash,code,...p,now,now).run();
      if(!result.meta.changes)return fail('That username is in use. Try another.',409);
    } else if(action==='recover'){
      if(typeof data.code!=='string'||!/^[0-9a-f]{64}$/.test(data.code))return fail('Check your recovery code.');
      const old=await digest(data.code);
      const reset=await db.batch([
        query('DELETE FROM sessions WHERE participant IN (SELECT id FROM participants WHERE username=? AND recovery=?)',username,old),
        query('UPDATE participants SET key_hash=?,recovery=?,updated_at=? WHERE username=? AND recovery=? AND NOT EXISTS(SELECT 1 FROM access_pause WHERE participant=participants.id) RETURNING id',hash,code,now,username,old)
      ]);
      id=reset[1].results[0]?.id;
    } else id=(await query('SELECT id FROM participants WHERE username=? AND key_hash=?',username,hash).first())?.id;
    if(!id)return fail('The sign-in details did not match.',401);
    const token=uid()+uid();
    const r=await db.batch([query('DELETE FROM sessions WHERE expires<?',now),
      query('INSERT INTO sessions SELECT ?,id,? FROM participants WHERE id=? AND key_hash=? AND NOT EXISTS(SELECT 1 FROM access_pause WHERE participant=participants.id)',await digest(token),now+43200000,id,hash)]);
    if(!r[1].meta.changes)return fail('Sign in again.',401);
    return cookie(reply(action==='login'?{ok:true}:{recovery}),token,43200);
  }
  const account=await query('SELECT p.id,p.username,p.interests,p.contact_email,EXISTS(SELECT 1 FROM webmaster_setup WHERE holder=p.id) AS webmaster,EXISTS(SELECT 1 FROM admin_consent WHERE holder=p.id) AS admin FROM participants p JOIN sessions s ON p.id=s.participant WHERE s.hash=? AND s.expires>? AND NOT EXISTS(SELECT 1 FROM access_pause WHERE participant=p.id)',sid,now).first();
  if (!account) return fail('Please sign in.',401);
  const me=account.id;
  if(data.actor && data.actor!==me)return fail('Account changed. Reload the member area.',409);
  if(action.startsWith('admin-')||action.startsWith('help-')||action.startsWith('invite-'))return administration(db,query,account,data,now);
  if(action==='activate-webmaster'){
    if(data.actor!==me || data.accept!==true || typeof data.code!=='string'||!/^[a-f0-9]{64}$/.test(data.code))
      return fail('Confirm the role and enter the single-use code.');
    const result=await query('UPDATE webmaster_setup SET holder=?,accepted_at=?,invitation_hash=NULL WHERE slot=1 AND holder IS NULL AND invitation_hash=? AND expires>?',
      me,now,await digest(data.code),now).run();
    if(!result.meta.changes)return fail('This invitation is invalid, expired or already used.',403);
    return reply({activated:true});
  }
  if(action==='leave-webmaster'){
    if(data.confirm!==me||!account.webmaster)return fail('Confirm your account.',403);
    await db.batch([query('DELETE FROM admin_consent WHERE holder=?',me),query('UPDATE webmaster_setup SET holder=NULL WHERE holder=?',me)]);
    return reply({released:true});
  }
  if(data.kind==='webmaster' && (!account.webmaster||data.room))return fail('This is a personal Webmaster tool.',403);
  if(action==='reminders'){
    if(data.room && typeof data.room!=='string') return fail('Choose a workbench.');
    const clause=data.room?'discussion=? AND EXISTS(SELECT 1 FROM invitations i JOIN discussions d ON d.id=i.discussion WHERE i.participant=? AND i.discussion=work.discussion AND d.active=1)':'creator=? AND discussion IS NULL';
    const args=data.room?[data.room,me]:[me];
    const result=await query("SELECT * FROM work WHERE "+clause+" AND scheduled<>'' AND stage<>'Done' AND (kind<>'webmaster' OR EXISTS(SELECT 1 FROM webmaster_setup WHERE holder=work.creator)) ORDER BY scheduled,id LIMIT 12",...args).all();
    return reply({items:result.results});
  }
  if(['month','list','save','remove'].includes(action)) return workAPI(query, me, data, now);
  const rights=members=>{
    if(!Array.isArray(data.rights)||data.rights.length!==members.length ||
       !data.rights.every(r=>['reader','editor','calendar','social','records'].includes(r)))return null;
    return JSON.stringify(Object.fromEntries(members.map((m,i)=>[m,data.rights[i]])));
  };
  if (action==='delete') {
    if (data.confirm!==me) return fail('Confirm your ID.');
    await query('DELETE FROM participants WHERE id=?',me).run();
    return reply({deleted:true});
  }
  if (action==='profile') {
    const p=profile(data,!!account.webmaster);
    if (!p) return fail('Check the interests and optional email consent.');
    await query('UPDATE participants SET interests=?,contact_email=?,updated_at=? WHERE id=?',...p,now,me).run();
    [account.interests,account.contact_email]=p;
  } else if (action==='invite'||action==='revise') {
    if (!topics.includes(data.topic) || typeof data.terms!=='string' || !data.terms.trim() || data.terms.length>8000)
      return fail('Choose a topic and add up to 8,000 characters of terms.');
    if (action==='invite') {
      if (!Array.isArray(data.invitees) || !data.invitees.length || data.invitees.length>11 ||
          !data.invitees.every(id=>typeof id==='string'&&/^[0-9a-f]{32}$/.test(id))) return fail('Enter 1 to 11 participant IDs.');
      const members=[me,...data.invitees];
      if (new Set(members).size!==members.length) return fail('Use distinct IDs and leave out your own.');
      const perms=rights(members);
      if(!perms)return fail('Choose a role for each participant.');
      const id=uid();
      try {
        await db.batch([query('INSERT INTO discussions(id,topic,terms,members,edited_by,updated_at,permissions) VALUES (?,?,?,?,?,?,?)',
          id,data.topic,data.terms.trim(),JSON.stringify(members),me,now,perms),
          ...members.map(member=>query('INSERT INTO invitations VALUES(?,?)',member,id))]);
      } catch (err) {
        if (/foreign key/i.test(err.message)) return fail('Check the participant IDs. Nothing was sent.');
        throw err;
      }
    }
  } else if (!['create','read','answer'].includes(action)) return fail('Unknown action.');
  if (action==='answer'||action==='revise') {
    if (typeof data.id!=='string'||!Number.isSafeInteger(data.revision)) return fail('Choose a current discussion.');
    const current=await query('SELECT d.* FROM invitations i JOIN discussions d ON d.id=i.discussion WHERE i.participant=? AND d.id=?',me,data.id).first();
    if (!current) return fail('Discussion unavailable.',404);
    const answers=JSON.parse(current.answers);
    const stale=()=>fail('Someone else made a change. Refresh and review the latest wording.',409);
    if(current.revision!==data.revision) return stale();
    if(Object.values(answers).some(a=>['withdraw','decline'].includes(a))) return fail('This discussion is closed.',409);
    let changed;
    if(action==='revise') {
      const perms=rights(JSON.parse(current.members));
      if(!perms)return fail('Choose roles.');
      changed=await query("UPDATE discussions SET permissions=?,active=0,topic=?,terms=?,wording=wording+1,answers='{}',edited_by=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?",
        perms,data.topic,data.terms.trim(),me,now,data.id,data.revision).run();
    } else {
      if (!['assent','decline','withdraw'].includes(data.answer)) return fail('Choose your own response.');
      answers[me]=data.answer;
      const active=JSON.parse(current.members).every(m=>answers[m]==='assent')?1:0;
      changed=await query('UPDATE discussions SET active=?,answers=?,revision=revision+1,updated_at=? WHERE id=? AND revision=?',
        active,JSON.stringify(answers),now,data.id,data.revision).run();
    }
    if (!changed.meta.changes) return stale();
  }
  let offset=Number.isSafeInteger(data.offset)&&data.offset>=0?data.offset:0;
  if(action==='read'&&typeof data.focus==='string'&&/^[a-f0-9]{32}$/.test(data.focus)){
    const pos=await query('SELECT n FROM (SELECT d.id,row_number() OVER(ORDER BY d.updated_at DESC,d.id)-1 AS n FROM invitations i JOIN discussions d ON d.id=i.discussion WHERE i.participant=?) WHERE id=?',me,data.focus).first();
    offset=pos?Math.floor(pos.n/10)*10:0;
  }
  const result=await query('SELECT d.* FROM invitations i JOIN discussions d ON d.id=i.discussion WHERE i.participant=? ORDER BY d.updated_at DESC,d.id LIMIT 11 OFFSET ?',me,offset).all();
  return reply({id:me,username:account.username,webmaster:!!account.webmaster,admin:!!(account.admin&&account.webmaster),interests:JSON.parse(account.interests),contact:account.contact_email||'',
    more:result.results.length>10,offset,discussions:result.results.slice(0,10).map(row=>({
      ...row,permissions:JSON.parse(row.permissions),members:JSON.parse(row.members),answers:JSON.parse(row.answers)
    }))});
}

// Guard the write itself, including the version of the terms the editor reviewed.
async function workAPI(q,me,d,now){
  const room=d.room||null, kind=d.kind;
  if(!['event','social','record','task','constitution','webmaster'].includes(kind)|| (room!==null&&(typeof room!=='string'||!/^[a-f0-9]{32}$/.test(room))))return fail('Check workbench details.');
  const offset=Number.isSafeInteger(d.offset)&&d.offset>=0?d.offset:0;
  const right={event:'calendar',social:'social',record:'records',task:'records',constitution:'records'}[kind];
  const guard=kind==='webmaster'?'EXISTS(SELECT 1 FROM webmaster_setup WHERE holder=?)':room?"EXISTS(SELECT 1 FROM discussions WHERE id=? AND active=1 AND wording=? AND json_extract(permissions,?) IN ('editor',?))":"1";
  const values=kind==='webmaster'?[me]:room?[room,Number.isSafeInteger(d.wording)?d.wording:-1,'$."'+me+'"',right]:[];
  const where=room?'discussion=?':'discussion IS NULL AND creator=?'+(kind==='webmaster'?' AND EXISTS(SELECT 1 FROM webmaster_setup WHERE holder=work.creator)':'');
  if(d.action==='list'||d.action==='month'){
    const visible=room?' AND EXISTS(SELECT 1 FROM invitations i JOIN discussions r ON r.id=i.discussion WHERE i.participant=? AND r.id=work.discussion AND r.active=1)':'';
    if(d.action==='month'){
      if(typeof d.month!=='string'||!/^20\d{2}-(0[1-9]|1[0-2])$/.test(d.month))return fail('Choose a month.');
      const days=await q('SELECT substr(scheduled,9,2) AS day,COUNT(*) AS events FROM work WHERE '+where+' AND kind=?'+visible+' AND scheduled LIKE ? GROUP BY day',room||me,kind,...(room?[me]:[]),d.month+'-%').all();
      return reply({days:days.results});
    }
    const day=kind==='event'&&typeof d.day==='string'&&/^20\d{2}-\d\d-\d\d$/.test(d.day)?d.day:null;
    const rows=await q('SELECT * FROM work WHERE '+where+' AND kind=?'+visible+(day?' AND scheduled LIKE ?':'')+' ORDER BY (scheduled=\'\'),scheduled,updated_at DESC,id LIMIT 31 OFFSET ?',room||me,kind,...(room?[me]:[]),...(day?[day+'T%']:[]),offset).all();
    return reply({items:rows.results.slice(0,30),more:rows.results.length>30});
  }
  const conflict=()=>fail('The record or your access changed. Refresh to see the latest terms.',409);
  // A new draft never replaces a collaborator's version or changes group authority.
  if(kind==='constitution' && d.action==='save' && (d.id||d.stage!=='Draft'||d.scheduled!==''))return fail('Save a new draft version.');
  if(d.id&&(typeof d.id!=='string'||!Number.isSafeInteger(d.version)))return fail('Check version.');
  if(d.action==='remove'){
    if(!d.id)return fail('Choose a record.');
    const r=await q('DELETE FROM work WHERE id=? AND kind=? AND version=? AND '+where+' AND '+guard,d.id,kind,d.version,room||me,...values).run();
    return r.meta.changes?reply({removed:true}):conflict();
  }
  const {title,content,scheduled,channel,stage}=d;
  if(![title,content,scheduled,channel].every(v=>typeof v==='string')||!title.trim()||title.length>140||content.length>6000||channel.length>80||
    !['Draft','For review','Ready','Done'].includes(stage)|| (kind==='event'&&!scheduled)||
    (scheduled&&(!/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(scheduled)||!Number.isFinite(Date.parse(scheduled+'Z'))||new Date(scheduled+'Z').toISOString().slice(0,16)!==scheduled)))return fail('Check title, date and contents.');
  const fields=[title.trim(),content,scheduled,channel,stage,now];
  const id=d.id||uid();
  const r=d.id?await q('UPDATE work SET title=?,content=?,scheduled=?,channel=?,stage=?,updated_at=?,version=version+1 WHERE id=? AND kind=? AND version=? AND '+where+' AND '+guard,
    ...fields,id,kind,d.version,room||me,...values).run():
    await q('INSERT INTO work (id,creator,discussion,kind,title,content,scheduled,channel,stage,updated_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE '+guard,id,me,room,kind,...fields,...values).run();
  return r.meta.changes?reply({id}):conflict();
}
