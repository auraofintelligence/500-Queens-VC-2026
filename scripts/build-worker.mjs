import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const read = path => readFileSync(path, 'utf8').replaceAll('\r\n', '\n');

// Ship exactly the published calculator and its defaults, without the browser UI.
const js = read('assets/wharf.js');
const html = read('queens-wharf-model.html');
const defaults = Object.fromEntries([...html.matchAll(/<input type="number" name="(\w+)"[^>]* value="([0-9.]+)"/g)].map(([, key, n]) => [key, Number(n)]));
const names = Object.fromEntries([...html.matchAll(/<button [^>]*data-case="(\w+)"[^>]*>([^<]+)<\/button>/g)].map(([, key, title]) => [key, title]));
assert.equal(Object.keys(defaults).length, 16);
assert.equal(Object.keys(names).length, 6);
const formulas = js.match(/function calculate\(p\) \{[\s\S]*?\n  \}/)?.[0];
const scenarios = js.match(/const cases = \{[\s\S]*?\n  \};/)?.[0];
assert.ok(formulas && scenarios, 'Published model changed. Review the Worker adapter.');
const tourOriginals={};
for(const file of readdirSync('.').filter(f=>/^queens-wharf(-[a-z]+)?\.html$/.test(f))){
  const match=read(file).match(/<h1>([^<]+)<\/h1><p class="wh-lead">([^<]+)<\/p>/);
  assert.ok(match,'Review editor targets for '+file);
  const decode=t=>t.replaceAll('&amp;','&').replaceAll('&quot;','"').replaceAll('&#39;',"'");
  tourOriginals[file]={title:decode(match[1]),body:decode(match[2])};
}
assert.equal(Object.keys(tourOriginals).length,11);
const source = [
  'const tourOriginals = '+JSON.stringify(tourOriginals)+';',
  'const defaults = ' + JSON.stringify(defaults) + ';',
  'const names = ' + JSON.stringify(names) + ';',
  scenarios, formulas, read('worker/administration.mjs'), read('worker/participants.mjs'), read('worker/index.mjs')
].join('\n');
mkdirSync('work', {recursive:true});
writeFileSync('work/500-queens.mjs', source);
