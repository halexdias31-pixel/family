/* @family. — tools/checks/kind-fields.js A FIELD'S FORM IS THE SCHEMA'S (kind is just a detail, 13 Dec): no kind in data/settings/kinds.json
   declares its own `fields` object; a field's label, default, options and limits are data/settings/schema.json's, laid on the kind by
   tools/lib/schema.js fieldsInto. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const K = JSON.parse(read('data/settings/kinds.json')).kinds || {};
  if (plant && plant.back) K.person.fields = { travel_mode: { def: 'driving' } };
  return Object.keys(K).filter(k => K[k] && K[k].fields && typeof K[k].fields === 'object' && !Array.isArray(K[k].fields))
    .map(k => 'kinds.json ' + k + '.fields says a field\'s form kind by kind: put it in schema.json kinds.' + k + '.fields');
}
module.exports = { run, breaks: [{ what: 'a person field declared on the kind again', back: true }], fail: 'a kind declares its own fields in kinds.json', pass: 'every declared field\'s form is the schema\'s' };
