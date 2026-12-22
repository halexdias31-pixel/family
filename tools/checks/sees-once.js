/* @family. — tools/checks/sees-once.js WHO SEES A DETAIL, KEPT FOR A PAINT, NEVER STALE (js/access.js sees_): on the guest's page, a made-up
   task with a price and a viewer named on it: the kept answer is what sees_ works out afresh (seesNow_); the task's person changed and the data
   marked changed (stuffDirty_, as every save does), the answer is the new one, for the same record in the same paint; another viewer is asked
   afresh. Planted: the data version left out of the keeping; the viewer left out. because: should.true */
'use strict';
const PAGE_MS = 90000;
const PLANTS = { version: t => t.replace('m.v !== v || m.p !== p || m.u !== u', 'm.p !== p || m.u !== u'), viewer: t => t.replace('m.v !== v || m.p !== p || m.u !== u', 'm.v !== v || m.p !== p') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&_guest=1', ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  const r = await pg.evaluate(() => { const one = { personId: 'P-ONE', id: 'P-ONE', handle: 'one' }, two = { personId: 'P-TWO', id: 'P-TWO', handle: 'two' }, x = { kind: 'task', id: 'T-1', title: 'A lesson', person_id: 'P-ONE', price: 12 };
    const o = { first: sees_(x, 'price', one), firstNow: seesNow_(x, 'price', one) };
    x.person_id = 'P-TWO'; stuffDirty_(); o.edited = sees_(x, 'price', one); o.editedNow = seesNow_(x, 'price', one);
    o.other = sees_(x, 'price', two); o.otherNow = seesNow_(x, 'price', two); return o; }); /* the other viewer right after: what one was told is not theirs */
  SB.closeAll && SB.closeAll(); return r;
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '' }), encoding: 'utf8', timeout: PAGE_MS });
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  if (s.first !== s.firstNow) out.push('the kept answer is not the one worked out afresh');
  if (s.first === s.edited && s.firstNow !== s.editedNow) out.push('the task\'s person changed, yet the kept answer is the old one');
  if (s.firstNow === s.editedNow) out.push('the edit did not change who sees the price (the check proves nothing)');
  if (s.other !== s.otherNow) out.push('another viewer got the first viewer\'s answer');
  return out;
}
module.exports = { fail: 'who sees a detail is kept stale', pass: 'who sees a detail: kept a paint, asked again on new data or another viewer',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the data version left out of the keeping', kind: 'version' }, { what: 'the viewer left out', kind: 'viewer' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('sees-once: ' + x)); console.log('sees-once: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
