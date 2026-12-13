/* @family. — tools/checks/person-parts.js THE BOXES ONE VALUE IS TYPED IN ARE THE SCHEMA'S (13 Dec): schema.json field `parts` (phone,
   date_of_birth, jobs, account.handle), written as PERSON_PARTS by tools/cards-gen.js, gives the backend's PHONE_FIELDS, DOB_FIELDS, JOB_PARTS and
   HANDLE_PARTS exactly as kinds.json person.groups gave them (tools/fixtures/person-parts.json). because: should.once */
'use strict';
function run(read, tracked, plant) {
  const vm = require('vm'), g = require('../lib/backend-vm.js').load(), F = JSON.parse(read('tools/fixtures/person-parts.json')), out = [];
  if (plant && plant.code) vm.runInContext(plant.code, g);
  Object.keys(F).filter(k => k !== '_about').forEach(n => { const v = vm.runInContext(n, g); if (JSON.stringify(v) !== JSON.stringify(F[n])) out.push(n + ' is not as it was: ' + JSON.stringify(v)); });
  return out;
}
module.exports = { run, fail: 'the boxes a value is typed in changed', pass: 'the boxes each value is typed in are the schema\'s, and as they were',
  breaks: [{ what: 'a phone box lost', code: 'PHONE_FIELDS.pop();' }] };
