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
      assert.ok(await page.locator('a[href^="queens-wharf.html"]').count(), path);
    }
    await page.goto(base + 'queens-wharf.html');
    const output = id => page.locator('#wh-' + id).textContent();
    const fill = (name, value) => page.locator('#wh-form [name=' + name + ']').fill(value);
    for (const width of [320, 390, 960, 1440]) {
      await page.setViewportSize({width, height: 940});
      await page.evaluate(() => document.fonts.ready);
      await page.locator('.hero-bg img').evaluate(i => i.decode());
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, String(width));
      assert.ok(await page.locator('.hero-bg img').evaluate(i => i.naturalWidth > 0));
      if (width === 390 || width === 1440) {
        await page.evaluate(() => scrollTo(0,0));
        await page.screenshot({path: 'work/wharf-' + width + '.png'});
        await page.locator('a[href="#model"]').first().click();
        await page.locator('.wh-grid').screenshot({path: 'work/model-' + width + '.png'});
      }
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
