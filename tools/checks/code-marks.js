/* @family. — tools/checks/code-marks.js ONLY CODE MARKS (owner, 4 Dec; fact `keeper`: no teacher and no thing that does what a person does
   when they know checks what a person says; the site checks each thing, by marks a person can read). No path lets a person or an AI set a mark:
   the submissions' verdict words hold no tutor's or AI's verdict; no backend action sets a mark, grade or score; no generated task is left
   to a tutor; and every open task's scheme is one the one criteria marker (js/mark-levels.js) reads. Each break is planted and must be caught.
   because: keeper */
'use strict';
const path = require('path');
const TUTOR = /marked by the tutor|for your tutor to mark|tutor-marked|awaiting (?:the )?tutor|tutor (?:will )?marks? it/i;
function faults(text, tracked, plant) {
  const out = [], p = plant || {};
  const consts = p.consts != null ? p.consts : text('backend/constants.gs');
  const v = (/const SUBMISSION_VERDICT = (\/.*\/);/.exec(consts) || [])[1] || '';
  if (!v) out.push('backend/constants.gs: SUBMISSION_VERDICT not found');
  else if (/\b(?:ai|tutor|teacher|human|llm)\b/i.test(v)) out.push('SUBMISSION_VERDICT: a verdict word names a tutor or an AI (' + v + ')');
  const acts = p.acts != null ? p.acts : text('backend/dopost-gen-actions.gs');
  (acts.match(/^\s*([A-Za-z]+):/gm) || []).map(s => s.trim().slice(0, -1))
    .filter(a => /^(?:set|give|enter|save|tutor|admin)?(?:Mark|Grade|Score|Verdict)/i.test(a) && a !== 'markWorking') /* markWorking saves photos of working, never a mark */
    .forEach(a => out.push('backend action ' + a + ' lets a person set a mark'));
  const gens = p.gens || ['tools/english-words.js', 'tools/spec-facts.js', 'tools/lib/qgen.js'].map(f => [f, text(f)]);
  gens.forEach(([f, t]) => { if (TUTOR.test(t)) out.push(f + ': a task is left to a tutor to mark'); });
  const qgen = p.qgen || require(path.join(__dirname, '../lib/qgen.js')), M = require(path.join(__dirname, '../../js/mark-levels.js'));
  const S = M.markScheme_(qgen.schemeHtml('Compare your answer with the statement this task practises: describe the energy sources on Earth, compare the ways they are used.', 6), 6);
  if (!S) out.push('tools/lib/qgen.js schemeHtml: an open task\'s scheme is not one the criteria marker reads');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, tracked, plant),
  breaks: [
    { what: 'an AI verdict word', consts: 'const SUBMISSION_VERDICT = /^(right|wrong|ai:\\d+)$/;' },
    { what: 'a tutor verdict word', consts: 'const SUBMISSION_VERDICT = /^(right|wrong|tutor)$/;' },
    { what: 'a mark-setting action', acts: '    setMark: postSetMark_,\n' },
    { what: 'a tutor-marked task', gens: [['x.js', "key: 'Marked by the tutor against {stmt}'"]] },
    { what: 'a scheme the marker cannot read', qgen: { schemeHtml: k => '<p>' + k + '</p>' } }],
  fail: 'only code marks: no tutor or AI verdict, no mark-setting action, every open task marked by code',
  pass: 'no path lets a person or an AI set a mark'
};
