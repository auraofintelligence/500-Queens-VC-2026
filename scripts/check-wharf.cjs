const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.SITE_BASE || 'http://127.0.0.1:8768/';

(async () => {
  fs.mkdirSync('work', {recursive: true});
  const browser = await chromium.launch({headless: true, channel: 'msedge'});
  try {
    const page = await browser.newPage({reducedMotion: 'reduce'});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const path of ['index', 'brisbane', 'capital', 'site-map', 'startup-queens-wharf-conscious-a-i-art']) {
      await page.goto(base + path + '.html');
      assert.ok(await page.locator('a[href^="queens-wharf"]').count(), path);
    }
    await page.goto(base + 'queens-wharf.html');
    const output = id => page.locator('#wh-' + id).textContent();
    const fill = async (name, value) => {
      const field = page.locator('#wh-form [name=' + name + ']');
      await field.evaluate(e=>e.closest('details').open=true);
      await field.fill(value);
    };
    for (const width of [320, 390, 960, 1440]) {
      await page.setViewportSize({width, height: 940});
      await page.evaluate(() => document.fonts.ready);
      await page.goto(base + 'queens-wharf.html');
      const links = await page.locator('.wh-contents a').evaluateAll(a=>a.map(l=>l.href));
      assert.equal(new Set(links).size, 10);
      assert.equal(links[0], base + 'queens-wharf-trust.html');
      assert.match(await page.locator('.wh-cover .wh-lead').innerText(), /Queens-Land!/);
      for (const [idx,path] of [base + 'queens-wharf.html', ...links].entries()) {
        assert.equal(page.url(),path);
        await page.locator('.wh-spread figure img').evaluate(i=>i.decode());
        await page.evaluate(()=>document.fonts.ready);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth),false,width + ' ' + path);
        assert.ok(await page.getByText(/All imagery on this site is GenAI/).count());
        if (idx === 1) {
          const copy = page.locator('.wh-copy');
          assert.match(await copy.innerText(), /A\$260 million/);
          assert.ok(await copy.locator('a[href*="judgments.fedcourt.gov.au"]').isVisible());
          assert.ok(await copy.locator('a[href*="#transparency"]').isVisible());
          for (const summary of await copy.locator('summary').all()) {
            await summary.click();
            assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth > innerWidth), false);
            await summary.click();
          }
          await page.evaluate(()=>window.scrollTo(0,0));
        }
        if (idx) {
          await page.locator('.wh-toolbar summary').click();
          assert.equal(await page.locator('.wh-contents a[aria-current]').count(),1);
          await page.locator('.wh-toolbar summary').click();
        }
        if ((width===390 || width===1440) && [0,1,2,3,5,7,10].includes(idx))
          await page.screenshot({path:'work/wharf-'+idx+'-'+width+'.png'});
        await page.locator('.wh-next').click();
      }
      assert.equal(page.url(),base+'queens-wharf.html');
    }
    for (const [slug,section,question] of [
      ['acquisition','casino',/main gaming floor and private gaming rooms/],
      ['cbd','gambling',/women across Australia/]
    ]) {
      await page.goto(base+'queens-wharf-'+slug+'.html#'+section);
      const detail = page.locator('details:has(#'+section+')');
      await page.waitForSelector('#'+section, {state:'visible',timeout:4000});
      assert.match(await detail.innerText(), question);
    }
    for (const [hash,slug] of [['trust','trust'],['ownership','buildings'],['deal','history'],['network-capital','capital'],['model','model']]) {
      await page.goto(base+'queens-wharf.html#'+hash,{waitUntil:'commit'});
      await page.waitForURL(base+'queens-wharf-'+slug+'.html');
    }
    const preset = key => page.locator('[data-case=' + key + ']').click();
    assert.equal(await output('uses'), 'A$2,500.0m');
    assert.equal(await output('unfunded'), 'A$2,500.0m');
    assert.equal(await output('status'), 'Targets balance');
    assert.equal(await output('votes'), '51.11%');
    assert.equal(await output('service'), 'A$23.6m');
    assert.equal(await output('yield'), '1.66%');
    assert.equal(await output('capacity'), 'A$430.8m');
    assert.equal(await output('extra'), 'A$97.6m');
    await preset('zero');
    assert.equal(await output('capacity'), 'A$0.0m');
    assert.match(await output('status'), /250.0m target gap/);
    assert.match(await output('note'), /65.0m annual cash deficit/);
    await preset('cash');
    assert.equal(await output('ratio'), 'No loan');
    assert.equal(await output('votes'), '46.00%');
    await preset('high');
    assert.match(await output('status'), /646.[34]m target gap/);
    await preset('half');
    assert.equal(await output('yield'), '3.84%');
    await preset('full');
    assert.equal(await output('yield'), '6.02%');
    assert.equal(await output('capacity'), 'A$430.8m');
    await fill('uplift', '101');
    assert.match(await output('status'), /Share of/);
    assert.ok(await page.locator('#wh-output').isHidden());
    assert.ok(await page.locator('#wh-export').isDisabled());
    await fill('uplift', '0');
    await fill('rate', '0');
    assert.equal(await output('service'), 'A$12.5m');
    await fill('term', '0');
    assert.match(await output('status'), /whole years/);
    await page.locator('#wh-form [type=reset]').click();
    assert.equal(await output('service'), 'A$23.6m');
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#wh-export').click()]);
    const csv = fs.readFileSync(await file.path(), 'utf8');
    assert.match(csv, /"Annual loan payment","23.598231"/);
    assert.match(csv, /"Documented commitments","0.000000"/);
    assert.doesNotMatch(csv, /undefined|NaN/);
    assert.deepEqual(errors, []);
    console.log('PASS: Queen’s Wharf links, four viewport widths, six cases, repayments, validation, reset and CSV');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
