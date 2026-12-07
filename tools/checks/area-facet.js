/* @family. — tools/checks/area-facet.js CATEGORY PREFIXES ARE A FACET (refactor 3e, 7 Dec): on a made-up page (tools/lib/site-browser.js) with
   the anonymised owner Docket (tools/fixtures/owner-docket.js), the cards of "Car: …", "Tool: …", "Money: …", "Home: …" and "Site: …" each
   carry the area pill (dkArea) of their prefix, read from the title (js/shared-time.js taskArea_), and no other card carries one. Planted: no
   area read. The page runs in a child process (the runner is synchronous). because: should.once+word:derive */
'use strict';
const { spawnSync } = require('child_process');
async function page(plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/owner-docket.js'), cell = F.CELL();
  const answer = q => (q.action === 'docketImport' ? { success: true, todo: JSON.stringify(cell), pools: F.POOLS } : null);
  const js = plant ? t => t.replace("const m = /^\\s*([A-Z][A-Za-z]{1,15}):\\s+\\S/.exec(", "const m = null && /x/.exec(") : undefined;
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Docket', answer, js, timeout: 60000 });
  await pg.waitForTimeout(1500);
  const got = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card')].map(c => ({
    title: ([...c.querySelectorAll(':scope > div > p')].find(p => !p.classList.contains('item') && !p.classList.contains('chips')) || {}).textContent || '',
    area: (c.querySelector('[data-f="dkArea"]') || {}).textContent || '' })));
  await pg.close(); SB.closeAll && SB.closeAll(); return got;
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: !!plant }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || '').slice(0, 300)]; }
  const out = [], seen = {};
  g.forEach(c => { const m = /^\s*([A-Z][A-Za-z]+):\s/.exec(c.title), want = m ? m[1] : '';
    if (want) seen[want] = 1;
    if (c.area.trim() !== want) out.push('"' + c.title.slice(0, 40) + '" has area "' + c.area + '", not "' + want + '"'); });
  ['Car', 'Tool', 'Money', 'Home', 'Site'].forEach(a => { if (!seen[a]) out.push('no card of the area ' + a + ' on the page'); });
  return out;
}
module.exports = { fail: 'a prefixed task does not carry its area facet', pass: 'each prefixed task carries its area pill, read from its title; no other card does',
  run: (t, tr, p) => faults(p && p.plant), breaks: [{ what: 'no area read', plant: true }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { page(JSON.parse(s).plant).then(t => { process.stdout.write(JSON.stringify(t)); process.exit(0); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('area-facet: ' + x)); console.log('area-facet: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
