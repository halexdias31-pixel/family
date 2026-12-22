/* @family. — tools/checks/owner-tap.js A TAP, SIGNED IN AS THE OWNER, UNDER A BUDGET (owner, 11 Dec: the site was slow once the owner signed in;
   the test account was fine). The owner's payload as the backend builds it on an owner-shaped Ledger (tools/signed-in-cost.mjs: 4,000 answers,
   1,189 reading rows, 100 tasks), opened as the owner (tools/lib/site-browser.js); the Finder's first chips tapped and the slowest tap timed,
   and any backend call a tap made counted. Measured 11 Dec: ~10,000 ms a tap (every record listed every answer's key, per facet, per paint),
   ~1,700 ms once the keys were listed once per change (js/learn.js triedKeys_), ~1,000 ms once tickDetail_ was kept once a record a paint. Over the counted work, or any call, fails (no clock: tools/checks/owner-tap.js COUNT).
   Planted: the keys listed afresh at every ask, as before. because: should.now */
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
/* TIME IS NOISY (CI runs many checks at once: a 1,000 ms tap here was 5,000 ms there; owner-tap flaked on #2395 and #2399), so the check is on
   WORK alone, counted in the page from the tap until the page settles (14 Dec: counted only inside click(), a tap whose paint came a moment later counted 0, so the planted break was caught or not by timing): the answers' keys listed (KEYS_MAX a tap) and tickDetail_'s occurrences worked out
   (FACET_MAX a tap; planted, 70,528). The slowest tap's time is said, never judged (BUDGET_MS is the figure the owner was promised). */
const BUDGET_MS = 15000, KEYS_MAX = 3, FACET_MAX = 1500, HANG_MS = 30000; /* measured 11 Dec: 8,812 (a tap paints more than once); 15 Dec: 768 once a listed copy keeps its row (learn.js listRowOf_) */
const COUNT = t => t.replace('(TRIED_K_ = [TRIED_V_, Object.keys(LEARN.tried)])', '(window.KEYS_N_ = (window.KEYS_N_ || 0) + 1, TRIED_K_ = [TRIED_V_, Object.keys(LEARN.tried)])')
  .replace('function tickDetailNow_(x) {', 'function tickDetailNow_(x) { window.DETAIL_N_ = (window.DETAIL_N_ || 0) + 1;');
const PLANTS = { keys: t => COUNT(t).replace('const triedKeys_ = () => (TRIED_K_[0] === TRIED_V_ ?', 'const triedKeys_ = () => (false ?'),
  facet: t => COUNT(t).replace('if (o && o.k === k) return o.v; const v = tickDetailNow_(x);', 'const v = tickDetailNow_(x);').replace('return name in m.by ? m.by[name] : (m.by[name] = F(x)); };', 'return F(x); };') }; /* and not kept once a record by its parts' one ask (shell.js fnParts_) */
async function page(plant, file) {
  const SB = require('../lib/site-browser.js'), own = JSON.parse(fs.readFileSync(file, 'utf8')), calls = [];
  const pg = await SB.open({ as: 'admin', payload: JSON.stringify(Object.assign(JSON.parse(SB.PAYLOAD()), own)), js: PLANTS[plant] || COUNT,
    answer: q => { calls.push(q.action + ':' + (q.what || '') + ':' + (q.door || '')); return (own.asks && q.action === 'task' && own.asks[q.what + ':' + q.door]) || null; },
    ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do]'), timeout: 90000, settle: 1500 });
  const c0 = calls.length, taps = [];
  for (let round = 0; round < 2 && !(plant && taps.some(x => x[2] > KEYS_MAX || x[3] > FACET_MAX)); round++) {
    const labels = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff [data-do]')].map(e => e.textContent.trim()).filter(Boolean).slice(0, 3));
    for (const t of labels) {
      const m0 = await pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(e => e.textContent.trim() === t); if (!b) return null; window.KEYS_N_ = 0; window.DETAIL_N_ = 0; const s = performance.now(); b.click(); return Math.round(performance.now() - s); }, t);
      if (m0 == null) continue;
      await SB.settled(pg, { timeout: 60000 }).catch(() => {});
      const m = [m0].concat(await pg.evaluate(() => [window.KEYS_N_, window.DETAIL_N_])); taps.push([t].concat(m)); if (plant && (m[1] > KEYS_MAX || m[2] > FACET_MAX)) break; await pg.waitForTimeout(200); await pg.evaluate(() => history.back()); await pg.waitForTimeout(200);
    }
  }
  /* A PERSON WHO PAUSED (said, never judged): each tap again from the home screen once the next taps are worked out ahead (js/shell.js NEXT_WARM_IDLE_) */
  const paused = [];
  if (!plant) for (const t of (taps.slice(0, 3).map(x => x[0]))) {
    await pg.evaluate(() => { STUFF.base = []; paint(); }); await SB.settled(pg, { timeout: 60000 }).catch(() => {});
    await pg.waitForFunction(() => typeof NEXT_WARM_IDLE_ !== 'undefined' && NEXT_WARM_IDLE_ === true, null, { timeout: 20000 }).catch(() => {});
    const ms = await pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(e => e.textContent.trim() === t); if (!b) return null; const s = performance.now(); b.click(); return Math.round(performance.now() - s); }, t);
    if (ms != null) paused.push([t, ms]); }
  const after = calls.slice(c0); await pg.close(); SB.closeAll && SB.closeAll();
  const most = i => Math.max(0, ...taps.map(x => x[i]));
  return { worst: most(1), keys: most(2), facet: most(3), taps, paused, calls: after };
}
function faults(plant) {
  const file = path.join(os.tmpdir(), 'owner-tap-' + process.pid + '.json');
  const d = spawnSync(process.execPath, [path.join(__dirname, '..', 'signed-in-cost.mjs')], { env: Object.assign({}, process.env, { SIGNED_COST_DUMP: file }), encoding: 'utf8', timeout: 60000 });
  if (!fs.existsSync(file)) return ['the owner-shaped payload was not made: ' + String(d.stderr || d.stdout).slice(0, 300)];
  /* A PLANTED PAGE THAT CANNOT FINISH IS CAUGHT SOONER (15 Dec: the keys break listed every key at every ask, so the page never settled and held
     the runner for the whole 170 s, every run): a break's page has HANG_MS, a clean one still 170 s. A page that answers nothing is a fault. */
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant ? plant.p : '', file }), encoding: 'utf8', timeout: plant ? HANG_MS : 170000 });
  try { fs.unlinkSync(file); } catch (e) {}
  let o; try { o = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  if (!plant) console.log('owner-tap: slowest tap ' + o.worst + ' ms, keys listed ' + o.keys + ', tickDetail_ worked ' + o.facet + ' (tap ms/keys/facets: ' + o.taps.map(x => x.join(' ')).join(', ') + '); after a pause (the next taps worked out ahead): ' + (o.paused || []).map(x => x.join(' ') + ' ms').join(', ') + '; backend calls on taps: ' + o.calls.length);
  return (o.keys > KEYS_MAX ? ['a tap as the owner listed the answers\' keys ' + o.keys + ' times, over ' + KEYS_MAX] : [])
    .concat(o.facet > FACET_MAX ? ['a tap as the owner worked tickDetail_ out ' + o.facet + ' times, over ' + FACET_MAX] : [])
    .concat(o.calls.length ? ['taps signed in as the owner called the backend: ' + o.calls.join(', ')] : []);
}
module.exports = {
  fail: 'a tap signed in as the owner does too much work or calls the backend', pass: 'a tap signed in as the owner stays within its counted work (keys listed, tickDetail_ worked) and calls nothing',
  run: (text, tracked, plant) => faults(plant),
  /* ONE BREAK HERE, THE OTHER ITS OWN RULE (15 Dec: one rule ran 188 s on one worker): owner-tap-keys.js holds the keys break, so the shard
     dealer spreads them; `faults` and `KEYS_BREAK` are shared. */
  breaks: [{ what: 'tickDetail_ worked out at every ask', p: 'facet' }],
  KEYS_BREAK: { what: 'the answers\' keys listed afresh at every ask', p: 'keys' }, faults,
  BUDGET_MS,
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const i = JSON.parse(s); page(i.plant, i.file).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('owner-tap: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('owner-tap: a planted break was not caught');
  console.log('owner-tap: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
