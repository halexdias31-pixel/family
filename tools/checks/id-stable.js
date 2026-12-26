/* @family. — tools/checks/id-stable.js A QUESTION'S ID NEVER CHANGES WHEN A LABEL'S WORDING DOES (owner, 26 Dec: a learner's history is kept for
   life; a ladder's shown name changed, "Nível de leitura" to "Reading level", and 483 generated questions took new ids, their answers left
   behind): tools/lib/qgen.js version, the part of every generated id that follows its template, is the same over a node whose shown words
   (NODE_LABELS) differ, and differs over a node whose structure does. Planted: the labels read into the version. because: should.grow */
'use strict';
function run(read, tracked, plant) {
  const Q = require('../lib/qgen.js'), out = [], keep = Q.NODE_LABELS.slice();
  if (plant) Q.NODE_LABELS.length = 0;
  try {
    const tpl = () => ({ id: 'made-up', text: 'What is {a} + {b}?', key: '{a + b}', _node: 'n1' }), node = o => ({ nodes: [Object.assign({ id: 'n1', steps: 2, parents: ['p'] }, o)] });
    const v = (o) => Q.version(tpl(), node(o));
    if (!Q.NODE_LABELS.length && !plant) out.push('qgen.js names no label kept out of a question\'s id (NODE_LABELS)');
    keep.filter(k => k !== 'ladder_born').forEach(k => { if (v({ [k]: 'Reading level' }) !== v({ [k]: 'Nível de leitura' })) out.push('a question\'s id changes when its node\'s ' + k + ' is reworded'); });
    if (v({ steps: 2 }) === v({ steps: 3 })) out.push('a question\'s id does not change when its node\'s structure does: the version reads nothing');
  } finally { Q.NODE_LABELS.length = 0; keep.forEach(k => Q.NODE_LABELS.push(k)); }
  return out;
}
module.exports = { run, fail: 'a question\'s id changes when a label is reworded', pass: 'a question\'s id stays when a label is reworded', breaks: [{ what: 'the labels read into the version', p: 'labels' }] };
