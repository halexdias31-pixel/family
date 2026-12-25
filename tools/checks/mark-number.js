/* @family. — tools/checks/mark-number.js THE KEY'S NUMBER, AND NO OTHER (owner: never a wrong score; 14 Dec: "35 + 1", "2 × 35" and
   "35 or 36" were each marked right against a key of 35 m, as any answer holding the key's number was; owner.json "Questions, answers and
   marking": a choice of answers where one is asked scores nothing, so "35 or 36" and "3 or 4" are a sure 0): js/shared-marking.js markNumOnly_
   and markNumAmong_, through the one marker's entry, markAnswer_. Made-up questions: the key's number alone (with its unit, as x = 35, as
   3.0 for 3) is right; another number is wrong; the key's number among others, or worked on, can not be marked yet, never right.
   Planted: any answer holding the number right again; the number among others said wrong (a sure 0 where it is not sure). because: owner */
'use strict';
const vm = require('vm');
const PLANTS = {
  among: s => s.replace("? markNumOnly_(g, +p)", '? markNums_(g).some(n => Math.abs(n - +p) < 1e-9)'),
  sure: s => s.replace('const markNumAmong_ = (given, key, accept, or) => {', 'const markNumAmong_ = (given, key, accept, or) => { return false;'),
};
function load(read, plant) {
  const sm = (PLANTS[plant] || (s => s))(read('js/shared-marking.js')), box = { WORDS_FILE: {}, module: undefined };
  vm.runInNewContext(sm + '\n' + read('js/mark-levels.js') + '\nthis.M = markAnswer_;', box);
  return { M: box.M, D: { rows: require('../lib/marking-rows.js')(read) } };
}
const A = { key: 'answer', accept: 'accept', or: '|' };
const FAR = { html: '<p>How far did the car go?</p>', answer: '<b>35 m</b> &mdash; 7 × 5.', accept: '35 | 35 m' }, MEAN = { html: '<p>Work out the mean</p>', answer: '3', accept: '3 | 3.0' };
/* [question, typed, true right / false wrong / null can not be marked] */
const CASES = [[FAR, '35 m', true], [FAR, '35', true], [FAR, 'x = 35', true], [FAR, '36 m', false], [FAR, '35 + 1', null], [FAR, '2 × 35', null],
  [FAR, '35 or 36', false], [FAR, '35 - 35', null], [MEAN, '3.0', true], [MEAN, '4', false], [MEAN, '3 or 4', false]];
function faults(read, plant) {
  let L; try { L = load(read, plant); } catch (e) { return ['the marker does not load: ' + e.message]; }
  return CASES.map(([x, typed, want]) => { const got = L.M(x, typed, null, A, L.D);
    return got === want ? null : JSON.stringify(typed) + ' against ' + JSON.stringify(x.accept) + ' is marked ' + JSON.stringify(got) + ', not ' + JSON.stringify(want); }).filter(Boolean);
}
module.exports = { fail: 'a number answer is marked by a number it only holds', pass: 'the key\'s number alone is right; among others it can not be marked yet, beside another as a choice it scores 0',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'any answer holding the key\'s number marked right', p: 'among' }, { what: 'the key\'s number among others marked a sure 0', p: 'sure' }] };
