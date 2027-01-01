/* @family. — tools/checks/rule-own-key.js A RULE SCORES ITS OWN KEY (owner: marking coverage, "more computed-key types"; tools/mark-coverage.js
   found 3 ruled questions whose own right answer scored 0): js/mark-levels.js markRule_. Made-up questions in the shapes of those three:
   coins from a purse (`count N, sum S, from …`) read as coins, not as plain numbers; fractions all equal to one value (`each eq`) distinct as
   written, 6/10 and 9/15; a set whose word's spellings are given once (`head~h~heads+1/head+2`) holding them in every entry, H2 as head 2.
   Each wrong answer beside them still scores 0. Planted: each of the three undone. because: owner */
'use strict';
const vm = require('vm');
const PLANTS = {
  purse: s => s.replace("  if (type === 'count' && /,\\s*sum [\\d./]+\\s*,\\s*from /i.test(body))", "  if (false)"),
  written: s => s.replace('same ? n.t : n.v.toPrecision(12)', 'n.v.toPrecision(12)'),
  spelt: s => s.replace("  if (kind === 'set') (cl[0].match(", "  if (false) (cl[0].match("),
};
const CASES = [
  ['rule: count 5, sum 3.60, from 2/1/20p/20p/20p', '£2, £1, 20p, 20p, 20p', true], ['rule: count 5, sum 3.60, from 2/1/20p/20p/20p', '£2, £1, 20p, 20p, 50p', false],
  ['rule: count 5, sum 3.60, from 2/1/20p/20p/20p', '£2, £1, 20p, 20p', false],
  ['rule: count 3, distinct, each eq 3/5', '6/10, 9/15, 12/20', true], ['rule: count 3, distinct, each eq 3/5', '6/10, 6/10, 9/15', false],
  ['rule: count 3, distinct, each eq 3/5', '6/10, 9/15, 1/2', false], ['rule: count 2, distinct', '1/2, 0.5', false],
  ['rule: set head~h~heads+1/head+2/tail~t~tails+2', 'H1, H2, T2', true], ['rule: set head~h~heads+1/head+2/tail~t~tails+2', 'heads 2, tails 2, h1', true],
  ['rule: set head~h~heads+1/head+2/tail~t~tails+2', 'H1, H2, T1', false], ['rule: set head~h~heads+1/head+2/tail~t~tails+2', 'H1, H2', false]];
function faults(read, plant) {
  const src = read('js/mark-levels.js'), lv = (PLANTS[plant] || (s => s))(src);
  if (plant && lv === src) return ['the plant ' + plant + ' found nothing to undo'];
  const box = { WORDS_FILE: {}, module: undefined };
  try { vm.runInNewContext(read('js/shared-marking.js') + '\n' + lv + '\nthis.R = markRule_;', box); } catch (e) { return ['the marker does not load: ' + e.message]; }
  return CASES.map(([rule, typed, want]) => { const r = box.R(rule, typed, { marks: 1 }, '|'), got = !!(r && (r.ok === true || (r.ok == null && r.marks >= r.of)));
    return got === want ? null : JSON.stringify(typed) + ' against ' + JSON.stringify(rule) + ' scores ' + (got ? 'the mark' : '0') + ', not ' + (want ? 'the mark' : '0'); }).filter(Boolean);
}
module.exports = { fail: 'a rule does not score its own right answer', pass: 'coins from a purse, equal fractions as written and a set\'s spellings each score their key; wrong answers 0',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'coins read as plain numbers', p: 'purse' }, { what: 'equal fractions not distinct as written', p: 'written' }, { what: 'a set\'s spellings only in their own entry', p: 'spelt' }] };
