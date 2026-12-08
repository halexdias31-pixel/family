/* @family. — tools/checks/quals-facts.js QUALIFICATIONS AS FACTS ON THE PERSON, PROVEN ON A BOOK() FIRST (owner-approved, 7 Dec): an in-memory
   Ledger with two tutors' qualifications rows (one with three, in an order the list re-sorts) and a third person who already saved theirs as
   facts beside a stale old row; backend/access-job-qualsFacts7Dec.gs through migrate_: backup first; every qualifications row cut; each
   person's list (qualsList_), what they teach (teachesOf_) and the form's quals (qualsOut) exactly as before; the third person's facts kept
   once, their stale row gone; another fact (an age) untouched; a later save (writeQualFacts_) rewrites the facts in place; a re-run "nothing to
   do"; the proof holds. Planted: a column dropped on the way. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const person = (id, pid) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, role: 'tutor' })];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'PT1'), person('B', 'PT2'), person('C', 'PT3')]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  /* qualifications and facts are things rows (their kinds moved, kinds.json ledger.moved): written as the store writes them. */
  const Q = [['PT1', 'Maths', 'GCSE', '9', 'AQA', '2015', 'FALSE', 'FALSE'], ['PT1', 'Maths', 'A Level', 'A*', 'OCR', '2017', 'TRUE', 'FALSE'],
    ['PT1', 'Physics', 'Degree', '2:1', 'A University', '2020', 'FALSE', 'TRUE'], ['PT2', 'English', 'A Level', 'B', 'AQA', '2019', 'TRUE', 'FALSE'], ['PT3', 'Old', 'GCSE', 'C', 'X', '2000', 'FALSE', 'FALSE']];
  const QH = ['person_id', 'subject', 'level', 'grade', 'institution', 'completed', 'teach', 'can_teach'];
  const setup = $('const q = read(TAB.qualifications); ' + JSON.stringify(Q.map(r => { const o = {}; QH.forEach((h, i) => { o[h] = r[i]; }); return o; })) + '.forEach(o => addRow(q, o)); clearCache();'
    + ' const f = read(TAB.facts); addRow(f, { who: "PT3", what: "qualification:Chemistry:Degree", value: ' + JSON.stringify(JSON.stringify({ subject: 'Chemistry', level: 'Degree', grade: '1st', institution: 'Y', completed: '2021', teach: 'TRUE', can_teach: 'FALSE' })) + ', as_of: "2026-12-01" });'
    + ' addRow(f, { who: "PT2", what: "age", value: "30", as_of: "2026-12-01" }); clearCache(); return "";');
  if (setup) return ['the book could not be set up: ' + setup];
  if (plant && plant.code) $(plant.code);
  const look = () => $('clearCache(); return JSON.stringify(["PT1", "PT2", "PT3"].map(p => [qualsList_({ person_id: p }), teachesOf_({ person_id: p }), qualsOut({ person_id: p })]));');
  const before = look();
  if (!/Physics/.test(before) || !/Chemistry/.test(before) || /"Old"/.test(before)) return ['the book does not read as set up: ' + before.slice(0, 300)];
  const run = () => $('return migrate_(Object.assign({ id: "quals-facts-7dec", backup: "backup_quals_facts_7dec" }, qualsFactsJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  if (look() !== before) out.push('a list reads differently: ' + look().slice(0, 300) + ' / ' + before.slice(0, 300));
  const left = $('clearCache(); return String(read(TAB.qualifications).rows.length);');
  if (left !== '0') out.push(left + ' qualifications row(s) left');
  const facts = JSON.parse($('clearCache(); return JSON.stringify(read(TAB.facts).rows.map(r => [S(r.who), S(r.what), S(r.value)]));'));
  if (facts.filter(r => r[0] === 'PT3' && r[1].indexOf('qualification') === 0).length !== 1) out.push('the third person\'s facts not kept once');
  if (facts.filter(r => r[1].indexOf('qualification') === 0).length !== 5) out.push(facts.filter(r => r[1].indexOf('qualification') === 0).length + ' qualification facts, not 5');
  if (!facts.some(r => r[0] === 'PT2' && r[1] === 'age' && r[2] === '30')) out.push('another fact changed');
  if (!bk.tabs.backup_quals_facts_7dec || bk.tabs.backup_quals_facts_7dec.v.length < 6) out.push('no backup of each row');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofQualsFacts_();') !== '') out.push('the proof does not hold');
  $('writeQualFacts_("PT2", [{ subject: "English", level: "Degree", grade: "2:1", institution: "Z", completed: "2023", teach: "TRUE", can_teach: "FALSE" }]);');
  const after = JSON.parse($('clearCache(); return JSON.stringify(qualsList_({ person_id: "PT2" }));'));
  if (after.length !== 1 || after[0].board !== 'Z' || after[0].received !== '2023') out.push('a later save did not rewrite the facts: ' + JSON.stringify(after));
  return out;
}
module.exports = { fail: 'qualifications are not facts on the person, or a list moved', pass: 'every qualification a fact on its person on a book(), each list, teaches and form the same, backup first, re-run nothing to do',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'a column dropped', code: 'QUAL_COLS.splice(QUAL_COLS.indexOf("grade"), 1);' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('quals-facts: ' + x)); console.log('quals-facts: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
