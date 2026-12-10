/* @family. — tools/checks/place-person.js A PLACE IS A PERSON ROW, PROVEN ON A BOOK() FIRST (owner, 10 Dec: a place is an account no one
   signs into): backend/access-job-placePerson10Dec.gs run through migrate_ on an in-memory Ledger holding made-up place rows (a venue, a
   lesson's place, one with no owner), a person row, a lesson at each place, and a place whose id a person row already holds: the job refuses
   the clash, nothing changed; with it gone, every place row becomes kind person with the same id, words, goal, time and fields, its owner its
   shared_with; every place as the old reader saw it is what allPlaces_ reads after; every lesson's placeId resolves; no place row is left; the
   person rows read before (readKind_) are still there the same; backup first; a re-run "nothing to do"; the proof clear after, not before.
   because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js'), { MEET_URL } = require('../lib/made-up.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 10, 10, 0, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const H = V().HEAD, J = JSON.stringify;
  const lesson = (id, pl) => [id, 'lesson', J('Maths'), 'teaching', J(['PO']), '', J({ id, tutorId: 'PO', learnerId: 'PK', placeId: pl, when: '2026-12-14T16:00', minutes: 60 })];
  const rows = [H.things,
    ['PO', 'person', J('Olly'), 'own', J(['PO', '']), '', J({ role: 'admin', last_name: 'Made', handle: 'olly_calm2', email: 'owner@x.invalid' })],
    ['PK', 'person', J('Kit'), 'own', J(['PK', 'PO']), '', J({ role: 'student', last_name: 'Made', handle: 'kit_kind3' })],
    ['V1', 'place', J('Made-up Library'), 'place', J(['PO']), '', J({ venue: true, id: 'V1', address: 'Nowhere', postcode: 'ZZ1 1ZZ', cost_per_hour: 12 })],
    ['PL-home', 'place', J('Home'), 'place', J(['PO']), '', J({ id: 'PL-home', address: '1 Lane', postcode: 'ZZ9 9ZZ' })],
    ['PL-net', 'place', J('Online'), 'place', '[]', '', J({ id: 'PL-net', link: MEET_URL })],
    lesson('L-1', 'V1'), lesson('L-2', 'PL-home'), lesson('L-3', 'PL-net')];
  mk('things', rows.concat([['PK', 'place', J('Clash'), 'place', J(['PO']), '', J({ id: 'PK' })]]));
  mk('events_log', [H.events_log]); mk('items', [H.items]);
  if (plant && plant.pure) $('placePersonCellsPure_ = ' + plant.pure + ';');
  const job = 'return migrate_(Object.assign({ id: "place-person-10dec", backup: "backup_place_person_10dec" }, placePersonJob_()));';
  const clash = $(job);
  if (String(clash).indexOf('place row(s) share an id') < 0) out.push('a place row sharing an id with a person row was not refused: ' + clash);
  if (bk.tabs.things.v.filter(r => r[1] === 'place').length !== 4) out.push('the refused job changed a row');
  mk('things', rows);
  const sorted = o => Object.fromEntries(Object.keys(o).sort().map(k => [k, o[k]]));
  /* THE PLACES AS THE OLD READER SAW THEM: each place row's fields and its name. */
  const was = J(rows.slice(1).filter(r => r[1] === 'place').map(r => sorted(Object.assign(JSON.parse(r[6]), { name: JSON.parse(r[2]) }))));
  const people = () => $('clearCache(); return JSON.stringify(readKind_("person").rows.filter(r => ["PO", "PK"].indexOf(r.person_id) >= 0).map(r => Object.fromEntries(Object.keys(r).filter(k => k !== "_row").sort().map(k => [k, r[k]]))));');
  const p0 = people();
  if (/^threw/.test(p0) || !/Kit/.test(p0)) { out.push('the read before: ' + p0.slice(0, 300)); return out; }
  if (!$('return proofPlacePerson_();')) out.push('the proof was clear before the job');
  const said = $(job);
  if (/threw/.test(String(said)) || !/3 place row/.test(String(said))) { out.push('the job: ' + said); return out; }
  const T = bk.tabs.things.v.slice(1);
  const kinds = T.map(r => r[0] + ':' + r[1]).join(' ');
  if (kinds !== 'PO:person PK:person V1:person PL-home:person PL-net:person L-1:lesson L-2:lesson L-3:lesson') out.push('things after the job: ' + kinds);
  rows.slice(1).filter(r => r[1] === 'place').forEach(r => { const a = T.find(x => x[0] === r[0]) || [];
    [2, 3, 5, 6].forEach(i => { if (String(a[i]) !== String(r[i])) out.push(r[0] + ': its ' + H.things[i] + ' changed: ' + r[i] + ' -> ' + a[i]); });
    const s = JSON.parse(a[4] || '[]'); if (s[0] !== r[0] || (s[1] || '') !== (JSON.parse(r[4])[0] || '')) out.push(r[0] + ': its set is not [its id, its owner]: ' + a[4]); });
  const now = $('clearCache(); return JSON.stringify(allPlaces_().map(p => Object.fromEntries(Object.keys(p).sort().map(k => [k, p[k]]))));');
  if (now !== was) out.push('the places read after are not the places before: ' + was.slice(0, 300) + ' -> ' + now.slice(0, 300));
  const found = $('clearCache(); const P = allPlaces_(); return allLessons_().map(x => S(x.ls.id) + ":" + ((placeFindPure_(P, S(x.ls.placeId), "") || {}).name || "-")).sort().join(" ");');
  if (found !== 'L-1:Made-up Library L-2:Home L-3:Online') out.push('a lesson\'s place is not found after: ' + found);
  const p1 = people();
  if (p1 !== p0) out.push('a person row read differently: ' + p0.slice(0, 300) + ' -> ' + p1.slice(0, 300));
  const asPerson = $('clearCache(); const r = readKind_("person").rows.find(x => x.person_id === "PL-home"); return r ? r.first_name : "none";');
  if (asPerson !== 'Home') out.push('a place is not read as a person row by its id: ' + asPerson);
  if (!bk.tabs.backup_place_person_10dec || bk.tabs.backup_place_person_10dec.v.length < 2) out.push('the backup does not hold the old cells');
  if ($(job) !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofPlacePerson_();') !== '') out.push('the proof is not clear after the job: ' + $('return proofPlacePerson_();'));
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant), breaks: [
  { what: 'the place written as a person with the owner as its person_id', pure: 'r => ({ kind: "person" })' },
  { what: 'the place written as a person under no id of its own', pure: 'r => ({ kind: "person", set: JSON.stringify([null, JSON.parse(r.set || "[]")[0] || null]) })' },
  { what: 'the place left as kind place', pure: 'r => ({ kind: "place", set: JSON.stringify([S(r.id), JSON.parse(r.set || "[]")[0] || null]) })' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('place-person: ' + x));
  console.log('place-person: ' + (f.length ? 'FAIL' : 'every place row a person row, the same id and values; every lesson\'s place found; people the same; clash refused; backup first; re-run a no-op'));
  process.exit(f.length ? 1 : 0);
}
