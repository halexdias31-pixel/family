/* @family. — tools/checks/places-kind.js A PLACE IS KNOWN BY A POSITIVE FACT, NEVER BY A MISSING LOGIN (owner, 26 Dec: places-kind-26dec took
   people with no login for places and was cut). Run in the backend as it runs (tools/lib/backend-vm.js): a person with no email or PIN (a client,
   a child) stays a person card for a guest; a row whose goal is `place` does not; and no job named places-kind-26dec can run again. Planted: a
   missing login taken for a place; the cut job back in the list. because: should.private+persons */
'use strict';
const fs = require('fs'), path = require('path');
function faults(src) {
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {} }), out = [];
  const payload = { tutors: [], clients: [], everyone: [] };
  B.$('getPeople_')(null, false, null, [{ person_id: 'X-P1', first_name: 'Nologin', last_name: 'Madeup', goal: 'own' },
    { person_id: 'X-P2', first_name: 'Madeup', last_name: 'Hall', goal: B.$('PLACE_GOAL_') }], [], payload);
  const ids = (payload.everybody || []).map(c => c.personId);
  if (ids.indexOf('X-P1') === -1) out.push('a person with no login is not a person card (a missing login taken for a place)');
  if (ids.indexOf('X-P2') !== -1) out.push('a row whose goal is place is a person card');
  if (B.$('MIGRATIONS').some(m => m.id === 'places-kind-26dec')) out.push('the cut job places-kind-26dec can run again');
  return out;
}
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', f), 'utf8');
const BREAKS = [
  { what: 'a missing login taken for a place', src: () => ({ 'get-people.gs': R('get-people.gs').replace('    if (S(r.goal) === PLACE_GOAL_', "    if (!S(r.email) && !S(r.pin)) return;\n    if (S(r.goal) === PLACE_GOAL_") }) },
  { what: 'the cut job back in the list', src: () => ({ 'access-jobs.gs': R('access-jobs.gs').replace('const MIGRATIONS = [\n', "const MIGRATIONS = [\n  { id: 'places-kind-26dec', proof: () => '', change: () => ({}) },\n") }) }];
module.exports = { fail: 'a person with no login is taken for a place, or the cut places job can run again', pass: 'a place is known by its goal or place row only; a person with no login stays a person; the cut job cannot run',
  run: (t, tr, p) => faults(p && p.src ? p.src() : null), breaks: BREAKS };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('places-kind: ' + x));
  const missed = BREAKS.filter(b => !faults(b.src()).length); missed.forEach(b => console.error('places-kind: planted break not caught: ' + b.what));
  console.log('places-kind: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
