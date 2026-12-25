/* @family. — tools/checks/slice-lang.js A SLICE'S BUILT ANSWERS ARE ENGLISH (live walk, 25 Dec): js/learn.js learnSliceAns_ hands back the
   answers tools/split-library.js wrote at build, in English. A detail said by a function in the reader's words (type: kindSay_, "Tarefa" under
   pt-BR) must be asked afresh under another language, or a slice's questions answer "Task" while the path holds "Tarefa": under pt-BR every
   month and year chose nothing and the step was offered again. Planted: the language guard taken out. because: persons */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  let s = read('js/learn.js'); const out = [];
  if (plant && plant.p === 'noguard') s = s.replace(/\n  if \(f\.read && f\.read\.by === 'fn' && typeof lang_ === 'function' && lang_\(\) !== 'en'\) return undefined;/, '');
  const a = s.indexOf('function learnSliceAns_('), b = s.indexOf('\n}', a) < 0 ? -1 : s.indexOf('return l; }', a);
  if (a < 0 || b < 0) return ['js/learn.js: no learnSliceAns_'];
  const src = s.slice(a, b + 'return l; }'.length);
  const ask = (lang, f) => { const C = { lang_: () => lang, SLICE_NONE_: 'none', detailSteady_: () => true, learnSliceMv_: () => new Set(), learnSliceAt_: () => 0,
    learnSliceOf_: () => ({ cols: { type: [['Task'], [1]], subject: [['Maths'], [1]] }, ids: [1] }) };
    vm.runInNewContext(src + '; this.f = learnSliceAns_;', C); return C.f({}, f); };
  const type = { detail: 'type', read: { by: 'fn', col: 'kindSay_' } }, subject = { detail: 'subject' };
  if (ask('pt-BR', type) !== undefined) out.push('js/learn.js learnSliceAns_: under pt-BR a slice answers type with its built English ("' + ask('pt-BR', type) + '"), not asked afresh');
  if (ask('en', type) !== 'Task') out.push('js/learn.js learnSliceAns_: in English the built answer is no longer used (slow)');
  if (ask('pt-BR', subject) !== 'Maths') out.push('js/learn.js learnSliceAns_: a column read as stored is no longer taken from the slice under pt-BR (slow)');
  return out;
}
module.exports = { run, fail: 'a slice\'s built English answers stand for a detail said in the reader\'s words', pass: 'a detail said in the reader\'s words is asked afresh under another language; stored columns still come from the slice',
  breaks: [{ what: 'the language guard taken out', p: 'noguard' }] };
