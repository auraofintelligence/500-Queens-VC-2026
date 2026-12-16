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
        await page.locator('a[href="#model"]').click();
        await page.locator('.wh-grid').screenshot({path: 'work/model-' + width + '.png'});
      }
    }
    assert.equal(await output('service'), 'A$78.0m');
    assert.equal(await output('target'), 'A$101.4m');
    assert.equal(await output('capacity'), 'A$287.2m');
    assert.match(await output('stress'), /112.8m short/);
    await fill('future', '80');
    assert.match(await output('later'), /1.0m above/);
    assert.match(await output('status'), /79.0m short/);
    await page.locator('[name=term]').selectOption('20');
    assert.equal(await output('service'), 'A$113.3m');
    await fill('occupancy', '101');
    assert.match(await output('status'), /Occupancy/);
    assert.ok(await page.locator('#wh-output').isHidden());
    assert.ok(await page.locator('#wh-export').isDisabled());
    await fill('occupancy', '0');
    await fill('costs', '40');
    assert.equal(await output('capacity'), 'A$0.0m');
    await page.locator('#wh-form [type=reset]').click();
    await page.waitForFunction(() => document.getElementById('wh-target').textContent === 'A$101.4m');
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#wh-export').click()]);
    const csv = fs.readFileSync(await file.path(), 'utf8');
    assert.match(csv, /"Day one","22.401688","78.000000","101.400000"/);
    assert.match(csv, /"Rate \+2 points"/);
    assert.deepEqual(errors, []);
    console.log('PASS: Queen’s Wharf links, four viewport widths, loan terms, scenarios, validation, reset and CSV');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
