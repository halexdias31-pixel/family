/* @family. — tools/checks/person-show.js WHICH PEOPLE FIELDS A VIEWER MAY BE SENT IS THE SCHEMA'S (13 Dec): person.sheet.show, laid on from
   schema.json fields marked `show` (tools/lib/schema.js showInto), is the set kinds.json listed before (tools/fixtures/person-show.json; items.gs
   reads it by indexOf, so order is not behaviour); and kinds.json does not list it again. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const F = JSON.parse(read('tools/fixtures/person-show.json')).show, raw = JSON.parse(require('../lib/kinds-text.js').text(read)), out = [];
  let got = require('../lib/kinds-src.js').kindsJson().kinds.person.sheet.show || [];
  if (plant && plant.drop) got = got.slice(1);
  if (plant && plant.again) raw.kinds.person.sheet.show = ['person_id'];
  const set = a => JSON.stringify([...a].sort());
  if (set(got) !== set(F)) out.push('person.sheet.show is not the set it was: ' + JSON.stringify(got));
  if ((raw.kinds.person.sheet || {}).show) out.push('kinds.json person.sheet.show lists again what schema.json `show` says');
  return out;
}
module.exports = { run, fail: 'the people fields a viewer may be sent changed, or are listed twice', pass: 'the people fields a viewer may be sent are the schema\'s, and as they were',
  breaks: [{ what: 'a shown field lost', drop: true }, { what: 'listed in kinds.json again', again: true }] };
