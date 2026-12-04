/* @family. — tools/checks/forget-unknown.js FORGET (fact `persons`: a person can forget a thing they know; fact `site`: every record of what a
   person chose is kept): a question a person answered can be forgotten from its pill (js/learn.js learnForget_, js/shell.js `answer-forget`);
   that is one more record (`forgot`, a verdict backend/constants.gs SUBMISSION_VERDICT takes), never a deletion, and a question whose latest
   record is `forgot` comes back unknown (learnSeed_). Run in-process by tools/check.js, which first plants each break and fails unless caught. because: persons+site.holds */
'use strict';
const FILES = ['js/learn.js', 'js/shell.js', 'backend/constants.gs'];
function judge(T) {
  const out = [], L = T['js/learn.js'], fn = (L.match(/function learnForget_\([^]*?\n}/) || [''])[0];
  if (!/SUBMISSION_VERDICT = \/\^\([^)]*\bforgot\b/.test(T['backend/constants.gs'])) out.push('the backend refuses a forgot record');
  if (!/v === 'forgot'\) return;/.test(L)) out.push('a forgotten question still stands answered');
  if (!fn) out.push('no learnForget_');
  if (!/verdict: 'forgot'/.test(fn)) out.push('forgetting keeps no record');
  if (/delete|remove|clear/i.test(fn.replace(/delete LEARN\.(tried|strokes)\[t\]/g, ''))) out.push('forgetting deletes a record');
  if (!/data-do="answer-forget"[^]*aria-pressed/.test(L)) out.push('the answered pill is not a toggle that forgets');
  if (!/'answer-forget': el => learnForget_\(/.test(T['js/shell.js'])) out.push('the pill does nothing');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => { const T = {}; FILES.forEach(f => { T[f] = text(f); }); return judge(plant ? plant.plant(T) : T); },
  breaks: [
    { what: 'the verdict refused', fn: T => Object.assign({}, T, { 'backend/constants.gs': T['backend/constants.gs'].replace('|forgot|', '|') }) },
    { what: 'still answered', fn: T => Object.assign({}, T, { 'js/learn.js': T['js/learn.js'].replace("v === 'forgot') return;", "v === 'gone') return;") }) },
    { what: 'no record kept', fn: T => Object.assign({}, T, { 'js/learn.js': T['js/learn.js'].replace("verdict: 'forgot'", "verdict: 'back'") }) },
    { what: 'a row deleted', fn: T => Object.assign({}, T, { 'js/learn.js': T['js/learn.js'].replace("delete LEARN.strokes[t];", "delete LEARN.strokes[t]; api({ action: 'deleteAnswer', key: t });") }) },
    { what: 'no handler', fn: T => Object.assign({}, T, { 'js/shell.js': T['js/shell.js'].replace("'answer-forget'", "'answer-x'") }) }].map(b => ({ what: b.what, plant: b.fn })),
  fail: 'a person can forget a question they answered: one more record, the question unknown again',
  pass: 'forgetting is one more record and the question comes back unknown'
};
