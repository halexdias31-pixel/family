/* @family. — tools/checks/person-edit.js WHO MAY EDIT A PERSON'S FIELD IS THE SCHEMA'S (13 Dec: the profile page layouts went): the backend's
   PROFILE_EDITABLE, PROFILE_READONLY and venue fields, derived from data/settings/schema.json kinds.person.details `edit` (constants.gs editOf_),
   are the lists the layouts gave (tools/fixtures/person-edit.json): editable and readonly exactly, venue as a set. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const vm = require('vm'), g = require('../lib/backend-vm.js').load(), F = JSON.parse(read('tools/fixtures/person-edit.json')), out = [];
  if (plant && plant.code) vm.runInContext(plant.code, g);
  const got = vm.runInContext("({ editable: [...new Set([].concat(editOf_('tutor'), editOf_('client'), editOf_('student')))], readonly: editOf_('admin'), venue: editOf_('venue') })", g);
  const live = vm.runInContext('({ editable: PROFILE_EDITABLE, readonly: PROFILE_READONLY, venue: VENUE_FIELDS })', g), J = JSON.stringify, set = a => J([...a].sort());
  ['editable', 'readonly'].forEach(k => { if (J(got[k]) !== J(F[k]) || J(live[k]) !== J(F[k])) out.push(k + ' is not as it was: ' + J(got[k]).slice(0, 200)); });
  if (set(got.venue) !== set(F.venue) || set(live.venue) !== set(F.venue)) out.push('venue fields are not as they were: ' + J(got.venue));
  return out;
}
module.exports = { run, fail: 'who may edit a person\'s field changed', pass: 'who may edit a person\'s field is the schema\'s, and as it was',
  breaks: [{ what: 'role editable by its person', code: "PERSON_EDIT.tutor = PERSON_EDIT.tutor.concat('role');" }, { what: 'a venue field lost', code: 'PERSON_EDIT.venue = PERSON_EDIT.venue.slice(1);' }] };
