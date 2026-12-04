/* @family. — tools/checks/code-marks.js ONLY CODE MARKS (owner, 4 Dec; fact `keeper`: no teacher and no thing that does what a person does
   when they know checks what a person says; the site checks each thing, by marks a person can read). No path lets a person or an AI set a mark:
   the submissions' verdict words hold no tutor's or AI's verdict; no backend action sets a mark, grade or score (the generator's scheme points are the
   marking job's, tools/lib/qgen.js). Each break is planted and must be caught.
   because: keeper */
'use strict';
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
  /* no question text sends work to a tutor or an AI to mark: the generators and their templates say none */
  const TM = /\b(?:tutor|teacher|ai)\b[^.\n]{0,20}\bmark|\bmark(?:ed)? by (?:your |the |a )?(?:tutor|teacher|ai)\b|\b(?:to|for) your (?:tutor|teacher)\b/i;
  const gens = p.gens || (tracked || []).filter(f => /^(?:tools\/[^/]+\.js|data\/settings\/qgen[^/]*\.json)$/.test(f)).map(f => [f, text(f)]);
  gens.forEach(([f, t]) => (String(t).match(/(['"`])(?:(?!\1).)*\1/g) || []).filter(q => TM.test(q) && !/^\s*\/[*\/]/.test(q))
    .slice(0, 1).forEach(q => out.push(f + ': a task text sends work to a tutor or AI to mark: ' + q.slice(0, 80))));
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, tracked, plant),
  breaks: [
    { what: 'an AI verdict word', consts: 'const SUBMISSION_VERDICT = /^(right|wrong|ai:\\d+)$/;' },
    { what: 'a tutor verdict word', consts: 'const SUBMISSION_VERDICT = /^(right|wrong|tutor)$/;' },
    { what: 'a mark-setting action', acts: '    setMark: postSetMark_,\n' },
    { what: 'a tutor-marked task text', gens: [['tools/x.js', "text: 'Science task, written for your tutor to mark. The statement: {stmt}.'"]] }],
  fail: 'only code marks: no tutor or AI verdict, no mark-setting action, only code marks',
  pass: 'no path lets a person or an AI set a mark'
};
