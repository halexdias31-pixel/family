/* @family. — tools/checks/sci-range.js EVERY GENERATED SCIENCE QUANTITY IS A REAL ONE (owner, 25 Dec: "height 9 m, mass 162 kg" for a BMI,
   flux density 70 T, an extension of 136.5 m). Each value a science web question shows or answers (tools/lib/science-derive.js) lies in its
   quantity's range, derived there from the values the hand science questions give it (science-derive ranges(), never a hand list); a count
   is whole. Planted: a BMI height a hundred times over. because: owner (never an impossible value; every fault a permanent check) */
'use strict';
const path = require('path');
function faults(plant) {
  const D = require('../lib/science-derive.js'), all = D.ideas(), R = D.ranges(), W = D.build(), out = [];
  const qs = W.questions.map(q => Object.assign({}, q, { derived: Object.assign({}, q.derived, { nums: (q.derived.nums || []).slice() }) }));
  if (plant === 'tall') { const q = qs.find(x => x.derived.idea === 'body-mass-index'); if (!q) return ['no BMI question to plant in']; const i = q.derived.order.indexOf('height'); q.derived.nums[i] *= 100; }
  const CS = (require('../../data/settings/settings.json').scienceWeb.value.constants) || {};
  let n = 0;
  qs.forEach(q => { const x = all.find(y => y.id === q.derived.idea); if (!x || !(x.p || x.f)) return;
    (q.derived.order || []).forEach((name, i) => { const v = q.derived.nums[i]; if (name in CS) return; n++;
      const pc = x.op === 'per' && (require('../../data/settings/settings.json').scienceWeb.value.quantities[x.q] === '%') && name === x.q;
      const r = R.of(x, name), rr = r && pc ? Object.assign(r.map(y => (y <= 1 ? y * 100 : y)), { whole: false }) : r;
      if (!rr) out.push(q.id + ': the ' + name + ' (' + v + ') has no range: no source question measures it');
      else if (!D.inR(rr, v)) out.push(q.id + ': the ' + name + ' is ' + v + ', outside its real range ' + rr[0] + '–' + rr[1] + (rr.whole ? ' (whole)' : '') + ' — "' + q.text + '"'); }); });
  if (n < 200) out.push('only ' + n + ' science values looked at: the science web stopped making its questions');
  return out;
}
module.exports = { fail: 'a generated science question shows a value outside its quantity\'s real range', pass: 'every generated science value lies in its quantity\'s derived range',
  run: (read, tracked, plant) => faults(plant && plant.p), breaks: [{ what: 'a BMI height a hundred times over', p: 'tall' }] };
if (require.main === module) { const f = faults(process.argv[2] || null); f.forEach(x => console.log('  ' + x)); console.log(f.length ? f.length + ' fault(s)' : 'sci-range: ok'); process.exit(f.length ? 1 : 0); }
