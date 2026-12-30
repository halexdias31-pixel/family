/* @family. — tools/checks/rel-owner-lazy.js A CHILD'S NAME RULE NEVER READS WHO HOLDS THE SITE (audit, 30 Dec: live, every guest's words call
   spent 1.3 s reading the whole tasks tab for the site's holders, because the names net asked each of 505 people minorName_, which built
   relationsOf_ whole, its `owner` included). backend/people.gs in the vm: minorName_ over a people tab asks siteHolders_ nothing and says the
   same of every row (under 18 by birthday, a named grown-up, said at sign-up); `owner` read is still holdsSite_. Planted: `owner` worked out
   with the rest again; the rule weakened (a named grown-up no longer makes a child). because: should.now+persons */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const out = []; let src = fs.readFileSync(path.join(__dirname, '../../backend/people.gs'), 'utf8');
  if (plant && plant.swap) { if (src.indexOf(plant.swap[0]) === -1) return ['the planted break did not apply: ' + plant.what]; src = src.replace(plant.swap[0], plant.swap[1]); }
  const B = require('../lib/backend-vm.js').load({ at: true, src: { 'people.gs': src } });
  const r = B.$(`(() => { let asked = 0; siteHolders_ = () => { asked++; return [key('p-own')]; };
    const rows = [{ person_id: 'p-own', first_name: 'Ann', last_name: 'Lee', email: 'a@x', date_of_birth: '1980-01-01' },
      { person_id: 'p-kid', first_name: 'Sam', last_name: 'Day', date_of_birth: '2016-05-05' },
      { person_id: 'p-par', first_name: 'Max', last_name: 'Roe', [colName_('parentEmail')]: 'p@x' },
      { person_id: 'p-said', first_name: 'Kai', last_name: 'Ng', [colName_('saidChild')]: 'yes' },
      { person_id: 'p-adult', first_name: 'Bo', last_name: 'Ek', date_of_birth: '1990-02-02' }];
    const kids = rows.map(minorName_); const before = asked; const own = relationsOf_(rows[0]).owner, not = relationsOf_(rows[4]).owner;
    return { kids, before, own, not }; })()`);
  if (r.before) out.push('minorName_ over the people asked who holds the site ' + r.before + ' time(s)');
  if (JSON.stringify(r.kids) !== JSON.stringify([false, true, true, true, false])) out.push('the child rule changed: ' + JSON.stringify(r.kids) + ' (want an adult, a child by birthday, by a named grown-up, by what they said, an adult)');
  if (r.own !== true || r.not !== false) out.push('`owner` read is not holdsSite_ (' + r.own + ', ' + r.not + ')');
  return out;
}
module.exports = { fail: 'a child\'s name rule reads who holds the site, or the rule changed', pass: 'minorName_ reads each person\'s own row alone; `owner` is worked out only when asked',
  run: (t, tr, plant) => faults(plant),
  breaks: [{ what: 'owner worked out with the rest', swap: ['  const out = {\n    teaches:', '  const out = {\n    _o: holdsSite_(row),\n    teaches:'] },
    { what: 'a named grown-up no longer makes a child', swap: ["cared: !!S(row && row[colName_('parentEmail')]) ||", 'cared:'] }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('rel-owner-lazy: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('rel-owner-lazy: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('rel-owner-lazy: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
