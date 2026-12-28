/* @family. — tools/lib/texts-schema.js THE SET TEXTS' SCHEMA (owner, 6 Dec; One schema, 12 Dec: the schema refuses bad data at import, so no
   check guards it after; was tools/checks/set-texts.js). For each text of data/texts/index.json that tools/import-texts.js wrote (it names a
   `subject`): the text and every book carry a source URL, the licence "Public domain" and `pd: true` (a poem cluster: each poem's source);
   the text's `writing` holds no maker's name; a book's file holds as many chapters as its parts; a withheld entry is a title, an author and a reason that starts "withheld:", and nothing
   else, and no withheld title is a book or a part. validate(idx, chapters) -> ['problem', …] (chapters(file) -> its chapter count, or null
   for a file that is not there); refuse(idx, before, chapters, who) throws on a problem `before` did not have, so nothing is written. */
'use strict';
const OK = new Set(['title', 'author', 'reason', 'cluster']);
const credited = s => s && /^https:\/\//.test(s.url || '') && s.licence === 'Public domain' && s.pd === true;
function validate(idx, chapters) {
  const bad = [];
  ((idx && idx.texts) || []).forEach(t => { if (!t.subject) { if (require('./clean.js').stripMaker(t.writing || '', t).maker) bad.push(t.id + ': its writing ' + JSON.stringify(t.writing) + ' holds its maker'); return; }
    if (!credited(t)) bad.push(t.id + ': the text has no source URL or public-domain flag');
    if (require('./clean.js').stripMaker(t.writing || '', t).maker) bad.push(t.id + ': its writing ' + JSON.stringify(t.writing) + ' holds its maker');
    const parts = new Set();
    (t.works || []).forEach(b => {
      const src = b.sources || [b];
      if (!src.length || !src.every(credited)) bad.push(t.id + ' › ' + b.name + ': a source without its URL, "Public domain" or pd: true');
      if (chapters) { const n = chapters(b.file); if (n == null) bad.push(t.id + ' › ' + b.name + ': its file data/texts/' + b.file + ' is not there'); else if (n !== (b.parts || []).length) bad.push(b.file + ': ' + n + ' chapters for ' + (b.parts || []).length + ' parts'); }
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
function refuse(idx, before, chapters, who) {
  const had = new Set(validate(before, chapters)), fresh = validate(idx, chapters).filter(p => !had.has(p));
  if (fresh.length) throw new Error((who || 'texts') + ': refused, nothing written — the set texts\' schema (tools/lib/texts-schema.js) does not allow:\n' + fresh.slice(0, 12).map(p => '  ' + p).join('\n'));
}
module.exports = { validate, refuse, credited };
