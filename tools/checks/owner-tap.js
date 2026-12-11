/* @family. — tools/checks/owner-tap.js A TAP, SIGNED IN AS THE OWNER, UNDER A BUDGET (owner, 11 Dec: the site was slow once the owner signed in;
   the test account was fine). The owner's payload as the backend builds it on an owner-shaped Ledger (tools/signed-in-cost.mjs: 4,000 answers,
   1,189 reading rows, 100 tasks), opened as the owner (tools/lib/site-browser.js); the Finder's first chips tapped and the slowest tap timed,
   and any backend call a tap made counted. Measured 11 Dec: ~10,000 ms a tap (every record listed every answer's key, per facet, per paint),
   ~1,700 ms once the keys were listed once per change (js/learn.js triedKeys_). Over BUDGET_MS, or any call, fails.
   Planted: the keys listed afresh at every ask, as before. because: should.now */
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const BUDGET_MS = 4000;
const PLANTS = { keys: t => t.replace('const triedKeys_ = () => (TRIED_K_[0] === TRIED_V_ ?', 'const triedKeys_ = () => (false ?') };
async function page(plant, file) {
  const SB = require('../lib/site-browser.js'), own = JSON.parse(fs.readFileSync(file, 'utf8')), calls = [];
  const pg = await SB.open({ as: 'admin', payload: JSON.stringify(Object.assign(JSON.parse(SB.PAYLOAD()), own)), js: PLANTS[plant],
    answer: q => { calls.push(q.action + ':' + (q.item || '') + ':' + (q.door || '')); return (own.asks && q.action === 'item' && own.asks[q.item + ':' + q.door]) || null; },
    ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do]'), timeout: 90000, settle: 1500 });
  const c0 = calls.length, taps = [];
  for (let round = 0; round < 2 && !(plant && taps.some(x => x[1] > BUDGET_MS)); round++) {
    const labels = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-do]')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 3));
    for (const t of labels) {
      const ms = await pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(e => e.textContent.trim() === t); if (!b) return -1; const s = performance.now(); b.click(); return Math.round(performance.now() - s); }, t);
      taps.push([t, ms]); if (plant && ms > BUDGET_MS) break; await pg.waitForTimeout(200); await pg.evaluate(() => history.back()); await pg.waitForTimeout(200);
    }
  }
  const after = calls.slice(c0); await pg.close(); SB.closeAll && SB.closeAll();
  return { worst: Math.max(...taps.map(x => x[1])), taps, calls: after };
}
function faults(plant) {
  const file = path.join(os.tmpdir(), 'owner-tap-' + process.pid + '.json');
  const d = spawnSync(process.execPath, [path.join(__dirname, '..', 'signed-in-cost.mjs')], { env: Object.assign({}, process.env, { SIGNED_COST_DUMP: file }), encoding: 'utf8', timeout: 60000 });
  if (!fs.existsSync(file)) return ['the owner-shaped payload was not made: ' + String(d.stderr || d.stdout).slice(0, 300)];
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant ? plant.p : '', file }), encoding: 'utf8', timeout: 170000 });
  try { fs.unlinkSync(file); } catch (e) {}
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!plant) console.log('owner-tap: slowest tap ' + o.worst + ' ms (' + o.taps.map(x => x.join(' ')).join(', ') + '); backend calls on taps: ' + o.calls.length);
  return (o.worst > BUDGET_MS ? ['a tap signed in as the owner took ' + o.worst + ' ms, over the ' + BUDGET_MS + ' ms budget'] : [])
    .concat(o.calls.length ? ['taps signed in as the owner called the backend: ' + o.calls.join(', ')] : []);
}
module.exports = {
  fail: 'a tap signed in as the owner is slow', pass: 'a tap signed in as the owner takes under ' + BUDGET_MS + ' ms and calls nothing',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the answers\' keys listed afresh at every ask', p: 'keys' }],
  BUDGET_MS,
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const i = JSON.parse(s); page(i.plant, i.file).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('owner-tap: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('owner-tap: a planted break was not caught');
  console.log('owner-tap: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
