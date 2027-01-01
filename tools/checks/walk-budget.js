/* @family. — tools/checks/walk-budget.js THE WALK STOPS AT ITS BUDGET AND AT NOTHING ELSE (tools/lib/walk-budget.js): with screens queued it walks
   on inside budgetS whatever the count, stops once budgetS is spent, and stops with none queued. Planted: the budget dropped. because: should.now */
'use strict';
const PLANTS = { nobudget: t => t.replace(' && now - T0 < L.budgetS * 1000', ''), noguard: w => w.replace('guard.unref();', 'clearTimeout(guard);') };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0); let t = read('tools/lib/walk-budget.js'), W = read('tools/walk-signed.js'); if (plant === 'nobudget') t = PLANTS.nobudget(t); if (plant === 'noguard') W = PLANTS.noguard(W);
  const m = { exports: {} }; new Function('module', 'require', t)(m, require); const { goOn } = m.exports, L = { budgetS: require('../walk-signed-limits.json').budgetS }, out = [];
  if (!goOn(500, 0, 1000, L)) out.push('the walk stopped early with screens queued and time left');
  if (goOn(500, 0, L.budgetS * 1000 + 1, L)) out.push('the walk went on past its budget');
  if (goOn(0, 0, 1000, L)) out.push('the walk went on with nothing queued');
  if (!/WB\.goOn\(queue\.length, T0, Date\.now\(\), L\)/.test(W)) out.push('tools/walk-signed.js does not walk by goOn');
  /* short of live-check's watchdog it closes its browser, so it always signs out: the guard set, left running, and the budget inside it */
  const Lw = require('../walk-signed-limits.json'), WALK_MS = +((/WALK_MS = (\d+) \* 60000/.exec(read('tools/live-check.js')) || [])[1] || 0) * 60000;
  if (!/const guard = setTimeout\([\s\S]*?b\.close\(\)[\s\S]*?WALK_MS - L\.signOutS \* 1000/.test(W) || /clearTimeout\(guard\)/.test(W)) out.push('the walk has no guard short of the job\'s watchdog: a screen that never settles leaves the account signed in');
  if (!(Lw.signOutS > 0) || !(Lw.budgetS * 1000 < WALK_MS - Lw.signOutS * 1000)) out.push('budgetS does not fit inside the watchdog less signOutS');
  return out; }
module.exports = { run, fail: 'the walk is not bound by its time budget alone', pass: 'the walk walks until its budget is spent, and no further', breaks: [{ what: 'the budget dropped', p: 'nobudget' }, { what: 'the guard short of the watchdog cleared', p: 'noguard' }] };
