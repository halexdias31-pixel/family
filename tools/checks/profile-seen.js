/* @family. — tools/checks/profile-seen.js A PROFILE IS SEEN ONLY BY THOSE IT IS SHARED WITH (owner, 9 Dec: every account is the same; no role
   or relationship opens anything). Run in the backend as it runs (tools/lib/backend-vm.js): the one door (items.gs taskMaySee_) opens a
   person's profile to themselves and to those on its `shared_with`, and to nobody else, a parent, a tutor or a child included; a person's
   facts (get-people.gs factsFor_) go only to those it is shared with; no role-chosen list of children is sent (peopleChild_ gone). Each
   break is planted and must be caught. because: should.private+persons */
'use strict';
let B;
function faults(text, plant) {
  B = B || require('../lib/backend-vm.js').load();
  const P = plant || {}, out = [];
  const see = P.see || B.$('(spec, row, v) => taskMaySee_(spec, row, v)'), spec = B.$('taskKind_("person")');
  const shared = P.shared || B.$('profileSharedWith_');
  const V = (id, x) => Object.assign({ row: { person_id: id }, id, admin: false, owner: false, child: false, staff: false, family: [] }, x || {});
  const row = { person_id: 'PC', shared_with: ['PP', 'PT'] };
  if (!see(spec, row, V('PC'))) out.push('a person does not see their own profile');
  if (!see(spec, row, V('PP')) || !see(spec, row, V('PT'))) out.push('one a profile is shared with does not see it');
  if (see(spec, row, V('PX', { staff: true }))) out.push('a profile is seen without sharing (by a tutor\'s role)');
  if (see(spec, row, V('PY', { family: ['PC'], reach: { PC: ['family'] } }))) out.push('a profile is seen without sharing (by a family relation)');
  if (see(spec, row, V('PZ', { child: true }))) out.push('a profile is seen without sharing (by a child)');
  if (shared({ person_id: 'PX' }, row) || !shared({ person_id: 'PP' }, row) || !shared({ person_id: 'PC' }, row)) out.push('profileSharedWith_ does not answer by the profile\'s set');
  const gp = P.gp != null ? P.gp : text('backend/get-people.gs');
  if (/function peopleChild_|maySeeChildren/.test(gp)) out.push('get-people.gs sends a list of children chosen by who the viewer is');
  const ff = (/function factsFor_\([\s\S]*?\n}\n/.exec(gp) || [''])[0];
  if (!/profileSharedWith_\(viewer, r\)/.test(ff) || /isChild_|whoMay_|teaches_|bookedCircles_/.test(ff)) out.push('factsFor_ sends a person\'s facts by role or relation, not by sharing');
  return out;
}
module.exports = {
  fail: 'a profile is seen without being shared, or by a role or relation',
  pass: 'a profile is seen by its person and those it is shared with, nobody else; facts likewise; no role-chosen list of children',
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'a tutor\'s role opens a profile', see: (spec, row, v) => v.staff || [row.person_id].concat(String(row.shared_with || '').split(',')).indexOf(v.id) !== -1 },
    { what: 'facts by role', gp: 'function factsFor_(viewer) {\n  if (isChild_(viewer)) return null;\n}\n' },
    { what: 'children listed by role', gp: 'function peopleChild_(r, maySeeChildren) {}\nfunction factsFor_(viewer) {\n  profileSharedWith_(viewer, r)\n}\n' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('profile-seen: ' + x));
  const caught = module.exports.breaks.every(b => faults(R, b).length); if (!caught) console.error('profile-seen: a planted break was not caught');
  console.log('profile-seen: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
