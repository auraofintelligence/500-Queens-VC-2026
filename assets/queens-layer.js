(() => {
  'use strict';
  const by = id => document.getElementById('q-'+id);
  const put = (id,value) => { by(id).textContent=value; };
  const data = by('data') ? JSON.parse(by('data').textContent) : {};
  const params = new URLSearchParams(location.search);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const number = value => value.toLocaleString('en-AU');
  const money = value => '$'+number(value);
  const option = (s,id,name) => s.add(new Option(name,id));
  const get = (list,id) => list.find(x=>x.id===id);
  const fade = el => {
    if(!reduce.matches) el.animate([{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:310});
  };
  if (by('sky')) {
    const svg = (id,tag,attrs) => {
      const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
      for(const [k,v] of Object.entries(attrs)) el.setAttribute(k,v);
      by(id).append(el);
      return el;
    };
    for(let i=0;i<68;i++){
      svg('stars','circle',{cx:8+i*113%646,cy:5+i*73%150,r:0.4+i%3/3,fill:'#ffe5cb'});
      const y=205+i*59%100;
      svg('city','rect',{x:i*10,y,width:12,height:340-y,fill:i%2?'#36213e':'#4c2952'});
      for(let j=0;j<8;j++)if((i+j*3)%4!==0) svg('city','rect',{x:i*10+3,y:y+7+j*7,width:i%3+2,height:1.6,fill:'#ffbe83',opacity:.5});
      svg('shine','rect',{x:i*79%650,y:345+i*59%74,width:5+i%23,height:1.5,fill:i%3?'#d48187':'#f5c386',opacity:.45});
    }
    const lamps=Array.from({length:500},(_,i)=>{
      const col=Math.floor(i%20/2);
      const row=Math.floor(i/20);
      return svg('glow','rect',{x:(i%2?327:134)+col*13,y:287-row*7.7+Math.abs(col-(i%2?0:9))*(row/11),
        width:8.4,height:4.7,rx:1,fill:'#513953'});
    });
    function celebrate(){
      for (const [x,y] of [[52,129],[439,64],[615,138]]) {
        for(let j=0;j<15;j++){
          const a=j*2*Math.PI/15;
          const star=svg('stars','circle',{cx:x,cy:y,r:j%2?2.1:1.6,fill:j%2?'#ffda77':'#ffe9f9'});
          const dx=Math.cos(a)*51,dy=Math.sin(a)*51;
          const flight=star.animate([{opacity:0,transform:'translate(0,0)'},
            {opacity:1,offset:.25},{opacity:0,transform:'translate('+dx+'px,'+(dy+18)+'px)'}],
            {easing:'ease-out',duration:1400,delay:(x%4)*180,fill:'both'});
          flight.onfinish=()=>star.remove();
        }
      }
    }
    let lit=0,frame;
    function light(target,replay) {
      cancelAnimationFrame(frame);
      if(replay){for(const l of lamps)l.setAttribute('fill','#513953');lit=0;}
      const from=lit,t0=performance.now();
      const tick=t=>{
        const pct=reduce.matches?1:Math.max(0,Math.min(1,(t-t0)/(replay?1750:450)));
        const next=Math.round(from+(target-from)*(1-(1-pct)**2));
        while(lit<next) lamps[lit++].setAttribute('fill',lit%4?'#ffe8a2':'#ffb079');
        while(lit>next) lamps[--lit].setAttribute('fill','#513953');
        put('lit',lit+' / 500');
        if(pct<1) frame=requestAnimationFrame(tick);
        else if(target===500&&from<500&&!reduce.matches) celebrate();
      };
      tick(t0);
    }
    function update(replay=false) {
      const people=+by('count').value, gift=+by('each').value;
      const total=people*gift, ops=by('ops').checked;
      const target=2525000000+(ops?5000000:0), diff=total-target;
      put('share','$'+(target/people).toLocaleString('en-AU',{minimumFractionDigits:2,maximumFractionDigits:2}));
      put('description','A$2.5bn for the resort + A$25m for 500 grants'+(ops?' + A$5m for operations.':'.'));
      put('people',number(people));put('moneyout',money(gift));
      put('result',money(total)+' in total · '+(diff?money(Math.abs(diff))+(diff>0?' left over':' still needed'):'Target met exactly'));
      for(const b of document.querySelectorAll('[data-count]'))b.setAttribute('aria-pressed',+b.dataset.count===people);
      for(const b of document.querySelectorAll('[data-gift]'))b.setAttribute('aria-pressed',+b.dataset.gift===gift);
      const n=Math.min(500,Math.floor(500*total/target));
      put('caption',n+' of 500 grant equivalents covered if each budget receives the same proportion. Illustration only.');
      light(n,replay);
    }
    by('money').addEventListener('input',()=>update());
    for(const b of document.querySelectorAll('[data-count],[data-gift]'))b.onclick=()=>{
      by(b.dataset.count?'count':'each').value=b.dataset.count||b.dataset.gift;update();
    };
    by('replay').onclick=()=>{
      update(true);
      for(const motion of by('sky').getAnimations({subtree:true})){motion.currentTime=0;motion.play();}
    };
    update(true);
  }
  if(by('map')){
    const buttons=[...document.querySelectorAll('[data-place]')];
    function show(){
      const r=get(data.routes,location.hash.slice(1))||data.routes[0];
      for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.place===r.id);
      for(const k of ['title','question','offer','others','limits','link'])put(k,r[k]);
      by('link').href=r.href;
      by('ask').href='queens-council.html?venture='+r.venture+'&topic='+r.id;
      by('draft').href='queens-terms.html?topic='+r.id;
      by('scene').src='assets/wharf/'+r.art+'.webp';
      fade(by('map'));
    }
    for(const b of buttons)b.onclick=()=>{location.hash=b.dataset.place;};
    window.addEventListener('hashchange',show);
    show();
  }
  if(by('orbit')){
    let venture,guide,i;
    const chooseGuide=(id,pos=0)=>{
      guide=get(data.queens,id);i=pos;
      put('name',guide.name);put('role',guide.role);
      put('prompt',guide.questions[i]);put('limit',guide.limits[0]);
      by('profile').href='queen-'+guide.id+'.html';
      for(const el of document.querySelectorAll('[data-guide]')){
        el.setAttribute('aria-pressed',el.dataset.guide===id);
        el.classList.toggle('match',venture.queenIds.includes(el.dataset.guide));
      }
      by('core').style.backgroundImage='linear-gradient(#130c2155,#130c21bb),url(assets/images/'+guide.hero+'-mobile.webp)';
      by('core').querySelector('span').textContent=guide.name;
      const query=new URLSearchParams({venture:venture.id,guide:id,prompt:i,topic:params.get('topic')||'work'});
      by('use').href='queens-terms.html?'+query;
      fade(by('prompt'));
    };
    const select=by('venture');
    for(const v of data.ventures)option(select,v.id,v.title);
    select.value=(get(data.ventures,params.get('venture'))||get(data.ventures,'cinematic-universe')).id;
    function button(q){
      const b=document.createElement('button');b.type='button';b.dataset.guide=q.id;
      b.title=q.name;b.setAttribute('aria-label',q.name);b.onclick=()=>chooseGuide(q.id);return b;
    }
    data.queens.forEach((q,index)=>{
      const b=button(q);
      const angle=(index%12)*Math.PI/6-Math.PI/2+(index<12?0:Math.PI/12);
      const radius=index<12?43:27;
      b.style.left=50+radius*Math.cos(angle)+'%';
      b.style.top=50+radius*Math.sin(angle)+'%';
      b.style.setProperty('--delay',15*index+'ms');
      const img=new Image();img.src='assets/images/'+q.hero+'-mobile.webp';img.alt='';
      b.append(img);by('orbit').append(b);
    });
    select.onchange=()=>{
      venture=get(data.ventures,select.value);
      by('project').href=venture.href;put('project',venture.title);put('sum',venture.summary);
      by('guides').replaceChildren(...venture.queenIds.map(id=>{
        const q=get(data.queens,id),b=button(q);b.textContent=q.name;return b;
      }));
      chooseGuide(venture.queenIds[0]);
    };
    by('next').onclick=()=>chooseGuide(guide.id,(i+1)%guide.questions.length);
    select.onchange();
  }
  if(by('terms')){
    const form=by('form'), f=form.elements;
    const fields=['topic','participant','proposal','parties','scope','support','review','answer'];
    for(const r of data.routes)option(f.topic,r.id,r.place);
    for(const [id,title] of [['member','Joining the network'],['giving','Crowdfunding'],['policy','Lobbying for a change in the law']])option(f.topic,id,title);
    const v=get(data.ventures,params.get('venture')),q=get(data.queens,params.get('guide'));
    const prompt=q?.questions[Number(params.get('prompt'))];
    f.topic.value=get(data.routes,params.get('topic'))?.id||'member';
    if(v&&q&&prompt)f.proposal.value=v.title+' · '+q.name+' asks “'+prompt+'”\n';
    function context(){
      put('context',get(data.routes,f.topic.value)?.question||'Joining, contributing money, voting on a question and supporting a particular public statement are separate choices.');
      const a=document.createElement('a');a.href='queens-layer.html#'+(get(data.routes,f.topic.value)?.id||'voice');a.textContent='Explore who else has a say →';by('return').replaceChildren(a);
    }
    context();
    form.oninput=e=>{
      if(e.target.type==='file')return;
      if(e.target!==f.answer)f.answer.selectedIndex=0;
      if(e.target===f.topic)context();
      put('status',f.answer.value+' · This is your draft alone. No authority has been granted.');
    };
    by('import').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      try{
        if(file.size>48000)throw Error();
        const doc=JSON.parse(await file.text());
        if(doc.format!=='500Queens/1'||!fields.every(k=>typeof doc[k]==='string'&&
          (f[k].options?[...f[k].options].some(o=>o.value===doc[k]):doc[k].length<=f[k].maxLength)))throw Error();
        by('earlier').hidden=false;by('earlier').open=true;
        put('old',fields.map(k=>k+' — '+doc[k]).join('\n'));
        for(const key of fields)f[key].value=doc[key];
        f.participant.value='';f.answer.selectedIndex=0;context();
        put('status','Incoming draft only. The sender’s identity and response are unverified. Your choice is open.');
      }catch{put('status','Could not open this file. Choose a Queens draft downloaded here.');}
      e.target.value='';
    };
    form.onsubmit=e=>{
      e.preventDefault();
      if(f.answer.value==='I assent for myself'&&fields.some(k=>!f[k].value.trim())){
        put('status','Which terms are you accepting? Complete the open fields or leave your choice undecided.');return;
      }
      const draft={format:'500Queens/1',...Object.fromEntries(fields.map(k=>[k,f[k].value])),
        status:'Personal draft only. No verified signatures or delegation.'};
      const url=URL.createObjectURL(new Blob([JSON.stringify(draft,null,2)],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='500-queens-draft.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(url),3000);
      put('status','Saved to your device. Nothing was submitted.');
    };
  }
})();
