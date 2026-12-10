/* @family. — tools/checks/tutor-person.js A TUTOR IS A PERSON, PROVEN ON A BOOK() FIRST (owner, 10 Dec: everything is a task or a person):
   backend/access-job-tutorPerson10Dec.gs run through migrate_ on an in-memory Ledger holding a made-up tutor row (kind tutor, its words its
   title as the old tutor shape kept them), a person row and a tutor row whose id a person row already holds: the job refuses the clash; with it
   gone, the tutor row becomes kind person, the same id; every people row reads the same before and after (readKind_), and so does a guest's
   payload's tutors; backup first; a re-run "nothing to do"; the proof clear after and not before. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 10, 10, 0, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const H = V().HEAD;
  const tess = { person_id: 'PT', role: 'tutor', first_name: 'Tess', last_name: 'Made', handle: 'tess_kind1', rate_per_hour: 30, max_students: 4, min_students: 1, listed: 'TRUE', city: 'London', shared_with: 'PO' };
  const rows = [H.things,
    ['PT', 'tutor', JSON.stringify('Tess Made'), 'teaching', '', '', JSON.stringify(tess)],
    ['PO', 'person', JSON.stringify('Olly'), 'own', JSON.stringify(['PO', '']), '', JSON.stringify({ role: 'admin', last_name: 'Made', handle: 'olly_calm2', email: 'owner@x.invalid' })],
    ['PL', 'person', JSON.stringify('Lou'), 'own', JSON.stringify(['PL', 'PO']), '', JSON.stringify({ role: 'student', last_name: 'Made', handle: 'lou_kind3' })]];
  mk('things', rows.concat([['PL', 'tutor', JSON.stringify('Lou Made'), 'teaching', '', '', JSON.stringify({ person_id: 'PL', role: 'tutor', first_name: 'Lou' })]]));
  mk('events_log', [H.events_log]); mk('items', [H.items]);
  if (plant && plant.pure) $('tutorPersonCellsPure_ = ' + plant.pure + ';');
  const job = 'return migrate_(Object.assign({ id: "tutor-person-10dec", backup: "backup_tutor_person_10dec" }, tutorPersonJob_()));';
  const clash = $(job);
  if (!/share an id with a person row/.test(String(clash))) out.push('a tutor row sharing an id with a person row was not refused: ' + clash);
  if (bk.tabs.things.v.filter(r => r[1] === 'tutor').length !== 2) out.push('the refused job changed a row');
  mk('things', rows);
  const view = () => $('clearCache(); FIRST_LESSONS_ = null; const p = readKind_("person").rows.map(r => Object.fromEntries(Object.keys(r).filter(k => k !== "_row").sort().map(k => [k, r[k]])));'
    + ' let t; try { t = getBuild_({}, false, null, () => null, () => {}).payload.tutors; } catch (e) { t = "threw: " + e.message; } return JSON.stringify({ p, t });');
  const before = view();
  if (/^threw/.test(before) || !/Tess/.test(before)) { out.push('the read before: ' + before.slice(0, 300)); return out; }
  if (!$('return proofTutorPerson_();')) out.push('the proof was clear before the job');
  const said = $(job);
  if (/threw/.test(String(said)) || !/1 tutor row/.test(String(said))) { out.push('the job: ' + said); return out; }
  const kinds = bk.tabs.things.v.slice(1).map(r => r[0] + ':' + r[1]).join(' ');
  if (kinds !== 'PT:person PO:person PL:person') out.push('things after the job: ' + kinds);
  const after = view();
  if (after !== before) out.push('a read changed: ' + before.slice(0, 400) + ' -> ' + after.slice(0, 400));
  if (!bk.tabs.backup_tutor_person_10dec || bk.tabs.backup_tutor_person_10dec.v.length < 2) out.push('the backup does not hold the old cells');
  if ($(job) !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofTutorPerson_();') !== '') out.push('the proof is not clear after the job');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), breaks: [{ what: 'the title dropped as the row is written as a person', pure: '(r, from, to) => { const c = Object.assign({ kind: "person" }, itemCells_(to, itemFields_(from, r))); const f = JSON.parse(c.fields); delete f.title; c.fields = JSON.stringify(f); return c; }' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('tutor-person: ' + x));
  console.log('tutor-person: ' + (f.length ? 'FAIL' : 'every tutor row a person row, the same id and values; people and the tutors payload the same; clash refused; backup first; re-run a no-op'));
  process.exit(f.length ? 1 : 0);
}
