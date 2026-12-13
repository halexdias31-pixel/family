/* @family. — tools/checks/docket-cells-gone.js ONE STORE FOR THE DOCKET (owner, 9 Dec: the docket kind folds into ordinary tasks; backend/
   store-docket.gs docket-cells-gone-9dec), proven on a book() of made-up people: after the move into rows, the job empties every todo cell
   only when each person's rows read the same Docket; each person's Docket (its items, in order) is the same before and after, for every
   person; every emptied cell is in the backup; the proof holds; a re-run is "nothing to do"; and a person whose rows read otherwise stops it
   with nothing emptied. Planted: the per-person proof skipped (a changed row emptied anyway), and the backup left out. because: should.safe */
'use strict';
const L = () => require('../lib/docket-rows.js');
const OWN = { v: 1, plans: [{ id: 'bible-year', from: '2026-12-04' }], lists: [{ name: 'Docket', items: [
  { id: 'dk1', title: 'Laundry', every: 1, start: '2026-12-01T00:00' }, { title: 'Read\nsecond line', minutes: 5, when: '2026-12-09' }, { title: 'Same' }, { title: 'Same', link: require('../lib/made-up.js').DEAD_LINK }] }] };
const TWO = { v: 1, lists: [{ name: 'Every 8 hours', items: [{ title: 'Walk' }] }, { name: 'Other', items: [{ title: 'Walk' }, { title: 'Run' }] }] };
const JOB = 'migrate_(Object.assign({ id: DOCKET_GONE_JOB, backup: "backup_docket_cells_gone_9dec" }, docketCellsGoneJob_()))';
function faults(plant) {
  const out = [], x = L().book(OWN), $ = x.$;
  x.bk.tabs.things.v.push(x.person('B', 'PTWO', TWO).slice(), x.person('C', 'PRAW', 'not json').slice(), x.person('D', 'PNONE').slice());
  const f = L().on($); if (f) return [f];
  if (plant && plant.code) $(plant.code);
  const lists = () => JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.map(r => [r.person_id, docketItemsOf_(r)]));'));
  const cells = () => JSON.parse($('return JSON.stringify(docketRawPeople_().map(p => [p.pid, S(p.todo)]));'));
  /* a person whose rows read otherwise: the job stops, nothing emptied */
  const t = x.bk.tabs.things.v, i = t.findIndex(r => r[1] === 'task' && String(r[0]).indexOf('docket-PTWO-') === 0), keep = t[i].slice();
  t[i][2] = JSON.stringify('Changed'); const c0 = JSON.stringify(cells());
  const stop = $('return ' + JOB + ';');
  if (JSON.stringify(cells()) !== c0) out.push('a person whose rows read otherwise had cells emptied: ' + stop);
  else if (!/threw:.*do not read the same/.test(String(stop))) out.push('the job did not stop on a person whose rows read otherwise: ' + stop);
  t[i] = keep;
  const before = lists();
  const said = $('return ' + JOB + ';');
  if (!/emptied/.test(String(said))) out.push('the job did not run: ' + said);
  const after = lists();
  before.forEach(([p, items], k) => { if (JSON.stringify(items) !== JSON.stringify((after[k] || [])[1])) out.push(p + "'s Docket reads differently after the cells went: " + JSON.stringify((after[k] || [])[1]).slice(0, 120)); });
  cells().forEach(([p, v]) => { if (v !== '') out.push(p + "'s cell was not emptied"); });
  const bk = x.bk.tabs.backup_docket_cells_gone_9dec;
  if (!bk || bk.v.length < 4) out.push('the emptied cells are not in the backup (' + (bk ? bk.v.length - 1 : 0) + ' lines)');
  const proof = $('return proofDocketCellsGone_();'); if (proof) out.push('the proof does not hold: ' + proof);
  if ($('return ' + JOB + ';') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the per-person proof skipped', code: 'docketSameAsCell_ = () => true;' },
    { what: 'the backup left out', code: 'const _m = migrate_; migrate_ = j => _m(Object.assign({}, j, { backup: "backup_elsewhere" }));' }],
  fail: 'the old Docket cells do not go safely', pass: "every person's old Docket cell emptied only when their rows read the same, each backed up, each person's Docket the same before and after"
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('docket-cells-gone: ' + x));
  const caught = module.exports.breaks.every(b => faults(b).length > 0); if (!caught) console.error('docket-cells-gone: a planted break was not caught');
  console.log('docket-cells-gone: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
