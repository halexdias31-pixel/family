/* @family. — tools/checks/role-rules.js WHO MAY, AS DATA (thin backend, 7 Dec): every rule settings.json roleRules names is asked somewhere in
   backend/*.gs (ruleHolds_('name') or the rule's own helper), every name asked is a rule there, each rule's terms are a known role or a word
   of the permissions table; and, run as the backend runs on made-up rows, `teaches` holds for a tutor and not for a role called admin (every account is the same, owner 9 Dec), a parent, a
   student or nobody. Planted: the tutor term dropped. because: should.once */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const out = [], root = path.join(__dirname, '../..'), rules = JSON.parse(fs.readFileSync(path.join(root, 'data/settings/settings.json'), 'utf8')).roleRules.value;
  const src = fs.readdirSync(path.join(root, 'backend')).filter(f => f.endsWith('.gs') && !/-gen-|constants/.test(f)).map(f => fs.readFileSync(path.join(root, 'backend', f), 'utf8')).join('\n');
  const asked = [...src.matchAll(/ruleHolds_\('([^']+)'/g)].map(m => m[1]);
  asked.forEach(n => { if (!rules[n]) out.push('the code asks the rule "' + n + '", which settings.json roleRules does not hold'); });
  Object.keys(rules).forEach(n => { if (asked.indexOf(n) < 0) out.push('the rule "' + n + '" is asked by no code'); });
  const B = require('../lib/backend-vm.js').load({ at: true }), $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  const who = { tutor: { person_id: 'P1', role: 'tutor' }, admin: { person_id: 'P2', role: 'admin' }, parent: { person_id: 'P3', role: 'parent' }, student: { person_id: 'P4', role: 'student' } };
  const got = JSON.parse($('const W = ' + JSON.stringify(who) + '; return JSON.stringify(Object.keys(W).map(k => [k, ruleHolds_("teaches", W[k])]).concat([["nobody", ruleHolds_("teaches", null)]]));') || '[]');
  const want = [['tutor', true], ['admin', false], ['parent', false], ['student', false], ['nobody', false]];
  if (JSON.stringify(got) !== JSON.stringify(want)) out.push('teaches holds as ' + JSON.stringify(got));
  /* tutorPending and teachesNow: a tutor who asked and was not said yes to is pending and does not yet teach now (a role called admin included); said yes, teaches now. */
  const P = { asked: { person_id: 'P5', role: 'tutor', listed: 'PENDING' }, yes: { person_id: 'P6', role: 'tutor', listed: 'TRUE' }, adminTick: { person_id: 'P7', role: 'admin, tutor', listed: 'PENDING' }, parent: { person_id: 'P8', role: 'parent' } };
  const g2 = JSON.parse($('const W = ' + JSON.stringify(P) + '; return JSON.stringify(Object.keys(W).map(k => [k, ruleHolds_("tutorPending", W[k]), ruleHolds_("teachesNow", W[k])]));') || '[]');
  const w2 = [['asked', true, false], ['yes', false, true], ['adminTick', true, false], ['parent', false, false]];
  if (JSON.stringify(g2) !== JSON.stringify(w2)) out.push('tutorPending / teachesNow hold as ' + JSON.stringify(g2));
  if ($('return LISTED_PENDING;') !== 'PENDING') out.push('LISTED_PENDING is not the rule\'s own value');
  return out;
}
module.exports = { fail: 'a role rule is not data, or does not hold as said', pass: 'each role rule in settings.json asked by the code and holding as said', run: (t, tr, p) => faults(p),
  breaks: [{ what: 'the pending rule blind to the listed field', code: 'SHARED_SETTINGS.roleRules.tutorPending.all = SHARED_SETTINGS.roleRules.tutorPending.all.filter(t => !t.field);' }, { what: 'the tutor term dropped', code: 'SHARED_SETTINGS.roleRules.teaches.any = SHARED_SETTINGS.roleRules.teaches.any.filter(t => !t.role);' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('role-rules: ' + x)); console.log('role-rules: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
