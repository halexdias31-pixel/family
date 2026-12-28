/* @family. — tools/checks/set-texts.js EVERY IMPORTED TEXT IS CREDITED AND PUBLIC DOMAIN; A WITHHELD ONE HAS NO WORDS (owner, 6 Dec; a rule of
   tools/ci.js). For each text of data/texts/index.json that tools/import-texts.js wrote (it names a `subject`): every book carries a source URL,
   the licence "Public domain" and `pd: true` (a poem cluster: each poem's source), its file is in git and holds as many chapters as its parts;
   every withheld entry is a title, an author and a reason that starts "withheld:", and nothing else, and no withheld title is a book or a part. */
'use strict';
const OK = new Set(['title', 'author', 'reason', 'cluster']);
const credited = s => s && /^https:\/\//.test(s.url || '') && s.licence === 'Public domain' && s.pd === true;
function run(text, tracked, plant) {
  const bad = [], idx = plant && plant.index ? plant.index : JSON.parse(text('data/texts/index.json'));
  const has = new Set(tracked);
  (idx.texts || []).filter(t => t.subject).forEach(t => {
    if (!credited(t)) bad.push(t.id + ': the text has no source URL or public-domain flag');
    const parts = new Set();
    (t.works || []).forEach(b => {
      const src = b.sources || [b];
      if (!src.length || !src.every(credited)) bad.push(t.id + ' › ' + b.name + ': a source without its URL, "Public domain" or pd: true');
      if (!plant && !has.has('data/texts/' + b.file)) bad.push(t.id + ' › ' + b.name + ': its file data/texts/' + b.file + ' is not in git');
      else if (!plant) { const n = (JSON.parse(text('data/texts/' + b.file)).chapters || []).length; if (n !== b.parts.length) bad.push(b.file + ': ' + n + ' chapters for ' + b.parts.length + ' parts'); }
      parts.add(String(b.name).toLowerCase()); (b.parts || []).forEach(p => parts.add(String(p[0]).split(',')[0].toLowerCase()));
    });
    (t.withheld || []).forEach(w => {
      const extra = Object.keys(w).filter(k => !OK.has(k));
      if (extra.length) bad.push(t.id + ': withheld "' + w.title + '" carries ' + extra.join(', ') + ' (a withheld text is named only)');
      if (!/^withheld:/.test(w.reason || '')) bad.push(t.id + ': withheld "' + w.title + '" gives no reason starting "withheld:"');
      if (parts.has(String(w.title).toLowerCase())) bad.push(t.id + ': "' + w.title + '" is withheld and imported both');
    });
  });
  return bad;
}
const T = { id: 'x', subject: 'English Literature', url: require('../import-texts.js').GUTENBERG, licence: 'Public domain', pd: true };
module.exports = { guards: 'rows', run, breaks: [
  { what: 'a book with no source URL', index: { texts: [Object.assign({}, T, { works: [{ name: 'Macbeth', file: 'x/m.json', parts: [], licence: 'Public domain', pd: true }] })] } },
  { what: 'a withheld text with its words', index: { texts: [Object.assign({}, T, { works: [], withheld: [{ title: 'Remains', author: 'A', reason: 'withheld: in copyright', text: 'words' }] })] } },
  { what: 'a book not flagged public domain', index: { texts: [Object.assign({}, T, { works: [{ name: 'Macbeth', file: 'x/m.json', parts: [], url: 'https://www.gutenberg.org/ebooks/1533', licence: 'Public domain' }] })] } }
], fail: 'every imported text names its source and is public domain; a withheld text is named only', pass: 'set texts credited, withheld texts named only' };
