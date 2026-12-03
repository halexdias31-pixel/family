/* NOTICES ARE OFF UNTIL THE PERSON TURNS EACH ON (because: should.still; the site never chooses for them): every notice a person may turn off
   (backend/constants.gs NOTIFY_KINDS with a `col`, not `always`) has a default (data/settings/kinds/person.json `def`) of false for every role,
   and a push goes only to a device the person added themselves (backend/push.gs: no device row, no push). The `always` kinds are the
   notices a person can not do without (sign-in, security, a booking's state), so they stay. */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const allOff = def => (def && typeof def === 'object' ? Object.values(def).every(v => v === false) : def === false);
function faults(fields, constants, push) {
  const out = [], cols = [...(constants || '').matchAll(/col:\s*'(\w+)'/g)].map(m => m[1]);
  if (!cols.length) out.push('NOTIFY_KINDS has no optional notice to check');
  cols.forEach(c => { if (!allOff(((fields || {})[c] || {}).def)) out.push(c + ' is on by default for some person'); });
  if (!/if \(!rows\.length \|\|/.test(push || '')) out.push('push.gs no longer refuses a person with no device of their own');
  return out;
}
function prove() {
  const C = "weekly: { col: 'weekly_email', roles: ['client'] }, bookings: { col: 'bookings_email', roles: R },", P = 'if (!rows.length || x) return 0;';
  if (faults({ weekly_email: { def: false }, bookings_email: { def: { client: false } } }, C, P).length) throw new Error('notices-off --prove: a good setup was flagged');
  if (!faults({ weekly_email: { def: false }, bookings_email: { def: { client: false, '*': true } } }, C, P).length) throw new Error('notices-off --prove: booking emails on for teachers was not caught');
  if (!faults({ weekly_email: { def: false }, bookings_email: { def: false } }, C, 'return 1;').length) throw new Error('notices-off --prove: push without a device was not caught');
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const f = faults(JSON.parse(rd('data/settings/kinds/person.json')).fields, rd('backend/constants.gs'), rd('backend/push.gs'));
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  console.log('notices-off: every notice a person may turn off is off until turned on');
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
