/* @family. — tools/lib/roles-derive.js EACH ROLE'S PERMISSION TIER AND EACH `may` WORD'S RULE, FROM THE FACT IT IS (owner, 2 Dec: everything is made from the facts).
   settings.json `roles.ids` names each role's `fact`, a word of the brute facts (axioms.json, through tools/facts-gate.js words, as W_ does);
   its `tier` is never typed: the keeper (should) holds the last tier; a child (persons: under laws.json's age of majority) the `child` tier;
   a person who never signs in the first; any other adult who signs in (one who looks after a child, a teacher: persons) the `member` tier.
   tools/roles-same.js proves the derived table grants exactly what the typed one did. because: should.private+persons+world:legislation */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const read = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
function derive(roles, factWords, majority) {
  const W = w => (factWords.includes(w) ? w : ''), T = roles.tiers;
  if (!Number.isInteger(majority)) throw new Error('roles-derive: no age of majority in laws.json, so no child');
  const tierOf = (id, r) => {
    const f = W(r.fact);
    if (!f) throw new Error('roles-derive: role ' + id + ' fact "' + r.fact + '" is no word of the brute facts');
    if (f === W('keeper')) return T[T.length - 1];
    if (r.signIn === false) return T[0];
    if (f === W('child')) return W('child');
    return T.find(t => t !== T[0] && t !== W('child') && t !== T[T.length - 1]);
  };
  Object.keys(roles.ids).forEach(id => { roles.ids[id].tier = tierOf(id, roles.ids[id]); });
  /* EACH ROLE'S WORD IS ITS FACT'S OWN (owner, 3 Dec; should: each word in one sense): its label the fact word, never typed. because: should.word */
  Object.keys(roles.ids).forEach(id => { const f = W(roles.ids[id].fact); roles.ids[id].label = f.charAt(0).toUpperCase() + f.slice(1); });
  /* EACH `may` WORD'S RULE FROM ITS FACT (should: who may see what; persons: a child, an adult, a teacher). because: should.private+persons */
  const roleOf = f => roles.ids[Object.keys(roles.ids).find(id => roles.ids[id].fact === f)];
  const mayBeChild = [W('child'), T[0]], adults = T.filter(t => !mayBeChild.includes(t));
  const rule = {
    [W('keeper')]: m => Object.assign({ tiers: [roleOf(W('keeper')).tier] }, m.one ? { owner: true } : {}),
    [W('teacher')]: () => ({ rank: roleOf(W('teacher')).rank }),
    [W('person')]: () => ({ notTiers: [T[0]] }),
    [W('adult')]: () => ({ tiers: adults }),
    [W('child')]: () => ({ notTiers: mayBeChild })
  };
  Object.keys(roles.may).filter(w => w !== '_about').forEach(w => {
    const m = roles.may[w], f = typeof m.fact === 'string' && W(m.fact);
    if (!f || !rule[f]) throw new Error('roles-derive: may word ' + w + ' fact "' + m.fact + '" gives no rule');
    roles.may[w] = rule[f](m);
  });
  return roles;
}
/* THE ROLES AS THE SITE USES THEM: settings.json's, each tier derived. */
const derived = roles => derive(roles, require('../facts-gate.js').words(read('data/settings/axioms.json')), (read('data/settings/laws.json').laws.majority || {}).age);
module.exports = { derive, derived };
