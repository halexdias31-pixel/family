/* @family. — tools/checks/everybody-listed.js EVERYBODY IS LISTED (owner, 25 Dec): every person's card goes to every viewer, a signed-out
   guest and a child included; no per-person switch (the old `listed` cell) hides one. Each card says only what its person made public, and
   a guest is told each person's first name alone (owner, 26 Dec). Run in the backend as it runs (tools/lib/backend-vm.js): getPeople_ (get-people.gs) for a guest
   over made-up rows, none with a `listed` cell. Planted: the listed flag hiding someone again; a private fact on a card; a child shown by
   their whole name. because: owner+should.private+persons */
'use strict';
const PUBLIC = ['personId', 'title', 'handle', 'role', 'shared_with'];
const ROWS = [
  { person_id: 'P-L1', first_name: 'Ada', last_name: 'Madeup', handle: 'ada1', email: 'ada@example.invalid', phone: '07000000001', address: '1 Madeup Road', postcode: 'ZZ1 1ZZ', date_of_birth: '1980-01-01' },
  { person_id: 'P-L2', first_name: 'Kit', last_name: 'Privatesurname', handle: 'kit2', email: 'kit@example.invalid', phone: '07000000002', address: '2 Madeup Road', postcode: 'ZZ2 2ZZ', date_of_birth: '2016-05-05' },
  { person_id: 'P-L3', first_name: 'Bo', last_name: 'Madeup', handle: 'bo3', said_child: 'yes', notes: 'a private note' },
  { person_id: 'P-L4', first_name: 'Cy', last_name: 'Unknownage', handle: 'cy4', town: 'Secrettown', rate: '41', listed: 'TRUE', date_of_birth: '1975-02-02' },
  { person_id: 'P-L5', first_name: 'Di', last_name: 'Noagegiven', handle: 'di5' },
  { person_id: 'P-T1', first_name: 'Walkadultzz', last_name: '', handle: 'walk1', came_from: 'sweep-test' },
  { person_id: 'Q-H1', first_name: 'Someones', last_name: 'home', handle: 'home1', goal: 'place', address: '7 Hidden Close' }];
const
  ROWS_PLACE_BY_ID = { person_id: 'Q-H2', first_name: 'Madeup', last_name: 'Community Hall', handle: 'hall2' };
ROWS.push(ROWS_PLACE_BY_ID);
const PLACES = ['Q-H1', 'Q-H2'], TESTS = ['P-T1']; /* a walk's made-up account (backend/people-sweep.gs SWEEP_CAME): on nobody's Person step */
const SECRETS = ['Hidden Close', 'Secrettown', 'Noagegiven', 'example.invalid', '0700000000', 'Madeup Road', 'ZZ', 'Privatesurname', 'a private note', '2016-05-05', '1980-01-01'];
function faults(src) {
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {} }), out = [];
  B.$('placeImg_ = () => ({ rows: [{ kind: "person", id: "Q-H2", goal: "place" }] })'); /* the one place row this check keeps */
  const payload = { tutors: [], clients: [], everyone: [] };
  try { B.$('getPeople_')(null, false, null, ROWS.map(r => Object.assign({}, r)), [], payload); } catch (e) { return ['getPeople_ threw for a guest: ' + e.message]; }
  const cards = [].concat(payload.tutors || [], payload.everybody || []), by = {};
  cards.forEach(c => { by[c.personId] = c; });
  TESTS.forEach(id => { if (by[id]) out.push('a walk\'s made-up account (' + id + ') is on the Person step'); });
  ROWS.filter(r => PLACES.indexOf(r.person_id) === -1 && TESTS.indexOf(r.person_id) === -1).forEach(r => { if (!by[r.person_id]) out.push('a person (' + r.person_id + ') has no card for a signed-out viewer: something hides them'); });
  (payload.everybody || []).forEach(c => { const extra = Object.keys(c).filter(k => PUBLIC.indexOf(k) === -1); if (extra.length) out.push('a card carries a detail its person never made public: ' + extra.join(', ')); });
  const said = JSON.stringify(cards);
  SECRETS.forEach(s => { if (said.indexOf(s) !== -1) out.push('a private fact is on a card ("' + s + '")'); });
  PLACES.forEach(id => { if (by[id]) out.push('a place (' + id + ') is on the Person step as "' + by[id].title + '"'); });
  if ((payload.tutors || []).length) out.push('a signed-out viewer is sent tutor profiles (town, rate, quals, photos...), facts nobody marked public');
  /* A GUEST IS TOLD A FIRST NAME ONLY (owner, 26 Dec), an adult's too */
  ['P-L1', 'P-L2', 'P-L3', 'P-L4', 'P-L5'].forEach(id => { const c = by[id], r = ROWS.find(x => x.person_id === id); if (c && c.title !== r.first_name) out.push('a person (' + id + ') is shown to a guest as "' + c.title + '", more than their first name'); });
  (payload.everybody || []).forEach(c => { if ([].concat(c.shared_with || []).indexOf(B.$('TASK_STORE_KINDS.guest')) === -1) out.push('a card (' + c.personId + ') is not shared with the guest account, so a signed-out viewer is never shown it'); });
  return out;
}
const GP = () => require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'backend', 'get-people.gs'), 'utf8');
const plant = (a, b) => ({ 'get-people.gs': GP().replace(a, b) });
const BREAKS = [
  { what: 'the listed flag hides someone again', src: () => plant('    if (!meAsked) (payload.everybody', "    if (norm(r.listed) !== 'true') return;\n    if (!meAsked) (payload.everybody") },
  { what: 'a private fact on a card', src: () => plant("role: ROLE_LABEL, shared_with", "role: ROLE_LABEL, email: S(r.email), shared_with") },
  { what: 'a card not opened to the guest', src: () => plant('shared_with: [S(TASK_STORE_KINDS.guest)]', 'shared_with: []') },
  { what: 'a place shown as a person', src: () => plant('    if (S(r.goal) === PLACE_GOAL_ || placeIds[pidOf_(r)]) return;\n', '') },
  { what: 'a place known by its id shown as a person', src: () => plant("S(r.goal) === PLACE_GOAL_ || ", '') },
  { what: 'a guest sent tutor profiles', src: () => plant('    if (!meAsked) (payload.everybody', '    if (false) (payload.everybody') },
  { what: 'a walk\'s made-up account listed', src: () => plant("    if (S(r[colName_('cameFrom')]) === SWEEP_CAME && ", '    if (false && ') },
  { what: 'a guest shown more than a first name', src: () => plant('title: guest ? kidFirst_(r) : publicName_(r),', 'title: personDisplayName(r),') }];
module.exports = {
  fail: 'a person is hidden, a private fact shows on a card, or a child shows more than their first name',
  pass: 'everybody is listed, each card public facts only, an under-18 by first name',
  run: (text, tracked, p) => faults(p && p.src ? p.src() : null),
  breaks: BREAKS,
};
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('everybody-listed: ' + x));
  const missed = BREAKS.filter(b => !faults(b.src()).length); missed.forEach(b => console.error('everybody-listed: planted break not caught: ' + b.what));
  console.log('everybody-listed: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0);
}
