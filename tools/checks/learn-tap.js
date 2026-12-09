/* @family. — tools/checks/learn-tap.js THE FIRST TAP ON LEARN, UNDER A BUDGET (owner, 9 Dec: the first tap on Learn took ~10 s on an iPhone 13,
   CPU slowed 4x: 230 KB of the library's cards and books fetched, then ~8,500 records counted). The guest's page (tools/lib/site-browser.js):
   from the open, through Guest, until Learn's next choices are drawn with nothing in flight, every file of the library it fetched (data/q/) is
   summed as gzip sends it; over BUDGET_KB fails. Learn's first steps are files of their own (tools/learn-paths.js, js/learn.js
   learnPathView_), about 1 KB each; measured 9 Dec: 1 KB, where the library was 230 KB. Planted: the library asked at Learn, as before.
   because: should.now (fetched when a person needs it, and only that) */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..', '..');
const BUDGET_KB = 20;
const PLANTS = { lib: t => t.replace('const pv = asking || door ? null : learnPathView_()', 'const pv = null') };
const gz = f => { try { return zlib.gzipSync(fs.readFileSync(path.join(ROOT, f))).length; } catch (e) { return 0; } };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), seen = [];
  const pg = await SB.open({ as: 'none', js: PLANTS[plant], seen, ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do="sign-guest"]'), timeout: 90000, settle: 500 });
  const tap = t => pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(e => e.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
  await tap('Guest'); await pg.waitForTimeout(300); await tap('Learn');
  await pg.waitForFunction(() => STORE.flying === 0 && [...document.querySelectorAll('#s-stuff [data-do="filter"]')].some(e => e.dataset.f !== 'kindLabel'), null, { timeout: 120000 });
  await pg.close(); SB.closeAll && SB.closeAll();
  const files = [...new Set(seen.map(s => new URL(s.url)).filter(u => /^(localhost|127\.0\.0\.1)$/.test(u.hostname)).map(u => decodeURIComponent(u.pathname).replace(/^\/(plain\/)?/, '')).filter(f => /^data\/q\//.test(f)))];
  const by = files.map(f => [f, gz(f)]), sum = by.reduce((n, [, b]) => n + b, 0);
  return { kb: Math.round(sum / 1024 * 10) / 10, by: by.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([f, b]) => f + ' ' + Math.round(b / 1024) + ' KB') };
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant ? plant.p : '' }), encoding: 'utf8', timeout: 170000 });
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!plant) console.log('learn-tap: Guest, then Learn, fetched ' + o.kb + ' KB (gzip) of the library: ' + (o.by.join(', ') || 'nothing'));
  return o.kb > BUDGET_KB ? ['the first tap on Learn fetched ' + o.kb + ' KB (gzip) of the library, over the ' + BUDGET_KB + ' KB budget: ' + o.by.join(', ')] : [];
}
module.exports = {
  fail: 'the first tap on Learn fetches more than its budget', pass: 'the first tap on Learn fetches under ' + BUDGET_KB + ' KB: its own file, not the library',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the library asked at Learn, as before', p: 'lib' }],
  BUDGET_KB,
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('learn-tap: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('learn-tap: a planted break was not caught');
  console.log('learn-tap: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
