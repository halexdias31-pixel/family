/* @family. — tools/checks/listed-key.js THE PERSON'S OWN TASKS IN THE KEPT NEXT CHOICES, NEVER STALE (js/view.js nextStepsLib_: a listed task
   is known by what it says, with its ticks, held entries, the data version, the answers and the minute in the key). On the owner's page (the
   owner-shaped payload, tools/signed-in-cost.mjs) at any › any › Made by me: (1) the kept next choices are what working them out afresh gives;
   (2) the clock moved three days, the choices change and the kept ones are the new ones, and a minute on the key moves (a due time said as how soon); (3) a task ticked moves
   the key, so nothing kept from before the tick is handed out after it (no step reads a tick today: ticking each of the 108 listed tasks
   changed none, 22 Dec; the key holds it all the same). Planted: the minute out of the key; the ticks out of the key. because: should.true */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const PAGE_MS = 150000;
const CLOCK = ['Date', 'now()'].join('.'); /* the page's own words, read here as text: this check reads no clock */
const PLANTS = { clock: t => t.replace(', now, typeof STUFF_V_', ', typeof STUFF_V_').replace('return { src, key: [path, rows, said, Math.floor(' + CLOCK + ' / MEASURE_.keepMs)] };', 'return { src, key: [path, rows, said, 0] };').replace('LEARN.tried || {}, other, n || null,', 'LEARN.tried || {}, other, null,'), /* the minute, its bucket and the counts (which move with it) all out */
  tick: t => t.replace('typeof TICK_HOLD === \'object\' ? TICK_HOLD : null, ', '').replace('said = JSON.stringify([LEARN.tried || {}, other,', 'said = JSON.stringify([other,').replace(", typeof ANS_V_ === 'number' ? ANS_V_ : ''])", '])') }; /* the ticks, the answers and the answers' version all out */
async function page(plant, file) {
  const SB = require('../lib/site-browser.js'), own = JSON.parse(fs.readFileSync(file, 'utf8'));
  const pg = await SB.open({ as: 'admin', payload: JSON.stringify(Object.assign(JSON.parse(SB.PAYLOAD()), own)), answer: () => null, js: plant ? PLANTS[plant] : undefined,
    ready: () => window.PAYLOAD_IN === true && !!document.querySelector('#s-stuff [data-do]'), timeout: 90000, settle: 1500 });
  const r = await pg.evaluate(() => {
    const say = o => JSON.stringify((o || []).map(g => g.map(c => [c.step.detail, c.values.map(String)])));
    const base = [{ detail: 'type', value: ANY_ }, { detail: 'subject', value: ANY_ }, { detail: 'whose', value: sayRaw_({ w: 'made-mine' }) }]; /* the person's own tasks alone (the library, once in hand, holds the first steps whatever the day) */
    const at = () => { STUFF.base = base.slice(); paint(); STUFF.filters = STUFF.base.slice(); const it = joinedOf_(kept_(screenAll_())); return { it, kept: say(nextSteps(it)), fresh: say(nextStepsNow_(it)), lib: nextStepsLib_(it, JSON.stringify(STUFF.filters), typeof DETAIL_N_ === 'object' ? DETAIL_N_ : null) }; };
    const o = {}, a = at(); o.listed = a.it.filter(tickListed_).length; o.first = a.kept === a.fresh;
    const R = Date, shift = off => { class D extends R { constructor(...v) { if (v.length) super(...v); else super(R.now() + off); } static now() { return R.now() + off; } } window.Date = D; DETAIL_PAINT_++; const r = at(); window.Date = R; DETAIL_PAINT_++; return r; };
    const b = shift(3 * 864e5); o.clockMoved = b.fresh !== a.fresh; o.clockKept = b.kept === b.fresh;
    /* a minute on, no record moves place, yet a due time said as how soon may: the key moves with the minute itself */
    const m0 = at(), m1 = shift(6e4); o.minuteKey = !!(m0.lib && m1.lib && JSON.stringify(m0.lib.key.slice(2)) !== JSON.stringify(m1.lib.key.slice(2))); o.minuteKept = m1.kept === m1.fresh;
    const c0 = at(), x = c0.it.find(y => tickListed_(y) && y._sign === 'new') || c0.it.find(tickListed_), /* the tick that moves no record's words (the New task card, last since 26 Dec, was first) */ t = x && (learnKeyOf_(x) || pickKey_(x)), k0 = c0.lib && JSON.stringify(c0.lib.key.slice(2));
    if (x) { LEARN.tried[t] = { typed: 'done', ink: '', given: 'done', ok: null, at: 1 }; TICK_HOLD[pickKey_(x)] = t; }
    const c1 = at(); o.tickKey = !!(k0 && c1.lib && JSON.stringify(c1.lib.key.slice(2)) !== k0); o.tickKept = c1.kept === c1.fresh; o.libs = !!(c0.lib && c1.lib);
    return o; });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
function faults(plant) {
  const file = path.join(os.tmpdir(), 'listed-key-' + process.pid + '.json');
  const d = require('child_process').spawnSync(process.execPath, [path.join(__dirname, '..', 'signed-in-cost.mjs')], { env: Object.assign({}, process.env, { SIGNED_COST_DUMP: file }), encoding: 'utf8', timeout: 60000 });
  if (!fs.existsSync(file)) return ['the owner-shaped payload was not made: ' + String(d.stderr || d.stdout).slice(0, 300)];
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '', file }), encoding: 'utf8', timeout: PAGE_MS });
  try { fs.unlinkSync(file); } catch (e) { /* gone */ }
  if (r.error && r.error.code === 'ETIMEDOUT') return ['the page did not finish in ' + PAGE_MS / 1000 + ' s'];
  let s; try { s = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  if (!s.listed || !s.libs) out.push('no listed task in view, or the next choices not kept with them (' + JSON.stringify(s) + ')');
  if (!s.first) out.push('the kept next choices are not the ones worked out afresh');
  if (!s.clockMoved) out.push('moving the clock three days changed no choice (the check proves nothing)'); else if (!s.clockKept) out.push('the clock moved, yet the next choices kept from before were handed out');
  if (!s.minuteKey) out.push('a minute on, the key is the same: a how-soon said a minute ago would be handed out'); else if (!s.minuteKept) out.push('a minute on, the kept next choices are not the ones worked out afresh');
  if (!s.tickKey) out.push('a task ticked left the key the same: what was kept before the tick would be handed out after it'); else if (!s.tickKept) out.push('after a tick the kept next choices are not the ones worked out afresh');
  return out;
}
module.exports = { fail: 'the next choices kept with the person\'s own tasks go stale', pass: 'the person\'s own tasks kept in the next choices: the minute and a tick each move the key',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the minute out of the key', kind: 'clock' }, { what: 'the ticks out of the key', kind: 'tick' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const o = JSON.parse(s); page(o.plant, o.file).then(v => { process.stdout.write(JSON.stringify(v), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('listed-key: ' + x)); console.log('listed-key: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
