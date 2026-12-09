/* @family. — tools/checks/profile-share.js PROFILES SHARED BEFORE ROLES GO (owner, 9 Dec: every account is the same; a profile is seen only by
   those it is shared with). Run in the backend as it runs (tools/lib/backend-vm.js), over made-up people: backend/access-job-profileShare9Dec.gs
   gives each profile the owner's account, both ends of each family link and each lesson's tutor (for its learners and payer), takes nobody
   off, never shares a profile with its own person, and leaves a stranger out. Each break is planted and must be caught. because: should.safe+persons */
'use strict';
let B;
function faults(text, plant) {
  B = B || require('../lib/backend-vm.js').load();
  const P = plant || {}, want = P.want || B.$('profileShareWantPure_'), cell = P.cell || B.$('profileShareCellPure_'), out = [];
  const people = [{ id: 'PO', owner: true, only: true }, { id: 'PT' }, { id: 'PP' }, { id: 'PC' }, { id: 'PS' }, { id: 'PX' }];
  const links = [{ parent: 'PP', child: 'PC', state: 'accepted' }, { parent: 'PX', child: 'PS', state: 'refused' }];
  const lessons = [{ tutor: 'PT', learners: ['PC'], payer: 'PP' }];
  const w = want(people, links, lessons), has = (p, q) => (w[p] || []).indexOf(q) !== -1;
  if (w.PO || !people.every(p => p.owner || has(p.id, 'PO'))) out.push('a profile is not shared with the owner\'s account');
  if (has('PC', 'PC')) out.push('a profile is shared with its own person');
  if (!has('PC', 'PP')) out.push('a parent loses their child\'s profile (the family link is not shared)');
  if (!has('PP', 'PC')) out.push('a child loses their parent\'s profile');
  if (!has('PC', 'PT') || !has('PP', 'PT')) out.push('a tutor loses a learner\'s or payer\'s profile');
  if (has('PS', 'PX') || has('PX', 'PS')) out.push('a refused family link shares a profile');
  if (has('PC', 'PX') || has('PT', 'PC')) out.push('a profile is shared with someone with no link to it');
  if (cell('PZ,PO', ['PO', 'PT']) !== 'PZ,PO,PT') out.push('profileShareCellPure_ takes someone off, or doubles one: ' + cell('PZ,PO', ['PO', 'PT']));
  return out;
}
module.exports = {
  fail: 'a needed profile would disappear when only sharing opens profiles, or one is shared too widely',
  pass: 'each profile shared with the owner\'s account, both ends of its family links and its lessons\' tutors; nobody taken off',
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'family links ignored', want: (people, links, lessons) => { const o = {}; people.forEach(p => { o[p.id] = p.owner ? [] : ['PO']; }); lessons.forEach(l => [].concat(l.learners, l.payer).forEach(x => o[x].push(l.tutor))); return o; } },
    { what: 'someone taken off', cell: (have, want) => (want || []).join(',') }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('profile-share: ' + x));
  const caught = module.exports.breaks.every(b => faults(R, b).length); if (!caught) console.error('profile-share: a planted break was not caught');
  console.log('profile-share: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
