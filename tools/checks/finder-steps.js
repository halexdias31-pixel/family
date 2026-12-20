/* @family. — tools/checks/finder-steps.js EVERY FINDER STEP, ONE RULE (owner.json Finder, 9 Dec): Does not matter is offered on every step,
   the first (the kinds) too, with no exceptions; a step with only one option is passed by itself, never drawn as a dead step, and never in the
   address (the screen is derived from the address, so a fresh load and back pass it alike); phone back steps back exactly one Finder step,
   and the screen then is the one that address showed. A made-up kind (gizmos: makers, colours, and a shape held by some, with a size under it)
   is walked on the page: home, Gizmo (the kind's own value on the derived first step), Acme (where the shape has one option and is passed), then back and forward.
   Planted: no Does not matter on the kinds; none on a step; Does not matter last in a step (it is the first choice of every step); a one-option step shown; back two steps on the screen while the address goes one.
   because: site.form */
'use strict';
const PLANTS = {
  home: t => t.replace("if (hv.length) putAny(hv[0][1], { detail: 'type' });", ''),
  last: t => t.replace('putAny(r.end, step); r.v.forEach(v => put(r.end, filterPill_(all, step, v, (r.n || {})[v] != null ? r.n[v] : v)));', 'r.v.forEach(v => put(r.end, filterPill_(all, step, v, (r.n || {})[v] != null ? r.n[v] : v))); putAny(r.end, step);'),
  step: t => t.replace('putAny(r.end, step); r.v.forEach', 'r.v.forEach'),
  one: t => t.replace('const rowReal_ = (', 'const rowReal_ = (...a) => (n => (n === 1 ? 2 : n))(rowRealAll_(...a)), rowRealAll_ = ('),
  back: t => t.replace("addEventListener('popstate', () => { addrRead_(); paint(); });", "addEventListener('popstate', () => { addrRead_(); STUFF.base.pop(); paint(); });"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#_guest=1', js: PLANTS[plant], ready: () => typeof paint === 'function' && typeof TASK_KINDS === 'object' && !!document.querySelector('#s-stuff'), timeout: 90000 });
  await SB.settled(pg);
  await pg.evaluate(() => { const items = [];
    ['Acme', 'Zeta'].forEach(m => [1, 2, 3].forEach(n => ['Red', 'Blue', 'Gold'].forEach(c => items.push({ id: 'G' + items.length, name: m + ' ' + n + ' ' + c, gizmoMaker: m,
      gizmoModel: m.charAt(0) + n, gizmoColour: c, gizmoShape: n === 1 ? (m === 'Acme' ? 'Round' : 'Square') : undefined, gizmoSize: n === 1 ? (c === 'Red' ? 'S' : 'L') : undefined }))));
    TASK_KINDS.kinds.gizmo = { is: 'thing', find: { label: 'Gizmos' }, audience: ['anyone'], see: { who: 'anyone' }, items };
    TASK_KINDS.steps.push({ detail: 'gizmoMaker', kinds: ['gizmo'] }, { detail: 'gizmoModel', kinds: ['gizmo'] }, { detail: 'gizmoColour', kinds: ['gizmo'] },
      { detail: 'gizmoShape', kinds: ['gizmo'] }, { detail: 'gizmoSize', kinds: ['gizmo'], under: 'gizmoShape' });
    DETAIL_PAINT_++; paint(); });
  await SB.settled(pg);
  const look = () => pg.evaluate(() => { const bs = [...document.querySelectorAll('#s-stuff [data-do="filter"]')], by = {};
    bs.forEach(b => { if (b.dataset.v !== '∗') by[b.dataset.f] = (by[b.dataset.f] || 0) + 1; });
    return { hash: decodeURIComponent(location.hash), passed: STUFF.filters.slice(STUFF.base.length).map(f => f.detail + '=' + f.value),
      any: bs.filter(b => b.dataset.v === '∗').map(b => b.dataset.f), first: bs.reduce((o, b) => (b.dataset.f in o ? o : Object.assign(o, { [b.dataset.f]: b.dataset.v })), {}), by, cards: STUFF.shown, row: bs.map(b => b.dataset.f + ':' + b.dataset.v).join(' ') }; });
  const tap = v => pg.evaluate(v => { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].find(b => b.dataset.v === v); if (b) b.click(); return !!b; }, v);
  const nav = async d => { await pg.evaluate(d => history.go(d), d); await new Promise(r => setTimeout(r, 300)); await SB.settled(pg); };
  const out = { home: await look() };
  out.tapG = await tap(await pg.evaluate(() => kindSay_({ kind: 'gizmo' }))); /* its value of the first split (js/shell.js topSplit_), said as the data says it */ await SB.settled(pg); out.gizmos = await look();
  out.tapA = await tap('Acme'); await SB.settled(pg); out.acme = await look();
  await nav(-1); out.back = await look();
  await nav(1); out.fwd = await look();
  await pg.close(); SB.closeAll && SB.closeAll();
  return out;
}
function faults(plant) {
  const ins = [{ plant: '' }].concat(Object.keys(PLANTS).map(p => ({ plant: p }))), all = require('../lib/site-browser.js').pages(__filename, ins);
  const g = all[plant ? Object.keys(PLANTS).indexOf(plant) + 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.tapG || !g.tapA) return ['the made-up gizmos were not offered: ' + JSON.stringify([g.home.row, g.gizmos && g.gizmos.row])];
  /* rule 2: Does not matter on every step, the kinds too */
  [['home', 'type'], ['gizmos', 'gizmoMaker'], ['acme', null]].forEach(([k, f]) => { const s = g[k], fs = Object.keys(s.by);
    if (!fs.length) return out.push('the ' + k + ' screen offers no step: ' + JSON.stringify(s));
    fs.forEach(x => { if (s.any.indexOf(x) === -1) out.push('the ' + k + ' screen offers ' + x + ' with no Does not matter: ' + s.row); else if (s.first[x] !== '∗') out.push('the ' + k + ' screen offers ' + x + ' with Does not matter not first: ' + s.row); });
    if (f && fs.indexOf(f) === -1) out.push('the ' + k + ' screen does not ask ' + f + ': ' + s.row); });
  /* rule 3: one option is passed by itself, never shown, never in the address */
  if (g.acme.passed.indexOf('gizmoShape=∗') === -1) out.push('the shape (one option under Acme) was not passed by itself: ' + JSON.stringify(g.acme));
  Object.keys(g.acme.by).forEach(x => { if (g.acme.by[x] < 2) out.push('a step of one option is shown (' + x + '): ' + g.acme.row); });
  if (!Object.keys(g.acme.by).length && !g.acme.cards) out.push('a dead step under Acme: no choice and no card');
  if (/gizmoShape/.test(g.acme.hash)) out.push('the passed step is in the address: ' + g.acme.hash);
  /* rule 4: back is one step, and the screen is that address's screen; forward again is the same screen */
  if (g.back.hash !== g.gizmos.hash || g.back.row !== g.gizmos.row) out.push('back from Acme did not show the Gizmos step: ' + JSON.stringify({ was: g.gizmos, back: g.back }));
  if (g.fwd.hash !== g.acme.hash || g.fwd.row !== g.acme.row) out.push('forward again did not show the Acme step: ' + JSON.stringify({ was: g.acme, fwd: g.fwd }));
  return out;
}
module.exports = {
  fail: 'a Finder step breaks the owner\'s step rules', pass: 'Does not matter on every step (the kinds too); a one-option step passed, out of the address; back one step, its screen its address',
  run: (read, tr, p) => faults(p && typeof p === 'object' ? p.p : p),
  breaks: [{ what: 'no Does not matter on the kinds', p: 'home' }, { what: 'no Does not matter on a step', p: 'step' }, { what: 'Does not matter last in a step', p: 'last' }, { what: 'a one-option step shown', p: 'one' }, { what: 'back two steps on the screen, one in the address', p: 'back' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('finder-steps: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(b.p).length > 0]); caught.forEach(([w, c]) => { if (!c) console.error('finder-steps: a planted break was not caught: ' + w); });
  const ok = !f.length && caught.every(c => c[1]); console.log('finder-steps: ' + (ok ? module.exports.pass : 'FAIL')); process.exit(ok ? 0 : 1); }
