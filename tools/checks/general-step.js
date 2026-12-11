/* @family. — tools/checks/general-step.js GENERAL FIRST (owner, 11 Dec: signed in, he stayed on Person, offered only a tutor-only detail, min
   hours, and was stuck): the step offered is the detail the most rows in view carry,
   in the home row (js/shell.js topSplit_, run here on made-up rows) and the next step (js/view.js nextFacetsNow_, `carry` before the order).
   Planted: topSplit_ takes the first split; the next step drops `carry`. because: should.now */
'use strict';
const vm = require('vm');
const CARRY = "attemptLast_(a[0]) - attemptLast_(b[0]) || carry.get(b[0]) - carry.get(a[0]) ||";
const FIRST = 'if (n > most && vs.size > 1';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  const view = read('js/view.js').replace(p === 'carry' ? CARRY : '\0', 'attemptLast_(a[0]) - attemptLast_(b[0]) ||');
  if (view.indexOf(CARRY) === -1) out.push('the next step is not the detail the most rows carry (js/view.js nextFacetsNow_ `carry`)');
  const sh = read('js/shell.js').replace(p === 'first' ? FIRST : '\0', 'if (!best && vs.size > 1');
  const src = (/^const topSplit_ = rows => \{[\s\S]*?\n  return \{ f: best \|\| 'kind' \}; \};$/m.exec(sh) || [''])[0], box = { facetOrder_: () => [], rowOf_: (f, vs) => ({ some: vs }), spellKey_: v => v };
  try { vm.runInNewContext(src + '\nthis.r = topSplit_;', box); } catch (e) { return out.concat('topSplit_ does not load: ' + e.message); }
  const f = box.r([{ kind: 'a', activity: 'x' }, { kind: 'b', activity: 'y' }, { activity: 'x' }, { activity: 'y' }]).f;
  if (f !== 'activity') out.push('the home row splits on "' + f + '", carried by fewer rows than "activity"');
  return out;
}
module.exports = { run, fail: 'a detail only some rows carry is offered ahead of a general one', pass: 'the step offered is the most general',
  breaks: [{ what: 'next step ignores coverage', p: 'carry' }, { what: 'topSplit_ takes the first split', p: 'first' }] };
