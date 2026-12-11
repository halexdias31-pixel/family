/* @family. — tools/checks/finder-derived.js THE FINDER IS DERIVED, NOT WRITTEN (owner, 8 Dec: "arbitrary, artificial, not derived, too many
   SSOTs, not automatic. Just fix it"): a made-up kind with made-up fields, declared only as a kind and its facets (no Finder code, no list
   of steps, no order), is found on the page in the right place: its kind among the kinds; its general field first (the one every other
   value lies inside, then the fewest values in view), whatever order the facets are written in; the next step the fewest values left; its
   name its field's own name, even with a words.json `field-<name>` planted (tools/checks/step-names.js), and no facet in kinds.json names another words entry as its `label` (each label said once); and no kind
   in kinds.json carries a hand-written Finder list (`find.facets`) again.
   because: should.once+persons */
'use strict';
/* the order of the steps as written, in place of the nesting and the values in view */
const PLANT_WRITTEN = t => t.replace('attemptLast_(a[0]) - attemptLast_(b[0]) || held(a[0]) - held(b[0]) || carry.get(b[0]) - carry.get(a[0]) || rank(a[0]) - rank(b[0])', 'ITEM_KINDS.facets.indexOf(a[0]) - ITEM_KINDS.facets.indexOf(b[0])');
/* a hand-written list of steps back: only fields named in code are asked */
const PLANT_LISTED = t => t.replace('const stepNot_ = f => !!f && (', "const stepNot_ = f => !!f && (!/^(type|activity|exam|subject|examBoard|examYear|paperId|questionNumber)$/.test(f.field) || ");
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', ready: () => typeof nextFacets === 'function' && typeof ITEM_KINDS === 'object' && typeof DATA === 'object', timeout: 90000,
    js: plant === 'written' ? PLANT_WRITTEN : plant === 'listed' ? PLANT_LISTED : undefined });
  const got = await pg.evaluate(() => {
    /* GIZMOS: two makers, each four models, each model in three colours. Written model, colour, maker: the reverse of general first. */
    const makers = ['Acme', 'Zeta'], colours = ['Red', 'Green', 'Blue'], items = [];
    makers.forEach(m => [1, 2, 3, 4].forEach(n => colours.forEach(c => items.push({ id: 'G' + items.length, name: m + ' ' + n + ' ' + c, gizmoModel: m.charAt(0) + n, gizmoColour: c, gizmoMaker: m }))));
    ITEM_KINDS.kinds.gizmo = { is: 'thing', find: { label: 'Gizmos' }, audience: ['anyone'], see: { who: 'anyone' }, items };
    ITEM_KINDS.facets.push({ field: 'gizmoModel', kinds: ['gizmo'] }, { field: 'gizmoColour', kinds: ['gizmo'] }, { field: 'gizmoMaker', kinds: ['gizmo'] });
    if (typeof WORDS_FILE === 'object') WORDS_FILE['field-gizmoMaker'] = 'Who made it';
    const walk = path => { STUFF.filters = path; STUFF.base = path; if (typeof FACET_PAINT_ === 'number') FACET_PAINT_++;
      const recs = stuffItemsBuild_(), mine = joinedOf_(kept_(recs.filter(x => x.kind === 'gizmo'))), g = nextFacets(mine), c = (g[0] || [])[0];
      return { n: mine.length, all: recs.filter(x => x.kind === 'gizmo').length, field: c ? c.facet.field : '', values: c ? c.values.length : 0 }; };
    const kinds = (() => { STUFF.filters = []; if (typeof FACET_PAINT_ === 'number') FACET_PAINT_++; const recs = stuffItemsBuild_();
      return [...new Set([].concat(...recs.map(x => facetOwn_(facetDef_('type'), x))))]; })();
    const out = { kinds, root: walk([]), maker: walk([{ field: 'gizmoMaker', value: 'Acme' }]), any: walk([{ field: 'gizmoMaker', value: ANY_ }]),
      label: anySay_('gizmoMaker'), plain: anySay_('gizmoColour') };
    STUFF.filters = []; STUFF.base = []; return out; });
  await pg.close(); SB.closeAll && SB.closeAll(); return got;
}
function faults(plant) {
  const r = require('child_process').spawnSync(process.execPath, [__filename, '--page'], { input: JSON.stringify({ plant: plant && plant.page || '' }), encoding: 'utf8', timeout: 170000 });
  let g; try { g = JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).slice(0, 300)]; }
  const out = [];
  if (g.root.all !== 24) out.push('the made-up kind\'s 24 items were not read as records (' + g.root.all + ')');
  /* its value on the first step is its own stored kind, said by the one rule (js/shell.js topSplit_, owner 10 Dec), never its typed find label */
  if (g.kinds.indexOf('Gizmo') === -1) out.push('the made-up kind is not among the kinds as its own word (Gizmo): ' + g.kinds.join(', '));
  if (g.root.field !== 'gizmoMaker') out.push('every model lies inside one maker, but ' + (g.root.field || 'nothing') + ' was asked first');
  if (g.maker.n !== 12 || g.maker.field !== 'gizmoColour') out.push('under Acme, colour (3 values) should come before model (4): got ' + (g.maker.field || 'nothing') + ' over ' + g.maker.n);
  if (g.any.field !== 'gizmoColour') out.push('"Does not matter" for maker should leave colour next: got ' + (g.any.field || 'nothing'));
  if (g.label !== 'Gizmo maker') out.push('a step is not named by its own field (a hand label was read): ' + g.label);
  if (g.plain !== 'Gizmo colour') out.push('a field with no words is not said by its own name: ' + g.plain);
  const K = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/kinds.json'), 'utf8'));
  if (plant && plant.list) K.kinds.task.find = Object.assign({}, K.kinds.task.find, { facets: ['type', 'subject'] });
  if (plant && plant.label) K.kinds.question.facets[0].label = 'grade';
  [].concat((K.site || {}).facets || [], ...Object.values(K.kinds).map(k => k.facets || [])).forEach(f => { if (f && 'label' in f) out.push(f.field + ': a facet names its label (' + f.label + '); its name is its field\'s own name'); });
  Object.keys(K.kinds).forEach(k => { if (((K.kinds[k] || {}).find || {}).facets) out.push(k + ': a hand-written Finder list (find.facets) is back; declare the fields as its `facets` instead'); });
  return out;
}
module.exports = { fail: 'the Finder is not derived from the items\' own fields', pass: 'a made-up kind with made-up fields found in the right place with no Finder code; no hand-written step list',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the steps in the order written', page: 'written' }, { what: 'a list of step names in code', page: 'listed' }, { what: 'a kind\'s find.facets list back', list: true }, { what: 'a facet\'s label key back', label: true }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('finder-derived: ' + x)); console.log('finder-derived: ' + (f.length ? 'FAIL' : module.exports.pass));
  if (process.argv.includes('--breaks')) module.exports.breaks.forEach(b => console.log('break "' + b.what + '": ' + (faults(b).length ? 'caught' : 'MISSED')));
  process.exit(f.length ? 1 : 0); }
