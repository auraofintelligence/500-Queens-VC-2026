const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const base=process.env.SITE_BASE||'http://127.0.0.1:8768/';
const fs=require('node:fs');
(async()=>{
  fs.mkdirSync('work',{recursive:true});
  const b=await chromium.launch({headless:true,channel:'msedge'});
  const errors=[];
  try{
    const p=await b.newPage({reducedMotion:'reduce'});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()]);});
    const s=id=>p.locator('#q-'+id);
    const visit=async key=>{await p.goto(base+'queens-'+key+'.html');await p.evaluate(()=>document.fonts.ready);};
    for (const width of [390,1440,320]){
      await p.setViewportSize({width,height:920});
      async function screen(name){
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,name+width);
        if(width>320)await p.screenshot({path:'work/q-'+name+width+'.png'});
      }
      await visit('australia');
      assert.equal(await s('share').innerText(),'$179.56');
      assert.equal(await s('glow').locator('rect').count(),500);
      const hotel=await s('hotel').boundingBox();
      const bridge=await s('bridge').boundingBox();
      assert.ok(hotel.x+hotel.width < bridge.x + .4*bridge.width, 'Keep the mast clear of the grant windows');
      await screen('funding');
      await s('ops').check();
      assert.equal(await s('share').innerText(),'$179.92');
      assert.match(await s('result').innerText(),/1,153,700/);
      await p.locator('[data-gift="50"]').click();
      assert.equal(await s('lit').innerText(),'138 / 500');
      await p.locator('[data-count="5739462"]').click();
      assert.equal(await s('share').innerText(),'$440.81');
      await visit('layer');
      await screen('map');
      for(const btn of await p.locator('[data-place]').all()){
        await btn.click();await p.waitForFunction(id=>document.querySelector('[data-place="'+id+'"]').getAttribute('aria-pressed')==='true',await btn.getAttribute('data-place'));
      }
      await s('ask').click();await p.waitForLoadState('load');
      assert.equal(await s('orbit').locator('button').count(),24);
      assert.equal(await s('venture').locator('option').count(),120);
      await screen('council');
      await s('venture').selectOption('cinematic-universe');
      await s('orbit').locator('[data-guide="dream-queen"]').click();
      await s('next').click();
      const prompt=await s('prompt').innerText();
      await s('use').click();await p.waitForLoadState('load');
      assert.ok((await p.locator('[name=proposal]').inputValue()).includes(prompt));
      await screen('terms');
      const answer=p.locator('[name=answer]');
      await answer.selectOption({label:'I assent for myself'});
      await p.locator('[name=scope]').fill('One meeting only');
      assert.equal(await answer.inputValue(),'Undecided');
      await answer.selectOption({label:'Propose changes'});
      const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('#q-form button').click()]);
      await s('import').setInputFiles({name:'draft.json',mimeType:'application/json',buffer:fs.readFileSync(await dl.path())});
      await s('old').waitFor({state:'visible'});
      assert.equal(await answer.inputValue(),'Undecided');
      assert.match(await s('old').innerText(),/Propose changes/);
      await visit('origins');
      assert.equal(await p.locator('.q-sources li').count(),27);
      await screen('archive');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS funding, 500 windows, 7 decisions, 24 guides, 120 ventures, draft exchange, 27 sources at 3 widths');
  }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
