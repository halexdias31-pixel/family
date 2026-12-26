/* @family. — tools/lib/collection-rows.js RECORDED COLLECTIONS ARE LIBRARY KNOWLEDGE (owner, 26 Dec, owner.json "Taxonomy is knowledge too":
   the elements, substances, reactions, manuscripts, figures, the timeline, the car models and their parts, each reachable through the one Finder):
   every library activity of data/settings/schema.json that has a `collection` gives one record per row of its `file` (the list `list` inside it,
   else the file itself). Nothing about a collection is written here: its subject and its `genre` (which collection) are the activity's, its
   steps are the record's own details named by `as` (a task detail -> the row's field; a " | " list gives its first value), `century` read from a
   year field (`year`), and every other filled field of the row is a line of its notes, said by its field's name. A picture (`image`) is kept only
   with its licence and its file page (`imageLicence`, `imagePage`), never invented (tools/checks/collections.js). tools/split-library.js writes each
   collection's records to data/q/<name>.json, named in index.slim, so js/learn.js reads them as it reads the practicals. because: site.form */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT } = require('./gen.js');
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
/* the collections, by activity: each library activity that names a `collection`. */
const collections = () => { const A = json('data/settings/schema.json').activities || {};
  return Object.keys(A).filter(a => A[a] && A[a].library && A[a].collection && A[a].file).map(a => Object.assign({ activity: a }, A[a])); };
/* a collection's rows as its file holds them. */
const source = c => { const j = json(c.file), L = c.collection.list; return (L ? j[L] : j) || []; };
const first = v => (Array.isArray(v) ? v[0] : String(v == null ? '' : v).split(' | ')[0]).toString().trim();
const ord = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
/* a year (a negative year is BC) as its century word ("20th", "21st BC"), as tools/lib/clean.js writes a century. */
const centuryOf = y => { const n = +y; if (!isFinite(n) || n === 0 || y === '' || y == null) return null; const a = Math.abs(n); return ord(Math.floor((a - 1) / 100) + 1) + (n < 0 ? ' BC' : ''); };
const said = f => f.replace(/_/g, ' ').replace(/^./, ch => ch.toUpperCase());
const SKIP = new Set(['px', 'label', 'active']); /* a drawing's pixels and a timeline's short label are no facts to read */
const line = (f, v) => { if (v == null || v === '' || (Array.isArray(v) && !v.length)) return null;
  const t = Array.isArray(v) ? v.map(x => (x && typeof x === 'object' ? x.equation || x.name || JSON.stringify(x) : x)).join('; ') : (typeof v === 'object' ? JSON.stringify(v) : String(v));
  return said(f) + ': ' + t; };
/* one record per row: its key, its name, its subject and collection, its steps, its picture with its licence, its notes. */
function rows(c) { const C = c.collection, key = 'row_id', used = new Set([key, C.title || 'name'].concat(Object.values(C.as || {}), C.image ? Object.values(C.image) : []));
  return source(c).map(r => { const o = { _in: inOf(c), [key]: String(r[C.idFrom || key]), name: String(r[C.title || 'name'] || ''), subject: C.subject, genre: C.genre, active: 'True', lib_has: 'text' };
    Object.keys(C.as || {}).forEach(d => { const v = first(r[C.as[d]]); if (v) o[d] = v; });
    if (C.year) { const y = centuryOf(r[C.year]); if (y) o.century = y; }
    const notes = Object.keys(r).filter(f => !used.has(f) && !SKIP.has(f) && f !== (C.idFrom || key)).map(f => line(f, r[f])).filter(Boolean);
    if (C.image && r[C.image.url]) notes.push('Picture: ' + r[C.image.url] + ' (' + r[C.image.licence] + '; ' + r[C.image.page] + ')'); /* a line of its words, its licence and file page with it (not the task detail `image`, a post's Drive picture) */
    o._text = notes.join('\n'); /* its words, sent in its collection's words file (words), as a text's chapter is */
    return o; }); }
/* a collection's words file key (index.gen), and its words: each record's notes by its id, as tools/lib/bible-rows.js gives a book's chapters;
   its picture's licence a line of them. */
const inOf = c => 'collection-' + c.name;
const split = rs => { const key = 'row_id'; return { rows: rs.map(r => { const o = Object.assign({}, r); delete o._text; return o; }),
  words: Object.fromEntries(rs.map(r => [r[key], { text: r._text }])) }; };
module.exports = { collections, source, rows, split, inOf, centuryOf };
