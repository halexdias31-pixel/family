#!/usr/bin/env node
/* @family. — tools/flat-facts.js THE FIVE FLATTENINGS HOLD (owner, 3 Dec): (1) the fact site.holds names two kinds only, a thing and a record,
   and every kind's `is` (data/settings/kinds/*.json) is one of them, a booking kind a record; (2) should.private is one rule by a thing's set,
   with no clause per relation; (3) an alert is a shared thing: no kind is a channel's own (`is` never names a way of sending); (4) money is a
   part of an agreement and no child is in its set (settings.json roles.may.prices names the fact word child, withheld from any tier that may be a child); (5) one time model: a thing's time
   is a day and a part of it as the person has it, and the keeper's parts are derived (tools/keeper-day.js). --prove breaks each and fails
   unless each break is caught, so the facts hold. because: site.holds+should.private+keeper */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
function faults(A, kinds, settings) {
  const out = [], holds = String((A.site || {}).says || ''), priv = String((A.should || {}).says || '');
  const first = holds.slice(holds.indexOf(':') + 1).split('. ')[0].replace(/\([^()]*\)/g, '');
  if (!/^\s*a thing, and a record\s*\.?$/.test(first)) out.push('site.holds does not name exactly two kinds, a thing and a record');
  Object.keys(kinds).forEach(k => { const is = kinds[k].is; if (is !== 'thing' && is !== 'record') out.push(k + ': is ' + JSON.stringify(is) + ', not thing or record');
    if (/book/.test(k) && is !== 'record') out.push(k + ': a booking kind that is not a record'); });
  if (!/only to the persons in its set/.test(priv) || /for those who look after them, what looking after them needs/.test(priv)) out.push('should.private is not the one set rule');
  if (!/An alert \(that is, a thing made known to the persons in its set\)/.test(holds)) out.push('site.holds does not say an alert is a shared thing');
  if (!/the money agreed in it is one of its parts/.test(holds) || !/No child is in the set of money/.test(String((A.keeper || {}).says))) out.push('money is not a part of an agreement with no child in its set');
  const p = (((settings || {}).roles || {}).may || {}).prices || {};
  if (p.fact !== 'child' && (p.notTiers || []).indexOf('child') < 0) out.push('settings.json roles.may.prices lets a child see money');
  if (!/a day and a part of that day as each person in its set has it/.test(holds) || !(settings || {}).keeperDay) out.push('no one time model (a day and the person\'s day part; settings.json keeperDay)');
  return out;
}
function load() { const kinds = {}; fs.readdirSync(path.join(ROOT, 'data/settings/kinds')).filter(n => n.endsWith('.json')).forEach(n => { kinds[n.slice(0, -5)] = J('data/settings/kinds/' + n); });
  return [J('data/settings/axioms.json'), kinds, require('./lib/one-settings.js').values()]; }
function prove() {
  const [A, K, S] = load(), c = o => JSON.parse(JSON.stringify(o));
  if (faults(A, K, S).length) return; /* the live run reports it */
  const breaks = [
    () => { const a = c(A); a.site.says = a.site.says.replace('a thing, and a record', 'a thing, a lesson, and a record'); return [a, K, S]; },
    () => { const k = c(K); k.booking.is = 'booking'; return [A, k, S]; },
    () => { const a = c(A); a.should.says = a.should.says.replace('only to the persons in its set', 'only to those it is for'); return [a, K, S]; },
    () => { const a = c(A); a.site.says = a.site.says.replace('An alert (that is', 'An email (that is'); return [a, K, S]; },
    () => { const s = c(S); s.roles.may.prices = { fact: 'person' }; return [A, K, s]; },
    () => { const s = c(S); delete s.keeperDay; return [A, K, s]; }];
  breaks.forEach((b, i) => { if (!faults(...b()).length) throw new Error('flat-facts --prove: break ' + (i + 1) + ' was not caught'); });
}
if (require.main === module) {
  if (process.argv.includes('--prove')) prove();
  const f = faults(...load());
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  console.log('flat-facts: two kinds, one set rule, alerts shared, money in agreements, one time model');
}
module.exports = { faults };
// @check --prove (tools/check.js runs it in CI)
