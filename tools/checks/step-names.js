/* @family. — tools/checks/step-names.js A STEP'S NAME IS ITS FIELD'S NAME (owner, 9 Dec: no artificial names in the Finder): every Finder step,
   and every field a card says, is named by its own field name through one rule (js/view.js fieldWords_: split at each capital, a trailing Id or
   unit dropped). Nothing writes a name by hand: no words.json `field-<name>` (nor an alias of one), no facet in kinds.json carrying a `label`,
   `name` or `words`, no settings.json list of label gaps, and fieldWords_ reads no words file. A name that reads badly is fixed by renaming the
   field, so the field name is the single source. Planted: a hand label back in words.json; a facet's label; fieldWords_ reading words again.
   because: should.once+should.word */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const R = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'), J = f => JSON.parse(R(f));
  const W = J('data/settings/words.json'), K = J('data/settings/kinds.json'), S = J('data/settings/settings.json'), out = [];
  let view = R('js/view.js');
  if (plant === 'word') W.words['field-subject'] = 'Topic area';
  if (plant === 'facet') K.site.facets[0].label = 'Score';
  if (plant === 'read') view = view.replace('const fieldWords_ = (k, p) => {', "const fieldWords_ = (k, p) => { const w = WORDS_FILE['field-' + p]; if (w) return w;");
  Object.keys(W.words || {}).concat(Object.keys(W.aliases || {})).forEach(k => { if (/^field-/.test(k)) out.push('words.json names a field by hand: ' + k + ' (rename the field instead)'); });
  Object.entries(W.aliases || {}).forEach(([k, v]) => { if (/^field-/.test(v)) out.push('words.json alias ' + k + ' points at a field name by hand: ' + v); });
  [].concat((K.site || {}).facets || [], ...Object.values(K.kinds).map(k => k.facets || [])).forEach(f => ['label', 'name', 'words'].forEach(p => { if (f && p in f) out.push(f.field + ': a facet carries a hand-written ' + p); }));
  if ('labelGaps' in S) out.push('settings.json lists label gaps again (labelGaps): a step\'s name is its field\'s');
  const def = (/^const fieldWords_ = [\s\S]*?\n(?=const )/m.exec(view) || [''])[0];
  if (!def) out.push('js/view.js has no fieldWords_, the one naming rule'); else if (/WORDS_FILE|text_\(|sayRaw_\(/.test(def)) out.push('fieldWords_ reads a words file: a field is named by its own name only');
  return out;
}
module.exports = { fail: 'a Finder step or field is named by hand', pass: 'every step and field named by its own field name, through the one rule',
  run: (t, tr, p) => faults(p && typeof p === 'object' ? p.p : p), breaks: [{ what: 'a hand label in words.json', p: 'word' }, { what: 'a facet\'s label', p: 'facet' }, { what: 'fieldWords_ reading words', p: 'read' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('step-names: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(b.p).length > 0]); caught.forEach(([w, c]) => { if (!c) console.error('step-names: a planted break was not caught: ' + w); });
  const ok = !f.length && caught.every(c => c[1]); console.log('step-names: ' + (ok ? module.exports.pass : 'FAIL')); process.exit(ok ? 0 : 1); }
