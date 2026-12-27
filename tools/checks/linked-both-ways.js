/* @family. — tools/checks/linked-both-ways.js LINKED FAMILY IS SHAREABLE BOTH WAYS, AND ONLY LINKED PEOPLE ARE SUGGESTED (owner, 27 Dec: a
   child typing their linked parent's handle into "Share with…" got "Not found"; an adult's suggestions listed every tutor): backend/people.gs
   sharedProfiles_ is run on a made-up parent and child (the child's row made by the parent) and must give each the other; js/learn.js
   sharePeople_ is run on a payload with a linked and an unlinked tutor and must offer only the linked one. Planted: one direction only; every tutor. */
'use strict';
const vm = require('vm');
const fn = (src, head) => { const i = src.indexOf(head); return i < 0 ? '' : src.slice(i, src.indexOf('\n}', i) + 2); };
const line = (src, head) => { const i = src.indexOf(head); return i < 0 ? '' : src.slice(i, src.indexOf('\nconst ', i + 1)); };
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let pg = read('backend/people.gs'), ln = read('js/learn.js');
  if (p === 'oneway') pg = pg.replace(" || mine.indexOf(pidOf_(r)) !== -1", "");
  if (p === 'nolink') pg = pg.replace(".concat(familyLinked_(me))", "");
  if (p === 'alltutors') ln = ln.replace("(D.tutors || []).filter(t => t && t.linked)", "(D.tutors || [])");
  const rows = [{ person_id: 'PA', made_by: 'PA', shared_with: '' }, { person_id: 'PC', made_by: 'PA', shared_with: '' }, { person_id: 'PX', made_by: 'PX', shared_with: '' },
    { person_id: 'PP', made_by: 'PP', shared_with: '' }, { person_id: 'PK', made_by: 'PK', shared_with: '' }, { person_id: 'PU', made_by: 'PU', shared_with: '' }];
  const links = [{ parent_id: 'PP', child_id: 'PK', accepted_on: '2026-12-27' }, { parent_id: 'PU', child_id: 'PK', accepted_on: '' }];
  const C = { S: x => String(x == null ? '' : x).trim(), pidOf_: r => r.person_id, colName_: k => ({ madeBy: 'made_by', sharedWith: 'shared_with' })[k],
    listOf_: x => String(x || '').split(',').map(y => y.trim()).filter(Boolean), readKind_: k => ({ rows: k === 'family_link' ? links : rows }),
    linkAccepted_: r => !!r.accepted_on, parentIdOf_: r => r.parent_id, childIdOf_: r => r.child_id };
  try { vm.runInNewContext(fn(pg, 'function sharedProfiles_(') + fn(pg, 'function profileSet_(') + fn(pg, 'function familyLinked_(') + '; this.k = sharedProfiles_("PK").map(pidOf_).join(); this.pp = sharedProfiles_("PP").map(pidOf_).join(); this.c = sharedProfiles_("PC").map(pidOf_).join(); this.a = sharedProfiles_("PA").map(pidOf_).join();', C); }
  catch (e) { C.c = C.a = 'throws ' + e.message; }
  if (C.c !== 'PA') out.push('backend/people.gs sharedProfiles_: a child does not get the parent linked to them: ' + C.c);
  if (C.k !== 'PP') out.push('backend/people.gs sharedProfiles_: a child does not get the parent an accepted family link joins them to (and only that one): ' + C.k);
  if (C.pp !== 'PK') out.push('backend/people.gs sharedProfiles_: a parent does not get the child an accepted family link joins them to: ' + C.pp);
  if (C.a !== 'PC') out.push('backend/people.gs sharedProfiles_: a parent does not get their linked child: ' + C.a);
  const D = { DATA: { family: [{ personId: 'PC', title: 'Kid' }], tutors: [{ personId: 'T1', title: 'Linked', linked: true }, { personId: 'T2', title: 'Stranger' }] }, USER: { personId: 'PA' } };
  try { vm.runInNewContext(line(ln, 'const sharePeople_ = ') + '; this.r = sharePeople_().map(p => p.personId).join();', D); } catch (e) { D.r = 'throws ' + e.message; }
  if (D.r !== 'PC,T1') out.push('js/learn.js sharePeople_ does not offer only linked people: ' + D.r);
  return out;
}
module.exports = { run, fail: 'linked people are not shareable both ways, or strangers are suggested', pass: 'linked family is shareable both ways; only linked people are suggested',
  breaks: [{ what: 'one direction only', p: 'oneway' }, { what: 'every tutor suggested', p: 'alltutors' }, { what: 'family links left out', p: 'nolink' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('linked-both-ways: ' + x)); const missed = module.exports.breaks.filter(b => !run(read, null, b).length).map(b => b.what);
  if (missed.length) console.error('linked-both-ways: planted break not caught: ' + missed.join(', '));
  console.log('linked-both-ways: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
