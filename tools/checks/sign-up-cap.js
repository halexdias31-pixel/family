/* @family. — tools/checks/sign-up-cap.js A CAP ON SIGN-UPS (security review, 22 Dec): in the backend VM, signUpCapped_ lets the cap's number of
   sign-ups through in one hour and refuses the next, and a new hour starts the count again; postSignUp_ asks it before anything else.
   Planted: the cap never over; postSignUp_ not asking it. because: site.holds */
'use strict';
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..');
function run(read, tracked, plant) {
  const rd = f => { const t = fs.readFileSync(path.join(R, f), 'utf8'); return plant && plant.file === f ? plant.edit(t) : t; }, src = {}, out = [];
  if (plant) src[plant.file.replace(/^backend\//, '')] = rd(plant.file);
  const B = require('../lib/backend-vm.js').load({ at: true, src });
  const r = B.$('(() => { let raw = null, ok = 0; for (let i = 0; i < 40; i++) { const c = signUpCapped_(raw, 7, AUTH.SIGN_UPS_HOUR); if (!c.over) { ok++; raw = c.next; } } return [ok - AUTH.SIGN_UPS_HOUR, signUpCapped_(raw, 8, AUTH.SIGN_UPS_HOUR).over]; })()');
  if (r[0] !== 0) out.push('signUpCapped_ let ' + r[0] + ' more or fewer sign-ups through in one hour than the cap');
  if (r[1]) out.push('a new hour does not start the count again');
  if (!/function postSignUp_\(body, action, began\) \{\n  if \(signUpCapHit_\(\)\)/.test(rd('backend/post-signin.gs'))) out.push('postSignUp_ does not ask the cap first');
  return out;
}
module.exports = { run, fail: 'sign-ups are not capped per hour', pass: 'sign-ups are capped per hour, site-wide',
  breaks: [{ what: 'cap never over', file: 'backend/post-signin.gs', edit: t => t.replace('over: n >= cap', 'over: false') },
    { what: 'not asked', file: 'backend/post-signin.gs', edit: t => t.replace('  if (signUpCapHit_()) return', '  if (false) return') }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('sign-up-cap: ' + x)); const caught = module.exports.breaks.map(b => [b.what, run(null, null, b).length]);
  console.log('sign-up-cap: ' + (o.length ? 'FAIL' : module.exports.pass), JSON.stringify(caught)); process.exit(o.length || caught.some(c => !c[1]) ? 1 : 0); }
