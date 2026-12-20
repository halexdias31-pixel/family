/* @family. — tools/checks/person-groups.js A FIELD'S GROUP IS THE SCHEMA'S (13 Dec): the backend's person groups that schema.json fields name by
   `group` (quote, ages, session, dates; KIND_PAGES.person.groups, laid on by tools/cards-gen.js) are what kinds.json said before
   (tools/fixtures/person-groups.json), exactly; and no group schema.json gives is written in kinds.json too. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const vm = require('vm'), g = require('../lib/backend-vm.js').load(), F = JSON.parse(read('tools/fixtures/person-groups.json')), out = [];
  if (plant && plant.code) vm.runInContext(plant.code, g);
  const G = vm.runInContext('KIND_PAGES.person.groups', g), J = JSON.stringify;
  Object.keys(F).filter(k => k !== '_about').forEach(k => { if (J(G[k]) !== J(F[k])) out.push('the ' + k + ' group is not as it was: ' + J(G[k])); });
  const SK = JSON.parse(read('data/settings/schema.json')).kinds, K = JSON.parse(require('../lib/kinds-text.js').text(read)).kinds;
  if (plant && plant.twice) K.person.groups = { quote: ['rate_per_hour'] };
  Object.keys(SK).forEach(n => Object.values(SK[n].details || {}).forEach(v => { if (v && v.group && ((K[n] || {}).groups || {})[v.group]) out.push('kinds.json ' + n + '.groups.' + v.group + ' says again what schema.json `group` says'); }));
  return [...new Set(out)];
}
module.exports = { run, fail: 'a person field group changed, or is said twice', pass: 'each person field group is the schema\'s, and as it was',
  breaks: [{ what: 'a quote field lost', code: 'KIND_PAGES.person.groups.quote = KIND_PAGES.person.groups.quote.slice(1);' }, { what: 'a group said in kinds.json again', twice: true }] };
