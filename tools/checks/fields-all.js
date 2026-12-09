/* @family. — tools/checks/fields-all.js `runs` -> `lasts` AND `time` -> `at` FOR EVERYONE, PROVEN ON A BOOK() (7 Dec): three people's Dockets
   (one with both old fields, one with neither, one whose cell is not a Docket) through lasts-all-7dec and at-all-7dec: backup first; no item
   holds `runs` or `time`, each `lasts` and `at` the old value; the Docket says the same and orders the same before and after at several times;
   the other cells as they were; as cell and as rows; re-runs "nothing to do"; the proofs hold. Planted: the value dropped. because: should.safe */
'use strict';
const L = () => require('../lib/docket-rows.js'), { canon } = require('../lib/canon.js');
const NOWS = ['2026-12-07 07:30', '2026-12-07 10:45', '2026-12-08 23:30'];
function faults(plant) {
  const out = [], A = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Laundry', every: 6, minutes: 10, stay: true, runs: 90 }, { title: 'Stretch', every: 3, time: '09:30', minutes: 10 }, { title: 'Call', time: '11:00' }] }] };
  const B = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk', every: 1 }] }] };
  const x = L().book(A), $ = x.$;
  x.bk.tabs.things.v.push(x.person('B', 'PB', B).slice(), x.person('C', 'PC', 'not json').slice());
  { const f = L().on($); if (f) return [f]; } /* ONE STORE (9 Dec): the Docket is rows, always */
  if (plant && plant.code) $(plant.code);
  const cell = pid => $('clearCache(); return read(TAB.people).rows.find(r => r.person_id === "' + pid + '").todo;');
  const look = g => $('const g = ' + JSON.stringify(g) + '; const it = g.lists[0].items; return JSON.stringify(' + JSON.stringify(NOWS) + '.map(now => [tickSay_(tickNowNextOf_(it, now, [])), tickSort_(it, now).open, tickOrder_(it, it.map((x, i) => i), now)]));');
  const before = look(A), bB = cell('PB'), bC = cell('PC');
  const run = (id, fn) => $('return migrate_(Object.assign({ id: "' + id + '", backup: "backup_' + id.replace(/-/g, '_') + '" }, fieldsAllJob_(' + fn + ')));');
  [['lasts-all-7dec', 'lastsPure_'], ['at-all-7dec', 'atPure_']].forEach(([id, fn]) => { const s = run(id, fn); if (/threw/.test(String(s)) || s === 'nothing to do') out.push(id + ': ' + s);
    if (run(id, fn) !== 'nothing to do') out.push(id + ': a re-run was not "nothing to do"');
    if (!x.bk.tabs['backup_' + id.replace(/-/g, '_')]) out.push(id + ': no backup'); });
  const g = JSON.parse(cell('POWN')), it = g.lists[0].items;
  if (it.some(i => 'runs' in i || 'time' in i)) out.push('an old field is left: ' + JSON.stringify(it));
  if (it[0].lasts !== 90 || it[1].at !== '09:30' || it[2].at !== '11:00') out.push('a value moved: ' + JSON.stringify(it));
  if (look(g) !== before) out.push('the Docket reads differently after');
  if (canon(cell('PB')) !== canon(bB) || cell('PC') !== bC) out.push('another cell changed');
  if ($('return proofLastsAll_() + proofAtAll_();') !== '') out.push('the proofs do not hold');
  return out;
}
module.exports = { fail: 'someone\'s Docket still holds runs or time, or moved', pass: 'every person\'s runs and time named lasts and at on a book(), the Docket the same, backups first, re-runs nothing to do',
  run: (t, tr, p) => faults(p).concat(faults(Object.assign({}, p, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'the value dropped', code: 'atPure_ = function (got) { let n = 0; got.lists.forEach(L => L.items.forEach(it => { if (it && "time" in it) { delete it.time; n++; } })); return n ? got : null; };' }] };
if (require.main === module) { const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('fields-all: ' + x)); console.log('fields-all: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
