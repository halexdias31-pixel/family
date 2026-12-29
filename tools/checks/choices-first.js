/* @family. — tools/checks/choices-first.js A ROW WITH CHOICES IS ANSWERED BY THEM (owner audit, 29 Dec: every DVSA question, `answer_type`
   short with its `choices` held, showed its options as one comma-joined line over a typing box). js/learn.js learnAnswerPart_, the one answer
   path, offers each choice of any row holding `choices` as a tag (DO_.pick puts it in the box and sends it, js/shell.js), whatever its answer
   type or source; js/shell.js cardParts_ then draws no comma list of them. Read from the code. Planted: the tags left out of the answer; the
   offer gated on the answer type; the tap not sending; the list drawn as well. because: owner */
'use strict';
function faults(read, plant) {
  let L = read('js/learn.js'), S = read('js/shell.js'); const out = [];
  if (plant === 'out') L = L.replace("learnPad_(x, t) : '', picks, box(true)", "learnPad_(x, t) : '', box(true)");
  if (plant === 'type') L = L.replace("const picks = !pad && typeof x.choices", "const picks = !pad && /choice/i.test(x.answer_type || '') && typeof x.choices");
  if (plant === 'send') S = S.replace("if (b) b.value = el.dataset.v; learnSend_(el.dataset.k);", "if (b) b.value = el.dataset.v;");
  if (plant === 'twice') S = S.replace(" && ans.indexOf('data-do=\"pick\"') === -1 ? ['choices']", " ? ['choices']");
  const fn = (L.split('function learnAnswerPart_(x) {')[1] || '').split('\n}\n')[0];
  const pk = /const picks = ([^\n]*)/.exec(fn);
  if (!pk || !/x\.choices/.test(pk[1]) || !/do: 'pick'/.test(pk[1])) out.push('the answer path offers no choice tags');
  else if (/answer_type|source|board|paper_id/.test(pk[1])) out.push('the choice tags hang on a row\'s answer type or source, not on its choices');
  if (!/html: \[pad \? learnPad_\(x, t\) : '', picks, box\(true\)/.test(fn)) out.push('the choice tags are not in the untried answer');
  if (!/pick: el => \{[^\n]*b\.value = el\.dataset\.v; learnSend_\(el\.dataset\.k\);/.test(S)) out.push('a tapped choice is not sent as the answer');
  if (!/sees_\(x, 'choices'\) && ans\.indexOf\('data-do="pick"'\) === -1/.test(S)) out.push('the choices drawn twice, as a list and as tags');
  return out;
}
module.exports = { fail: 'a row with choices is answered by typing', pass: 'every row holding choices offers them as tags to tap, in the one answer path',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the tags left out of the answer', p: 'out' }, { what: 'the offer gated on the answer type', p: 'type' }, { what: 'the tap not sending', p: 'send' }, { what: 'the list drawn as well', p: 'twice' }] };
