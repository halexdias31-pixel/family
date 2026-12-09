/* @family. — tools/checks/one-markable.js ONE "CAN THE CODE MARK IT" (owner, 9 Dec: one path per job; never a wrong score): the site
   (js/learn.js learnMarkable_) and the importer's count (tools/gen/paper-pdfs.js, through tools/lib/mark-import.js markable) both ask
   js/mark-levels.js markKeyed_; neither decides it by its own test. Planted: the site's own test back; the importer counting by `accept`. because: owner */
'use strict';
function run(read, tracked, plant) {
  const src = f => plant && plant.files && f in plant.files ? plant.files[f] : read(f), bad = [];
  const site = /function learnMarkable_\([\s\S]*?\n\}/.exec(src('js/learn.js'));
  if (!site || !/markKeyed_\(/.test(site[0]) || /markRulesOf_|markTypeRule_/.test(site[0])) bad.push('js/learn.js learnMarkable_ decides by its own test (ask markKeyed_)');
  if (!/function markable\([^)]*\)\s*\{[^}]*\.K\(/.test(src('tools/lib/mark-import.js'))) bad.push('tools/lib/mark-import.js markable does not ask markKeyed_');
  const pp = src('tools/gen/paper-pdfs.js');
  if (!/sheetRules\[MARKER\.markable\(w\)/.test(pp)) bad.push('tools/gen/paper-pdfs.js counts markable questions by its own test (ask mark-import.js markable)');
  return bad;
}
module.exports = { run,
  fail: '"can the code mark it" is decided in more than one place',
  pass: 'one markable decision (js/mark-levels.js markKeyed_) for the site and the importer',
  breaks: [
    { what: 'the site deciding by itself', files: { 'js/learn.js': 'function learnMarkable_(x) {\n  return x.answer != null || !!markRulesOf_(x).length;\n}' } },
    { what: 'the importer counting by accept', files: { 'tools/gen/paper-pdfs.js': 'sheetRules[w.accept ? 1 : 0]++' } }
  ] };
