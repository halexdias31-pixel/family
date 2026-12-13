/* @family. — tools/checks/finder-values.js THE FINDER OFFERS EVERY VALUE IN VIEW, AND RANKS BY ALL OF THEM (live, 7 Dec: a 300-record sample
   ranked `level` beside `exam`, and after Answer only 11+, AS, ESL and Theory test were offered, GCSE and Maths only under "Does not matter"):
   on the page, at several steps under Task, the facet offered offers every value its records in view hold, none missing; and the counts that
   rank the facets (js/shell.js FACET_N_) are the distinct values over every record, never a sample. because: should.now+persons */
'use strict';
const STEPS = ['#type=Task&_guest=1', '#type=Task&category=Questions&_guest=1', '#type=Task&category=Questions&exam=GCSE&_guest=1', '#type=Task&subject=Maths&_guest=1'];
const PLANTS = { values: t => t.replace('const vals = facetValues(items, facet); if (!vals.length) return;', 'const vals = facetValues(items, facet).slice(0, 2); if (!vals.length) return;'),
  /* a read left out: library cards answer madeBy, the question's facet, but are no longer said to carry it (places and minHours, the old
     plant, went when tutor and venue folded into person, owner 10 Dec) */
  unread: t => t.replace('no exam board (O3)","kinds":["question","practical","libcard","paper"]', 'no exam board (O3)","kinds":["question","practical","paper"]'),
  sample: t => t.replace('const add = out.filter(x => !FACET_SEEN_.has(id(x)));', 'const add = out.filter(x => !FACET_SEEN_.has(id(x))).slice(0, 300);') }; /* the counting (js/shell.js stuffItemsBuild_) over a sample */
async function page(plant) {
  const SB = require('../lib/site-browser.js'), res = [];
  /* a planted run opens only the page its break shows on: the counts on the first; values cut short where a choice has many (GCSE's boards) */
  for (const at of !plant ? STEPS : plant === 'values' ? STEPS.slice(2, 3) : STEPS.slice(0, 1)) {
    const pg = await SB.open({ as: 'none', at, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
    await require('../lib/site-browser.js').settled(pg);
    /* THE FIRST STEPS UNDER TASK ARE FILES OF THEIR OWN (tools/learn-paths.js): the library is asked here, so what it offers is counted live, and
       the pills drawn from the file are the same as those */
    await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 });
    /* the counts and what can carry them are of every record, the same at every step (a guest's): proven once, on the first */
    res.push(Object.assign({ at }, await pg.evaluate(whole => {
      FACET_PAINT_++; const all = stuffItemsBuild_(), items = kept_(all), g = nextFacets(items)[0] || [], c = g[0];
      const drawn = [...document.querySelectorAll('#s-stuff [data-do="filter"]')].filter(b => !b.dataset.any && c && b.dataset.f === c.facet.field).map(b => b.dataset.v);
      const offered = c ? nextRowsData_(all, items, c.facet).filter(r => r.f === c.facet.field).flatMap(r => r.v) : [];
      const held = c ? [...new Set([].concat(...items.map(x => facetOwn_(c.facet, x))))] : [];
      const exact = {}; if (whole) (ITEM_KINDS.facets || []).forEach(f => { if (f.active === false) return; const v = new Set(); all.forEach(x => facetOwn_(f, x).forEach(t => v.add(t))); if (v.size) exact[f.field] = v.size; });
      /* OVER EVERY RECORD THAT CAN CARRY IT (owner, 7 Dec): no record outside a facet's kinds (kinds.json: the kind declaring it, those whose
         facetsRead name it) answers it, so counting only those kinds' records skips nothing */
      const skipped = !whole ? [] : (ITEM_KINDS.facets || []).filter(f => f.kinds && f.active !== false).flatMap(f => all.filter(x => f.kinds.indexOf(facetKind_(x)) === -1 && facetOwn_(f, x).length).slice(0, 1).map(x => x.kind + ' answers ' + f.field + ' (carried by ' + f.kinds.join(', ') + ')'));
      return { skipped, field: c ? c.facet.field : '', drawn: JSON.stringify(drawn.slice().sort()) === JSON.stringify(offered.map(String).sort()) ? '' : drawn.join(', ') + ' / ' + offered.join(', '), missing: held.filter(v => offered.indexOf(v) === -1 && c.values.indexOf(v) === -1), counted: !whole || JSON.stringify(FACET_N_) === JSON.stringify(exact) };
    }, at === STEPS[0])));
    await pg.close();
  }
  SB.closeAll && SB.closeAll(); return res;
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.kind || '' }), encoding: 'utf8', timeout: 300000 });
  let res; try { res = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  res.forEach(s => { if (s.drawn) out.push(s.at + ': the pills drawn are not what the library offers: ' + s.drawn.slice(0, 200));
    if (s.missing.length) out.push(s.at + ': ' + s.field + ' leaves out ' + s.missing.slice(0, 5).join(', ') + ' (held by records in view)');
    (s.skipped || []).forEach(k => out.push(s.at + ': a record that can carry a value is not counted: ' + k + '; name it in that kind\'s facetsRead'));
    if (!s.counted) out.push(s.at + ': the facets are ranked by counts that are not over every record (a sample)'); });
  return out;
}
module.exports = { fail: 'the Finder leaves out a value in view, or ranks by a sample', pass: 'every value in view offered; facets ranked by counts over every record',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a read left out of kinds.json (library cards and madeBy)', kind: 'unread' }, { what: 'offered values cut short', kind: 'values' }, { what: 'ranked by a sample of records', kind: 'sample' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-values: ' + x)); console.log('finder-values: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
