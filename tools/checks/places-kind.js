/* @family. — tools/checks/places-kind.js A PLACE KEPT AS A PERSON IS MARKED A PLACE (owner, 26 Dec; backend/access-job-placesKind26Dec.gs): run in the
   backend as it runs (tools/lib/backend-vm.js), the job picks each tasks row of kind person with goal own that nobody signs into, and no other
   row (a person who signs in, a task); it writes only the place goal; and a row so marked is no person card (get-people.gs getPeople_).
   Planted: a person who signs in taken for a place; the job writing more than the goal. because: should.private+should.safe */
'use strict';
const ROWS = [{ id: 'X-P1', kind: 'person', goal: 'own', words: '"Madeup Hall"' }, { id: 'X-P2', kind: 'person', goal: 'own', words: '"Madeup Person"', extras: '{"email":"a@example.invalid"}' },
  { id: 'X-P3', kind: 'task', goal: 'own', words: '"A task"' }, { id: 'X-P4', kind: 'person', goal: '', words: '"Madeup Other"' }];
function faults(src) {
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {} }), out = [];
  const job = B.$('placesKindJob_')(), p = job.parts[0], picked = p.from({ rows: ROWS }).map(r => r.id);
  if (picked.join() !== 'X-P1') out.push('the job picks ' + JSON.stringify(picked) + ', not just the place kept as a person');
  const set = p.to(ROWS[0]); if (JSON.stringify(set) !== JSON.stringify({ goal: B.$('PLACE_GOAL_') })) out.push('the job writes ' + JSON.stringify(set) + ', not only the place goal');
  const payload = { tutors: [], clients: [], everyone: [] };
  B.$('getPeople_')(null, false, null, [{ person_id: 'X-P1', first_name: 'Madeup', last_name: 'Hall', goal: B.$('PLACE_GOAL_') }], [], payload);
  if ((payload.everybody || []).length) out.push('a row marked a place is still a person card');
  return out;
}
const R = () => require('fs').readFileSync(require('path').join(__dirname, '..', '..', 'backend', 'access-job-placesKind26Dec.gs'), 'utf8');
const plant = (a, b) => ({ 'access-job-placesKind26Dec.gs': R().replace(a, b) });
const BREAKS = [{ what: 'a person who signs in taken for a place', src: () => plant('!S(d.email) && !S(d.pin)', 'true') },
  { what: 'the job writes more than the goal', src: () => plant('to: () => ({ goal: PLACE_GOAL_ })', "to: () => ({ goal: PLACE_GOAL_, words: '' })") }];
module.exports = { fail: 'the places job picks the wrong rows or writes more than the goal', pass: 'the places job marks only places kept as people, only their goal',
  run: (t, tr, p) => faults(p && p.src ? p.src() : null), breaks: BREAKS };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('places-kind: ' + x));
  const missed = BREAKS.filter(b => !faults(b.src()).length); missed.forEach(b => console.error('places-kind: planted break not caught: ' + b.what));
  console.log('places-kind: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
