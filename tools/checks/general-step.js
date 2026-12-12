/* @family. — tools/checks/general-step.js GENERAL FIRST (owner, 11 Dec: signed in, he stayed on Person, offered only a tutor-only detail, min
   hours, and was stuck): the step offered is the detail the most rows in view carry,
   in the next step (js/view.js nextFacetsNow_, the one generality rule `gen`: most rows covered, then the evenest, fewest groups, before the order).
   Planted: the next step drops `gen`. (11 Dec: `carry`'s half-the-rows threshold replaced by `gen`.) because: should.now */
'use strict';
const vm = require('vm');
const CARRY = "held(a[0]) - held(b[0]) || gen(a[0], b[0]) ||";
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  const view = read('js/view.js').replace(p === 'carry' ? CARRY : '\0', 'held(a[0]) - held(b[0]) ||');
  if (view.indexOf(CARRY) === -1) out.push('the next step is not the detail the most rows carry (js/view.js nextFacetsNow_ `gen`)');
  return out;
}
module.exports = { run, fail: 'a detail only some rows carry is offered ahead of a general one', pass: 'the step offered is the most general',
  breaks: [{ what: 'next step ignores coverage', p: 'carry' }] };
