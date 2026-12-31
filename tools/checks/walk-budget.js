/* @family. — tools/checks/walk-budget.js THE WALK STOPS AT ITS BUDGET AND AT NOTHING ELSE (tools/lib/walk-budget.js): with screens queued it walks
   on inside budgetS whatever the count, stops once budgetS is spent, and stops with none queued. Planted: the budget dropped. because: should.now */
'use strict';
const PLANTS = { nobudget: t => t.replace(' && now - T0 < L.budgetS * 1000', '') };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0); let t = read('tools/lib/walk-budget.js'); if (plant) t = PLANTS[plant](t);
  const m = { exports: {} }; new Function('module', 'require', t)(m, require); const { goOn } = m.exports, L = { budgetS: require('../walk-signed-limits.json').budgetS }, out = [];
  if (!goOn(500, 0, 1000, L)) out.push('the walk stopped early with screens queued and time left');
  if (goOn(500, 0, L.budgetS * 1000 + 1, L)) out.push('the walk went on past its budget');
  if (goOn(0, 0, 1000, L)) out.push('the walk went on with nothing queued');
  if (!/WB\.goOn\(queue\.length, T0, Date\.now\(\), L\)/.test(read('tools/walk-signed.js'))) out.push('tools/walk-signed.js does not walk by goOn');
  return out; }
module.exports = { run, fail: 'the walk is not bound by its time budget alone', pass: 'the walk walks until its budget is spent, and no further', breaks: [{ what: 'the budget dropped', p: 'nobudget' }] };
