/* @family. — tools/lib/mark-import.js THE ONE WOOD CHIPPER'S MARKING STEP (owner, 7 Dec; docs/derive.md "One marker"): at import, a question
   that carries no `rule:` gets the one its type gives (marking.json `type` rows, by its id) or, with no scheme key, the key computed from its
   own words (marking.json `compute` rows), written into its `accept` as data. The site's own marker code decides both (js/mark-levels.js
   markTypeRule_), so the import and the card never differ. A scheme fed in later keeps its own rules: they refine, never get replaced.
   Pure: tools/content.js `keys` runs it on every imported row. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '..', '..');
let M = null;
function marker() {
  if (M) return M;
  const box = { WORDS_FILE: {} }, read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  vm.runInNewContext(read('js/shared-marking.js') + '\n' + read('js/mark-levels.js') + '\nthis.T = markTypeRule_;', box);
  return (M = { T: box.T, D: { rows: JSON.parse(read('data/settings/marking.json')) } });
}
/* THE RULE A ROW GETS AT IMPORT: '' where it has one already or nothing decides one. */
function ruleAtImport(row) {
  if (!row || /(^|\|)\s*rule:/i.test(String(row.accept || ''))) return '';
  const m = marker(); return m.T(row, m.D) || '';
}
/* EACH ROW GIVEN ITS RULE: the rule appended to its accept (`|` between forms). Returns how many were given one. */
function rulesAtImport(rows) {
  let n = 0;
  (rows || []).forEach(r => { const k = r && r.kind; if (k && k !== 'question') return; const rule = ruleAtImport(r); if (!rule) return;
    r.accept = [r.accept, rule].filter(a => a != null && String(a).trim()).join(' | '); n++; });
  return n;
}
module.exports = { ruleAtImport, rulesAtImport };
