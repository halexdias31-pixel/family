/* @family. — tools/checks/first-bytes.js THE FIRST SCREEN'S BYTES, UNDER A BUDGET (owner, 9 Dec: the home-screen app hung on his iPhone,
   loading 6.6 MB of library index and books before anyone asked for Learn). The guest's page (tools/lib/site-browser.js): from the open
   until the home has settled and three more seconds of reading, every file of the site it fetched (the page, the first bundle, the
   stylesheet, and each address it asked) is summed as gzip sends it; over BUDGET_KB fails. The backend's answer is the viewer's own data
   and is said, not counted. The library comes only when a path asks for it (js/learn.js learnWant_). Planted: the library asked at every
   paint, as before. tools/live-check.js measures the same on the live site. because: should.now (fetched when a person needs it) */
'use strict';
const { spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const ROOT = path.join(__dirname, '..', '..');
const BUDGET_KB = 300;
const PLANTS = { boot: t => t.replace('if (!asking) learnSeed_();', 'if (!asking) { learnLoad_(); learnSeed_(); }') };
const gz = f => { try { return zlib.gzipSync(fs.readFileSync(path.join(ROOT, f))).length; } catch (e) { return 0; } };
/* THE SITE'S OWN FILES A PAGE ASKED (site-browser `seen`), by their path in the repository (tools/checks/learn-tap.js too). */
const served = seen => seen.map(s => new URL(s.url)).filter(u => /^(localhost|127\.0\.0\.1)$/.test(u.hostname)).map(u => decodeURIComponent(u.pathname).replace(/^\/(plain\/)?/, ''));
async function page(plant) {
  const SB = require('../lib/site-browser.js'), seen = [];
  const pg = await SB.open({ as: 'none', lazy: false, js: PLANTS[plant], seen, ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do="filter"]'), timeout: 90000, settle: 3000 });
  const first = await pg.evaluate(() => [].concat((window.FIRST || []).map(f => f + '.js'), [window.BUNDLE ? 'style.min.css' : 'style.css']));
  await pg.close(); SB.closeAll && SB.closeAll();
  const files = ['index.html'].concat(first).concat(served(seen));
  const by = [...new Set(files)].map(f => [f, gz(f)]), sum = by.reduce((n, [, b]) => n + b, 0);
  return { kb: Math.round(sum / 1024), by: by.sort((a, b) => b[1] - a[1]).slice(0, 6).map(([f, b]) => f + ' ' + Math.round(b / 1024) + ' KB') };
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant ? plant.p : '' }), encoding: 'utf8', timeout: 170000 });
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!plant) console.log('first-bytes: the guest home fetched ' + o.kb + ' KB (gzip) of the site before it was read: ' + o.by.join(', '));
  return o.kb > BUDGET_KB ? ['the guest home fetched ' + o.kb + ' KB (gzip), over the ' + BUDGET_KB + ' KB budget: ' + o.by.join(', ')] : [];
}
module.exports = {
  fail: 'the first screen fetches more than its budget', pass: 'the first screen fetches under ' + BUDGET_KB + ' KB; the library waits for a path',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the library asked at every paint, the home included', p: 'boot' }],
  BUDGET_KB, gz, served,
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('first-bytes: ' + x)); process.exit(f.length ? 1 : 0); }
