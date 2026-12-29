/* @family. — tools/checks/form-engine.js ONE FORM ENGINE (owner, One schema: "one engine draws every Finder step, card and form from the
   schema"): counts the activities whose card part is still drawn by a hand-written function (settings.json oneSchema activities.*.draw)
   rather than by their `form`, drawn by js/view.js formDraw_. The count may only go down: above ALLOW fails, below it passes and
   tools/ratchet-lower.js lowers it on main. An activity says one of the two, never both. Planted: a new hand-drawn activity; both said. A rule of tools/ci.js. */
'use strict';
const R = require('../lib/ratchet.js');
const ALLOW = 10; /* 29 Dec: 12 -> 10 (calculator and speed reader drawn from their schema `form`) */
function run(read, tracked, plant) {
  const out = [], KJ = JSON.parse(require('../lib/kinds-text.js').text(read)), A = Object.assign({}, KJ.activities || {});
  if (plant && plant.p === 'draw') A.planted = { draw: 'plantedPad_' };
  if (plant && plant.p === 'both') A.calculator = Object.assign({}, A.calculator, { draw: 'calcPad_' });
  const hand = Object.keys(A).filter(k => A[k] && A[k].draw);
  hand.filter(k => A[k].form).forEach(k => out.push('activity ' + k + ' says both a hand-drawn `draw` and a schema `form`: keep the form'));
  if (hand.length > ALLOW) out.push(hand.length + ' activities drawn by hand, more than the ' + ALLOW + ' allowed (' + hand.join(', ') + '): give it a `form` in settings.json oneSchema activities');
  if (!plant && hand.length < ALLOW) R.js('tools/checks/form-engine.js', /const ALLOW = (\d+)/, hand.length);
  if (!/function formDraw_\(/.test(read('js/view.js'))) out.push('js/view.js has no formDraw_, the one form engine');
  return out;
}
module.exports = { run, breaks: [{ what: 'a new hand-drawn activity', p: 'draw' }, { what: 'an activity with both draw and form', p: 'both' }],
  fail: 'an activity\'s card part is drawn by a hand-written function the schema could say', pass: 'hand-drawn activity parts only go down; the rest are the schema\'s `form`, drawn by one engine' };
