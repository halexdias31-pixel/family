/* @family. — tools/checks/finder-keep.js THE NEXT CHOICES KEPT ACROSS PAINTS, AND NEVER STALE (live, 9 Dec: the first tap on Learn spent
   1.2-1.5 s working out the library's next choices over ~16,000 questions; js/view.js nextFacetsLib_, js/shell.js nextWarm_). On the guest's
   page (tools/lib/site-browser.js): (1) once the home has settled, the Learn row's path is already worked out (warmed while the person reads),
   and what is kept is what a fresh count gives; (2) the key changes when a payload row changes in place, when the viewer's answers change, and
   when a new payload comes, so a kept answer is never one the data no longer gives. Planted: no warming; a payload row's words not in the key;
   the answers not in the key. because: should.now+should.true */
'use strict';
const { spawnSync } = require('child_process');
const PLANTS = {
  warm: t => t.replace('const r = paintPath_(); nextWarmLater_(); return r; }', 'return paintPath_(); }'),
  rows: t => t.replace('said = JSON.stringify([LEARN.tried || {}, other]);', 'said = JSON.stringify([LEARN.tried || {}]);'),
  tried: t => t.replace('said = JSON.stringify([LEARN.tried || {}, other]);', 'said = JSON.stringify([other]);'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = [];
  const pg = await SB.open({ as: 'none', js: PLANTS[plant], ready: () => window.PAYLOAD_IN === true && typeof LEARN === 'object' && !!LEARN.index, timeout: 90000, settle: 500 });
  await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find(e => e.textContent.trim() === 'Guest'); if (b) b.click(); });
  await pg.waitForFunction(() => [...NEXT_FACETS_LIB_.keys()].some(k => k.indexOf('Learn') !== -1), null, { timeout: 15000 }).catch(() => {});
  const got = await pg.evaluate(() => {
    const say = o => JSON.stringify((o || []).map(g => g.map(c => [c.facet.field, c.values.map(String)])));
    const path = JSON.stringify([{ field: 'kindLabel', value: 'Learn' }]), kept = NEXT_FACETS_LIB_.get(path);
    const was = STUFF.filters; STUFF.filters = JSON.parse(path); FACET_PAINT_++;
    const items = () => joinedOf_(kept_(screenAll_()));
    const it = items(), fresh = say(nextFacetsNow_(it));
    const N = () => (typeof FACET_N_ === 'object' ? FACET_N_ : null);
    const k0 = nextFacetsLib_(it, path, N());
    const same = (a, b) => !!a && !!b && a.key.every((v, i) => v === b.key[i]) && a.src.length === b.src.length && a.src.every((v, i) => v === b.src[i]);
    const r = { kept: kept ? say(kept.out) : null, fresh, lib: !!k0 };
    /* a payload row changed in place */
    const other = it.map(x => REC_SRC_.get(x)).find(s => s && learnRows_().indexOf(s) === -1);
    if (other) { const f = Object.keys(other).find(k => typeof other[k] === 'string') || 'note', o = other[f]; other[f] = String(o) + ' (changed)';
      r.rowChanged = !same(k0, nextFacetsLib_(items(), path, N())); other[f] = o; } else r.rowChanged = 'no payload row in view';
    /* the viewer's answers changed */
    const t = LEARN.tried; LEARN.tried = Object.assign({}, t, { 'finder-keep': { given: '1', ok: true } });
    r.triedChanged = !same(k0, nextFacetsLib_(items(), path, N())); LEARN.tried = t;
    /* a new payload */
    const d = DATA; DATA = Object.assign({}, d); r.dataChanged = !same(k0, nextFacetsLib_(items(), path, N())); DATA = d;
    STUFF.filters = was; FACET_PAINT_++; return r;
  });
  await pg.close();
  if (!got.lib) out.push('the Learn path was not kept at all (nextFacetsLib_ gave nothing for the library)');
  if (got.kept == null) out.push('the Learn row was not worked out while the home was read (nothing kept for its path)');
  else if (got.kept !== got.fresh) out.push('what was kept for Learn is not what a fresh count gives: ' + got.kept.slice(0, 160) + ' / ' + got.fresh.slice(0, 160));
  if (got.rowChanged !== true) out.push('a payload row changed in place, and the kept next choices were still offered: ' + got.rowChanged);
  if (!got.triedChanged) out.push("the viewer's answers changed, and the kept next choices were still offered");
  if (!got.dataChanged) out.push('a new payload came, and the kept next choices were still offered');
  SB.closeAll && SB.closeAll(); return out;
}
function faults(plant) {
  const r = spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant ? plant.p : '' }), encoding: 'utf8', timeout: 170000 });
  try { return JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
}
module.exports = {
  fail: 'the next choices are worked out again on every tap, or kept when stale', pass: 'the next tap is worked out while the person reads, and never kept stale',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'no warming', p: 'warm' }, { what: "a payload row's words not in the key", p: 'rows' }, { what: 'the answers not in the key', p: 'tried' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-keep: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('finder-keep: a planted break was not caught: ' + b.what));
  console.log('finder-keep: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
