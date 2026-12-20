/* @family. — tools/checks/step-names.js A STEP'S NAME IS ITS FIELD'S NAME (owner, 9 Dec: no artificial names in the Finder): every Finder step,
   and every field a card says, is named by its own field name through one rule (js/view.js label_: split at each capital, a trailing Id or
   unit dropped). Nothing writes a name by hand: no words.json `field-<name>` (nor an alias of one), no facet in kinds.json carrying a `label`,
   `name` or `words`, no settings.json list of label gaps, and label_ reads no words file. A name that reads badly is fixed by renaming the
   field, so the field name is the single source. NO DOOR OR SHELF NAME (owner, 10 Dec: the first screen is derived from stored data, js/shell.js
   topSplit_): no activity `shelf`, no details.door, no `door` naming a place in a permissions row, no find `label` (nor an entry's), no
   `shelf` facet or word; the API's door verb (an item's get or save) and a card's `door` part are no names and stand. Planted: a hand label
   back in words.json; a facet's label; label_ reading words again; an activity's shelf; details.door; a find label; a find entry's label.
   because: should.once+should.word */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  const R = require('../lib/words-file.js').reader(f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8')), J = f => JSON.parse(R(f));
  const W = J('data/settings/words.json'), K = require('../lib/kinds-text.js').json(), S = J('data/settings/settings.json'), out = [];
  let view = R('js/view.js');
  if (plant === 'word') W.words['field-subject'] = 'Topic area';
  if (plant === 'facet') K.site.facets[0].label = 'Score';
  if (plant === 'shelf') K.activities.question.shelf = 'learn';
  if (plant === 'door') K.details.door = { teaches: { shelf: 'tutoring' } };
  if (plant === 'find') K.kinds.task.find = Object.assign({}, K.kinds.task.find, { label: 'tasks' });
  if (plant === 'entry') K.kinds.setting.find = { entries: { setting: { label: 'settings' } } };
  if (plant === 'read') view = view.replace('const label_ = (k, p) => {', "const label_ = (k, p) => { const w = WORDS_FILE['field-' + p]; if (w) return w;");
  Object.keys(W.words || {}).concat(Object.keys(W.aliases || {})).forEach(k => { if (/^field-/.test(k)) out.push('words.json names a field by hand: ' + k + ' (rename the field instead)'); });
  Object.entries(W.aliases || {}).forEach(([k, v]) => { if (/^field-/.test(v)) out.push('words.json alias ' + k + ' points at a field name by hand: ' + v); });
  [].concat((K.site || {}).facets || [], ...Object.values(K.kinds).map(k => k.facets || [])).forEach(f => ['label', 'name', 'words'].forEach(p => { if (f && p in f) out.push(f.detail + ': a facet carries a hand-written ' + p); }));
  const VERBS = ['get', 'save', 'read', 'fetch'];
  Object.entries(K.activities || {}).forEach(([a, v]) => { if (v && typeof v === 'object' && 'shelf' in v) out.push('activity ' + a + ' names a shelf by hand: ' + v.shelf); });
  if ('door' in (K.details || {})) out.push('kinds.json details.door names doors by hand: the first screen is derived (js/shell.js topSplit_)');
  [['kinds', K.kinds || {}], ['activities', K.activities || {}]].forEach(([w, o]) => Object.entries(o).forEach(([k, v]) => { const F = v && v.find; if (!F || typeof F !== 'object') return;
    if ('label' in F) out.push(w + '.' + k + ': find.label names a door by hand (' + F.label + ')');
    Object.entries(F.entries || {}).forEach(([e, d]) => { if (d && typeof d === 'object' && 'label' in d) out.push(w + '.' + k + ': find.entries.' + e + '.label names a door by hand (' + d.label + ')'); }); }));
  const walk = (o, at) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach((x, i) => walk(x, at + '[' + i + ']'));
    Object.entries(o).forEach(([k, v]) => { if (k === 'door' && typeof v === 'string' && VERBS.indexOf(v) === -1) out.push(at + '.door names a door by hand: ' + v); walk(v, at + '.' + k); }); };
  walk(K, 'kinds.json');
  [].concat((K.site || {}).facets || [], ...Object.values(K.kinds).map(k => k.facets || [])).forEach(f => { if (f && f.detail === 'shelf') out.push('a `shelf` facet: the library\'s shelves are typed again'); });
  if ('shelf' in (W.words || {})) out.push('words.json says a `shelf` word: no shelf is named');
  if ('labelGaps' in S) out.push('settings.json lists label gaps again (labelGaps): a step\'s name is its field\'s');
  const def = (/^const label_ = [\s\S]*?\n(?=const )/m.exec(view) || [''])[0];
  if (!def) out.push('js/view.js has no label_, the one naming rule'); else if (/WORDS_FILE|text_\(|sayRaw_\(/.test(def)) out.push('label_ reads a words file: a field is named by its own name only');
  return out;
}
module.exports = { fail: 'a Finder step or field is named by hand', pass: 'every step and field named by its own field name, through the one rule',
  run: (t, tr, p) => faults(p && typeof p === 'object' ? p.p : p), breaks: [{ what: 'a hand label in words.json', p: 'word' }, { what: 'a facet\'s label', p: 'facet' }, { what: 'label_ reading words', p: 'read' },
    { what: 'an activity\'s shelf', p: 'shelf' }, { what: 'details.door', p: 'door' }, { what: 'a find label', p: 'find' }, { what: 'a find entry\'s label', p: 'entry' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('step-names: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(b.p).length > 0]); caught.forEach(([w, c]) => { if (!c) console.error('step-names: a planted break was not caught: ' + w); });
  const ok = !f.length && caught.every(c => c[1]); console.log('step-names: ' + (ok ? module.exports.pass : 'FAIL')); process.exit(ok ? 0 : 1); }
