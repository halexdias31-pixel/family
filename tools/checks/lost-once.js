/* @family. — tools/checks/lost-once.js EACH WORDS' VERDICT WORKED OUT ONCE (js/shared-lost.js LOST_ONCE_; WebKit walk, 31 Dec: Task › Any › Edexcel
   3.2 s, furniture and lost-words read again on every paint): js/shared-lost.js run in a sandbox, the same words asked twice are read once, words
   that differ are read again, and the verdicts are those read afresh. Planted: the keeping taken out. because: should.now */
'use strict';
const vm = require('vm');
const PLANTS = { off: t => t.replace('if (!M.has(k)) M.set(k, learnWordsLostNow_(x)); return M.get(k);', 'return learnWordsLostNow_(x);').replace('if (!M.has(h)) M.set(h, furnitureOutNow_(h)); return M.get(h);', 'return furnitureOutNow_(h);') };
function run(read, tracked, P0) { const plant = P0 && (P0.p || P0); let t = read('js/shared-lost.js'); if (plant) t = PLANTS[plant](t);
  t = t.replace('const learnWordsLostNow_ = x => ', 'const learnWordsLostNow_ = x => void (N.lost++) || ').replace('const furnitureOutNow_ = h => ', 'const furnitureOutNow_ = h => void (N.out++) || ');
  const N = { lost: 0, out: 0 }, box = { N, module: undefined, WORDS_FILE: {} }; try { vm.runInNewContext(t + '\nthis.L = learnWordsLost_; this.F = furnitureOut_; this.L0 = learnWordsLostNow_;', box); } catch (e) { return ['js/shared-lost.js did not run alone: ' + e.message]; }
  const out = [], a = { html: '<p>Work out 3 + 4</p>' }, b = { html: '<p>Turn over</p>' }, c = { html: '<p>Work out 3 + 4</p>', choices: 'A|B' };
  const v1 = box.L(a), v2 = box.L(Object.assign({}, a)); if (N.lost !== 1) out.push('the same words were read ' + N.lost + ' times'); if (v1 !== v2) out.push('the kept verdict differs from the first');
  box.L(b); box.L(c); if (N.lost !== 3) out.push('words that differ (their choices too) were not read again (' + N.lost + ' reads)');
  const n0 = N.lost; if (box.L(b) !== box.L0(b) || box.L(a) !== box.L0(a)) out.push('a kept verdict is not the one read afresh'); N.lost = n0;
  const o0 = N.out; box.F('<p>x</p>'); box.F('<p>x</p>'); if (N.out - o0 !== 1) out.push('the same words\' furniture was read ' + (N.out - o0) + ' times');
  return out; }
module.exports = { run, fail: 'the same words are read again on every paint', pass: 'each words\' verdict is worked out once', breaks: [{ what: 'the keeping taken out', p: 'off' }] };
