/* @family. — tools/checks/finder-keep.js THE NEXT CHOICES KEPT ACROSS PAINTS, AND NEVER STALE (live, 9 Dec: the first tap on Learn (now Task) spent
   1.2-1.5 s working out the library's next choices over ~16,000 questions; js/view.js nextStepsLib_, js/shell.js nextWarm_). On the guest's
   page (tools/lib/site-browser.js): (1) once the home has settled, the Task row's path is already worked out (warmed while the person reads),
   and what is kept is what a fresh count gives; (2) the key changes when a payload row changes in place, when the viewer's answers change, and
   when a new payload's rows differ, so a kept answer is never one the data no longer gives, while a new payload of the very same rows (a return
   visit's fresh copy) keeps it. (3) what each path keeps is kept too, and is what a fresh look keeps. Planted: what a path keeps kept for every path alike; no warming; a payload row's words not in the key; a payload row known by its copy; the payload object in the key;
   the answers not in the key. because: should.now+should.true */
'use strict';
const { spawnSync } = require('child_process');
const PLANTS = {
  warm: t => t.replace('const r = paintPath_(); nextWarmLater_(); return r; }', 'return paintPath_(); }'),
  rows: t => t.replace('said = JSON.stringify([LEARN.tried || {}, other,', 'said = JSON.stringify([LEARN.tried || {},'),
  tried: t => t.replace('said = JSON.stringify([LEARN.tried || {}, other,', 'said = JSON.stringify([other,'),
  keptPath: t => t.replace("nextStepsLib_(all, path, null) : null;", "nextStepsLib_(all, '', null) : null;").split('KEPT_LIB_.get(path)').join("KEPT_LIB_.get('')").split('KEPT_LIB_.set(path,').join("KEPT_LIB_.set('',"),
  data: t => t.replace('key: [path, rows, said,', 'key: [path, rows, said, DATA,'),
  copy: t => t.replace('if (mine.has(r)) src[i] = r; else { src[i] = PAYLOAD_ROW_; other.push(r); }', 'src[i] = r; if (!mine.has(r)) other.push(r);'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = [];
  const pg = await SB.open({ as: 'none', js: PLANTS[plant], ready: () => window.PAYLOAD_IN === true && typeof LEARN === 'object', timeout: 90000, settle: 500, now: Date.UTC(2026, 11, 9, 12, 0) }); /* the page's clock held (site-browser `now`): the key holds the minute, and a slow machine's read crossed one (flaked under the full run) */
  /* THE LIBRARY COMES WHEN A STEP IS CHOSEN (learn.js learnWant_, owner 9 Dec), so Task; then the next taps under Task are warmed while the person reads. */
  const tap = t => pg.evaluate(t => { const b = [...document.querySelectorAll('#s-stuff [data-do]')].find(e => e.textContent.trim() === t); if (b) b.click(); return !!b; }, t);
  /* THE FIRST STEPS UNDER TASK ARE FILES OF THEIR OWN (tools/learn-paths.js, learn.js learnPathView_): the next taps' files are asked while the person
     reads (warmed), and Task's file says what the whole library counted afresh says; deeper, the library's next choices are kept as before. */
  await tap('Task'); /* the site opens on the Finder (owner, 9 Dec): no Guest tap */
  const warmed = () => Object.keys(LEARN.paths).some(f => LEARN.paths[f] && typeof LEARN.paths[f] === 'object' && LEARN.paths[f].base.length > 1)
    || [...NEXT_STEPS_LIB_.keys()].some(k => k.indexOf('"Task"') !== -1 && (JSON.parse(k) || []).length > 1);
  await pg.waitForFunction(warmed, null, { timeout: 30000 }).catch(() => {});
  const warm = await pg.evaluate(warmed), file = await pg.evaluate(() => { const v = learnPathView_(); return v && typeof v === 'object' ? JSON.stringify(v.rows) : null; });
  await pg.evaluate(() => learnLoad_());
  await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 }).catch(() => {});
  const got = await pg.evaluate(() => {
    const say = o => JSON.stringify((o || []).map(g => g.map(c => [c.step.detail, c.values.map(String)])));
    const path = JSON.stringify([{ detail: 'type', value: 'Task' }]);
    const was = STUFF.filters; STUFF.filters = JSON.parse(path); DETAIL_PAINT_++;
    const items = () => joinedOf_(kept_(screenAll_()));
    const it = items(); nextSteps(it); const kept = NEXT_STEPS_LIB_.get(path); DETAIL_PAINT_++;
    const fresh = say(nextStepsNow_(it)), freshRows = JSON.stringify(nextRowsData_(screenAll_(), items(), nextStep(items())));
    const N = () => (typeof DETAIL_N_ === 'object' ? DETAIL_N_ : null);
    const k0 = nextStepsLib_(it, path, N());
    const same = (a, b) => !!a && !!b && a.key.every((v, i) => v === b.key[i]) && a.src.length === b.src.length && a.src.every((v, i) => v === b.src[i]);
    const r = { kept: kept ? say(kept.out) : null, fresh, freshRows, lib: !!k0 };
    /* a payload row changed in place, under a path where the kind's own items are in view (Task › Icon: the icons, built rows, not the library's) */
    STUFF.filters = [{ detail: 'type', value: 'Task' }, { detail: 'category', value: 'Icons' }]; DETAIL_PAINT_++;
    const path2 = JSON.stringify(STUFF.filters), it2 = items(), k02 = nextStepsLib_(it2, path2, N());
    const other = it2.map(x => recSrc_(x)).find(s => s && learnRows_().indexOf(s) === -1);
    if (other) { const f = Object.keys(other).find(k => typeof other[k] === 'string') || 'note', o = other[f]; other[f] = String(o) + ' (changed)';
      r.rowChanged = !same(k02, nextStepsLib_(items(), path2, N())); other[f] = o; } else r.rowChanged = 'no payload row in view';
    STUFF.filters = JSON.parse(path); DETAIL_PAINT_++;
    /* the viewer's answers changed */
    const t = LEARN.tried; LEARN.tried = Object.assign({}, t, { 'finder-keep': { given: '1', ok: true } });
    r.triedChanged = !same(k0, nextStepsLib_(items(), path, N())); LEARN.tried = t;
    /* a new payload: the same rows in new objects keep the head start (a return visit's fresh copy); a row's words changed is a new key. The
       rows in view that are not the library's (a kind's own items, or the payload's) are copied, then one is changed. */
    const d = DATA; DATA = JSON.parse(JSON.stringify(d)); r.sameKept = same(k0, nextStepsLib_(items(), path, N())); DATA = d; items();
    STUFF.filters = JSON.parse(path2); DETAIL_PAINT_++;
    const xo = other && it2.find(x => recSrc_(x) === other), K = xo && defOf_(xo), arr = K && (Array.isArray(K.items) ? K.items : Array.isArray(d[libAct_(xo) + 's']) ? d[libAct_(xo) + 's'] : null);
    if (arr && arr.indexOf(other) !== -1) { const was = arr.slice(), i = arr.indexOf(other);
      arr.splice(0, arr.length, ...JSON.parse(JSON.stringify(was))); r.copyKept = same(k02, nextStepsLib_(items(), path2, N()));
      const row = arr[i], f = Object.keys(row).find(k => typeof row[k] === 'string') || 'note'; row[f] = String(row[f]) + ' (changed)';
      r.dataChanged = !same(k02, nextStepsLib_(items(), path2, N())); arr.splice(0, arr.length, ...was); items(); }
    else r.dataChanged = 'no row in view outside the library';
    STUFF.filters = JSON.parse(path); DETAIL_PAINT_++;
    /* what each path keeps, kept (view.js keptKept_): the same as a fresh look, path after path, and a row changed is looked at afresh */
    const ids = l => l.map(x => x.kind + '|' + (x.row_id || x.id || x.paper_id || x.title || '')).join(',');
    const look = p => { STUFF.filters = p; DETAIL_PAINT_++; const all = screenAll_(); return [ids(keptKept_(all)), ids(kept_(all))]; };
    const pa = [{ detail: 'type', value: 'Task' }], pb = pa.concat([{ detail: 'category', value: 'Questions' }]);
    look(pa); const a1 = look(pa), b1 = look(pb), a2 = look(pa);
    r.keptSame = a1[0] === a1[1] && b1[0] === b1[1] && a2[0] === a2[1] && b1[0] !== a1[0];
    STUFF.filters = was; DETAIL_PAINT_++; return r;
  });
  await pg.close(); got.warm = warm;
  if (file !== got.freshRows) out.push("Task's own file does not say what the library counted afresh says: " + String(file).slice(0, 160) + ' / ' + String(got.freshRows).slice(0, 160));
  if (!got.lib) out.push('the Task path was not kept at all (nextStepsLib_ gave nothing for the library)');
  if (!got.warm) out.push('no next tap under Task was worked out while the person read (nothing kept for a deeper path)');
  if (got.kept == null) out.push('the Task row was not kept for its path');
  else if (got.kept !== got.fresh) out.push('what was kept for Task is not what a fresh count gives: ' + got.kept.slice(0, 160) + ' / ' + got.fresh.slice(0, 160));
  if (got.rowChanged !== true) out.push('a payload row changed in place, and the kept next choices were still offered: ' + got.rowChanged);
  if (!got.triedChanged) out.push("the viewer's answers changed, and the kept next choices were still offered");
  if (got.dataChanged !== true) out.push('a new payload whose rows differ came, and the kept next choices were still offered: ' + got.dataChanged);
  if (!got.keptSame) out.push('what a path keeps, kept across paints, is not what a fresh look at that path keeps');
  if (!got.sameKept) out.push('a new payload with the very same rows came, and the head start was thrown away (the next tap counts it all again)');
  if (!got.copyKept) out.push('the rows in view outside the library came again as new copies of the same words, and the head start was thrown away');
  SB.closeAll && SB.closeAll(); return out;
}
function faults(plant) {
  const r = require('../lib/pages-at-once.js').page(__filename, { plant: plant ? plant.p : '' }, [{ plant: '' }].concat(module.exports.breaks.map(b => ({ plant: b.p })))); /* every page at once */
  try { return JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
}
module.exports = {
  fail: 'the next choices are worked out again on every tap, or kept when stale', pass: 'the next tap is worked out while the person reads, and never kept stale',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'no warming', p: 'warm' }, { what: "a payload row's words not in the key", p: 'rows' }, { what: 'the answers not in the key', p: 'tried' }, { what: 'a payload row known by its copy, not its words', p: 'copy' }, { what: 'the payload object itself in the key', p: 'data' }, { what: 'what a path keeps, kept for every path alike', p: 'keptPath' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-keep: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('finder-keep: a planted break was not caught: ' + b.what));
  console.log('finder-keep: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
