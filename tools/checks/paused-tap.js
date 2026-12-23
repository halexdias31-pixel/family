/* @family. — tools/checks/paused-tap.js A PAUSED PERSON'S TAP IS QUICK (owner, 22 Dec: taps feeling fast matter most): on the owner-shaped page
   (tools/signed-in-cost.mjs), from the home screen, once the next taps are worked out ahead (js/shell.js NEXT_WARM_IDLE_), "Does not matter"
   and the Task shelf are tapped; after one round to settle, the median of three more rounds of each is under LIMIT_MS on the local build. The cold
   tap's time is said by owner-tap. Planted: no warming of a screen holding the person's own tasks (the 22 Dec bug: ~0.5 s); the warmed choices
   of one list thrown away by the other (the sign-in card's). because: persons */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
/* THE LIMIT IS THE LOCAL BUILD'S (owner: under 100 ms there); a slower machine (CI, several checks at once) is measured by one fixed piece of the
   page's own work (stepOrder_ and every step's said form, BENCH_N times), against what it takes on the machine the limit was set on (BENCH_MS),
   and the limit scaled by it, never below 100 ms */
const BENCH_N = 4000, BENCH_MS = 55, LOADED = 1.2, LOADED_ROOM = 1.5; /* measured 22 Dec on the build machine (55, 55 ms) */
const LIMIT_MS = 100, PAGE_MS = 170000, TAPS = [{ w: 'doesnt-matter' }, 'Task']; /* Does not matter by its word (words.json), and the Task shelf */
const PLANTS = { warm: t => t.replace('NEXT_WARM_NOT_ = false;\n', 'NEXT_WARM_NOT_ = tasks.some(tickListed_);\n'),
  lists: t => t.replace("was = lib && (fits(NEXT_STEPS_LIB_.get(path)) ? NEXT_STEPS_LIB_.get(path) : fits(alt) ? alt : null);", "was = lib && (fits(NEXT_STEPS_LIB_.get(path)) ? NEXT_STEPS_LIB_.get(path) : null);") };
async function page(plant, file) {
  const SB = require('../lib/site-browser.js'), own = JSON.parse(fs.readFileSync(file, 'utf8'));
  const pg = await SB.open({ as: 'admin', payload: JSON.stringify(Object.assign(JSON.parse(SB.PAYLOAD()), own)), answer: () => null, js: plant ? PLANTS[plant] : undefined,
    ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do]'), timeout: 90000, settle: 1500 });
  const names = await pg.evaluate(T => T.map(t => (typeof t === 'string' ? t : sayRaw_(t))), TAPS), got = {};
  const bench = await pg.evaluate(N => { const s = performance.now(); for (let i = 0; i < N; i++) JSON.stringify(TASK_KINDS.steps); return performance.now() - s; }, BENCH_N); names.forEach(t => { got[t] = []; });
  for (let r = 0; r < 4 && !(plant && r > 1 && names.every(t => got[t].some(ms => ms > 300))); r++) for (const t of names) { /* a planted page stops once its taps are plainly slow */
    /* nothing kept from an earlier tap: only what the pause worked out ahead may answer this one */
    await pg.evaluate(() => { NEXT_STEPS_LIB_.clear(); NEXT_STEPS_BY_N_.clear(); NEXT_ENDS_.clear(); KEPT_LIB_.clear(); STUFF.base = []; paint(); }); await SB.settled(pg, { timeout: 30000 }).catch(() => {});
    await pg.waitForFunction(() => NEXT_WARM_IDLE_ === true, null, { timeout: 8000 }).catch(() => {});
    const ms = await pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(e => e.textContent.trim() === t); if (!b) return null; const s = performance.now(); b.click(); return performance.now() - s; }, t);
    if (r >= 1 && ms != null) got[t].push(Math.round(ms)); }
  await pg.close(); SB.closeAll && SB.closeAll(); return { got, bench };
}
const median = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[s.length >> 1] : Infinity; };
function faults(plant) {
  const file = path.join(os.tmpdir(), 'paused-tap-' + process.pid + '.json');
  const d = require('child_process').spawnSync(process.execPath, [path.join(__dirname, '..', 'signed-in-cost.mjs')], { env: Object.assign({}, process.env, { SIGNED_COST_DUMP: file }), encoding: 'utf8', timeout: 60000 });
  if (!fs.existsSync(file)) return ['the owner-shaped payload was not made: ' + String(d.stderr || d.stdout).slice(0, 300)];
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '', file }), encoding: 'utf8', timeout: PAGE_MS });
  try { fs.unlinkSync(file); } catch (e) { /* gone */ }
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const f = Math.max(1, (s.bench || 0) / BENCH_MS), g = s.got || {}, limit = Math.round(LIMIT_MS * f * (f > LOADED ? LOADED_ROOM : 1)); /* a loaded machine (several checks at once) varies more than one fixed piece of work shows: room for it there, never on a quiet one */
  if (!plant) console.log('paused-tap: ' + Object.keys(g).map(t => t + ' ' + (g[t] || []).join('/') + ' ms').join(', ') + ' (limit ' + limit + ' ms; the fixed work took ' + Math.round(s.bench) + ' ms here, ' + BENCH_MS + ' where 100 ms was set)');
  return Object.keys(g).filter(t => median(g[t] || []) > limit).map(t => 'a paused owner\'s "' + t + '" tap took ' + median(g[t] || []) + ' ms (median), over ' + limit + ' ms');
}
module.exports = { fail: 'a paused owner\'s tap is slow', pass: 'a paused owner\'s taps are under ' + LIMIT_MS + ' ms (scaled on a slower machine)', run: (t, tr, p) => faults(p),
  breaks: [{ what: 'no warming beside the person\'s own tasks', kind: 'warm' }, { what: 'one list\'s warmed choices thrown away by the other', kind: 'lists' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const o = JSON.parse(s); page(o.plant, o.file).then(v => { process.stdout.write(JSON.stringify(v), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('paused-tap: ' + x)); console.log('paused-tap: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
