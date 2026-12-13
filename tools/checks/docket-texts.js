/* @family. — tools/checks/docket-texts.js PRAYERS ARE A WORK, PROVEN ON A BOOK() (refactor round 1, backend/store-docket.gs): made-up people
   only. A Docket held as rows, two items whose titles are prayers of data/texts/prayers in full (as the owner's were), one named as a prayer
   with other words after it on a second person, and one plain task. The job docket-texts-5dec, through migrate_: it stops on the prayer whose
   text is not the work's (nothing changed); without that one, backup first, each prayer row keeps its name and points at its chapter, the
   Docket reads exactly as before, its proof holds and a re-run is "nothing to do". A write of the same Docket keeps the rows short; a prayer
   whose words are changed is kept in full. Planted: the text not added back on read, and the job writing the work's text over other words.
   because: should.safe+should.once */
'use strict';
const L = () => require('../lib/docket-rows.js');
const W = () => require('../docket-texts.js').texts();
const row = (id, pid, title, n) => [id, 'task', JSON.stringify(title), 'again', JSON.stringify([pid]), '',
  JSON.stringify({ minutes: 5, every: 1, list: 'Docket' })]; /* today's shape: no `order` or `keys` (none left live, ?shapes=old 13 Dec); its place is its place in the tab */
const head = (pid, n) => [pid, 'docket', '', '', '', '', JSON.stringify({ person_id: pid, cell: { v: 1, lists: [{ name: 'Docket', items: { '~n': n } }] } })];
function faults(plant, odd) {
  const out = [], T = W(), ids = Object.keys(T);
  if (ids.length < 2) return ['the work Prayers has fewer than two chapters'];
  const full = id => T[id].say + '\n' + T[id].text;
  const x = L().book(), $ = x.$;
  x.bk.tabs.things.v.push(x.person('B', 'PTWO').slice(), head('POWN', 3), row('docket-POWN-a', 'POWN', full(ids[0]), 0),
    row('docket-POWN-b', 'POWN', 'Laundry', 1), row('docket-POWN-c', 'POWN', full(ids[1]), 2));
  if (odd) x.bk.tabs.things.v.push(head('PTWO', 1), row('docket-PTWO-a', 'PTWO', T[ids[0]].say + '\nMy own words', 0));
  if (plant && plant.code) $(plant.code);
  $('DOCKET_ON_ = true; clearCache(); return "";');
  const cell = pid => $('clearCache(); return read(TAB.people).rows.find(x => x.person_id === "' + pid + '").todo;');
  const before = cell('POWN'), want = JSON.stringify({ v: 1, lists: [{ name: 'Docket', items: [{ title: full(ids[0]), minutes: 5, every: 1 }, { title: 'Laundry', minutes: 5, every: 1 }, { title: full(ids[1]), minutes: 5, every: 1 }] }] });
  /* key order aside (the store hands a row's fields back in its own order; taskBase_ is order-blind) */
  const sorted = t => JSON.stringify(JSON.parse(t), (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map(x => [x, v[x]])) : v));
  if (sorted(before) !== sorted(want)) return ['the made-up Docket did not read as written: ' + before];
  const job = 'return migrate_(Object.assign({ id: DOCKET_TEXT_JOB, backup: "backup_docket_texts_5dec" }, docketTextsJob_()));';
  const said = $(job);
  if (odd) {
    if (!/^threw: .*not the work/.test(said)) out.push('a prayer with other words was not a stop: ' + said);
    if (cell('POWN') !== before) out.push('a stopped job changed the Docket');
    return out;
  }
  if (!/^2 prayer\(s\)/.test(said)) out.push('the job said: ' + said);
  const bk = x.bk.tabs.backup_docket_texts_5dec;
  if (!bk || !bk.v.some(r => r[1] === 'docket-POWN-a' && r[2] === 'words' && r[3] === JSON.stringify(full(ids[0])))) out.push('no backup of each prayer title');
  const words = id => (x.bk.tabs.things.v.find(r => r[0] === id) || [])[2];
  if (words('docket-POWN-a') !== JSON.stringify(T[ids[0]].say) || words('docket-POWN-c') !== JSON.stringify(T[ids[1]].say)) out.push('a prayer row still holds its text: ' + words('docket-POWN-a'));
  if (words('docket-POWN-b') !== '"Laundry"') out.push('a plain task changed');
  if (cell('POWN') !== before) out.push('the Docket reads differently after the job: ' + cell('POWN'));
  const proof = $('clearCache(); return proofDocketTexts_();');
  if (proof) out.push('its proof: ' + proof);
  if ($(job) !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  /* the same Docket written back through the one write: the rows stay short. */
  const write = o => $('const t = read(TAB.people), r = t.rows.find(x => x.person_id === "POWN"); setCell(t, r, "todo", ' + JSON.stringify(o) + '); clearCache(); return read(TAB.people).rows.find(x => x.person_id === "POWN").todo;');
  if (require('../lib/canon.js').canon(write(want)) !== require('../lib/canon.js').canon(want)) out.push('the same Docket written read back differently');
  if (words('docket-POWN-a') !== JSON.stringify(T[ids[0]].say)) out.push('a write of the same Docket put the text back in the row');
  const o = JSON.parse(want); o.lists[0].items[0].title += ' Amen.';
  if (require('../lib/canon.js').canon(write(JSON.stringify(o))) !== require('../lib/canon.js').canon(o)) out.push('a prayer with changed words did not read back');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant).concat(faults(plant, true)),
  breaks: [{ what: 'the text not added back on read', code: 'const _i = docketItemOf_; docketItemOf_ = d => { const c = Object.assign({}, d); delete c.text_id; return _i(c); };' },
    { what: 'the job writing the work over other words', code: 'const _o = docketTextOf_; docketTextOf_ = t => _o(t) || (docketTextNamed_(t)[0] || "");' }],
  fail: 'the Docket prayers do not read the same from the work Prayers',
  pass: 'each Docket prayer points at its chapter of the work Prayers and the Docket reads exactly as before'
};
