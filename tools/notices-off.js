/* NOTICES ARE OFF UNTIL THE PERSON TURNS EACH ON (because: should.still; nothing moves unless they chose to watch it): the weekly email's default
   (data/settings/kinds/person.json weekly_email `def`) is false for every role it reaches (backend/constants.gs NOTIFY_KINDS.weekly.roles),
   and a push goes only to a device the person added themselves (backend/push.gs: no device row, no push). */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const defFor = (def, role) => (def && typeof def === 'object' ? (role in def ? def[role] : def['*']) : def);
function faults(person, constants, push) {
  const out = [], def = ((person || {}).weekly_email || {}).def;
  const m = /weekly:\s*\{[^}]*roles:\s*\[([^\]]*)\]/.exec(constants || '');
  const roles = m ? m[1].split(',').map(s => s.replace(/['"\s]/g, '')).filter(Boolean) : [];
  if (!roles.length) out.push('NOTIFY_KINDS.weekly has no roles list to check');
  roles.forEach(r => { if (defFor(def, r) !== false) out.push('weekly_email is on by default for ' + r); });
  if (!/if \(!rows\.length \|\|/.test(push || '')) out.push('push.gs no longer refuses a person with no device of their own');
  return out;
}
function prove() {
  const C = "weekly:    { col: 'weekly_email', roles: ['client'], parents: true,", P = 'if (!rows.length || x) return 0;';
  if (faults({ weekly_email: { def: { client: false, '*': true } } }, C, P).length) throw new Error('notices-off --prove: a good setup was flagged');
  if (!faults({ weekly_email: { def: true } }, C, P).length) throw new Error('notices-off --prove: weekly on by default was not caught');
  if (!faults({ weekly_email: { def: false } }, C, 'return 1;').length) throw new Error('notices-off --prove: push without a device was not caught');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const f = faults(JSON.parse(rd('data/settings/kinds/person.json')).fields, rd('backend/constants.gs'), rd('backend/push.gs'));
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  console.log('notices-off: weekly email and push are off until turned on');
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
