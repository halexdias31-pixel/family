/* @family. — tools/lib/collection-rows.js RECORDED COLLECTIONS ARE LIBRARY KNOWLEDGE (owner, 26 Dec, owner.json "Taxonomy is knowledge too":
   the elements, substances, reactions, manuscripts, figures, the timeline, the car models and their parts, each reachable through the one Finder):
   every library activity of settings.json oneSchema that has a `collection` gives one record per row of its `file` (the list `list` inside it,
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
const collections = () => { const A = require('./schema-text.js').object().activities || {};
  return Object.keys(A).filter(a => A[a] && A[a].library && A[a].collection && A[a].file).map(a => Object.assign({ activity: a }, A[a])); };
/* a collection's rows as its file holds them. */
const source = c => { const j = json(c.file), L = c.collection.list; return (L ? j[L] : j) || []; };
const first = v => (Array.isArray(v) ? v[0] : String(v == null ? '' : v).split(' | ')[0]).toString().trim();
/* a year (a negative year is BC) as its century word ("20th", "21st BC"), as tools/lib/clean.js writes a century. */
const centuryOf = y => { const n = +y; if (y === '' || y == null || !isFinite(n) || !n) return null; return require('./clean.js').century(String(Math.abs(n)).padStart(3, '0') + (n < 0 ? ' BC' : '')); };
/* a Commons file's 330 px thumbnail (a size Commons lists: w.wiki/GHai) (upload.wikimedia.org/wikipedia/commons/a/ab/F.jpg -> .../commons/thumb/a/ab/F.jpg/330px-F.jpg) */
const thumbOf = u => { const m = /^(https:\/\/upload\.wikimedia\.org\/wikipedia\/commons)\/([0-9a-f]\/[0-9a-f]{2})\/([^/]+)$/.exec(u); return m ? m[1] + '/thumb/' + m[2] + '/' + m[3] + '/330px-' + m[3] : u; };
const said = f => f.replace(/_/g, ' ').replace(/^./, ch => ch.toUpperCase());
const SKIP = new Set(['px', 'label', 'active']); /* a drawing's pixels and a timeline's short label are no facts to read */
const line = (f, v) => { if (v == null || v === '' || (Array.isArray(v) && !v.length)) return null;
  const t = Array.isArray(v) ? v.map(x => (x && typeof x === 'object' ? x.equation || x.name || JSON.stringify(x) : x)).join('; ') : (typeof v === 'object' ? JSON.stringify(v) : String(v));
  return said(f) + ': ' + t; };
/* one record per row: its key, its name, its subject and collection, its steps, its picture with its licence, its notes. */
function rows(c) { const C = c.collection, key = 'row_id', used = new Set([key, C.title || 'name'].concat(Object.values(C.as || {}), C.image ? Object.values(C.image) : []));
  /* PUBLIC, AS A BUILT TASK SAYS IT (schema.json sees: public = shared with the guest account, its token `sees.guest`): a recorded collection is
     the site's own public knowledge, so each detail it holds is served to anyone (js/access.js guestShared_), its picture too (live walk, 26 Dec:
     the manuscripts' pictures were held back from a guest as a private task's would be) */
  const G = (require('./schema-text.js').object().sees || {}).guest;
  return source(c).map(r => { const o = Object.assign({ _in: inOf(c), [key]: String(r[C.idFrom || key]), name: String(r[C.title || 'name'] || ''), subject: C.subject, genre: C.genre, active: 'True', lib_has: 'text' }, G ? { shared_with: [G] } : {});
    Object.keys(C.as || {}).forEach(d => { const v = first(r[C.as[d]]); if (v) o[d] = v; });
    if (C.year) { const y = centuryOf(r[C.year]); if (y) o.century = y; }
    const notes = Object.keys(r).filter(f => !used.has(f) && !SKIP.has(f) && f !== (C.idFrom || key)).map(f => line(f, r[f])).filter(Boolean);
    /* A RECORD WITH A PICTURE WEARS IT (schema.json details.card `photo`: the one card's picture rule, js/shell.js cardPhoto_), its task detail `image`
       as Commons' own 330 px thumbnail (a size Commons lists: w.wiki/GHai) of the same file, and only with its licence and file page, which stay a line of its words */
    if (C.image && r[C.image.url] && r[C.image.licence] && r[C.image.page]) { o.image = thumbOf(r[C.image.url]); notes.push('Picture: ' + require('./shown-url.js')(r[C.image.url]) + ' (' + r[C.image.licence] + '; ' + r[C.image.page] + ')'); }
    o._text = notes.join('\n'); /* its words, sent in its collection's words file (words), as a text's chapter is */
    return o; }); }
/* a collection's words file key (index.gen), and its words: each record's notes by its id, as tools/lib/bible-rows.js gives a book's chapters;
   its picture's licence a line of them. */
const inOf = c => 'collection-' + c.name;
const split = rs => { const key = 'row_id'; return { rows: rs.map(r => { const o = Object.assign({}, r); delete o._text; return o; }),
  words: Object.fromEntries(rs.map(r => [r[key], { text: r._text }])) }; };
module.exports = { collections, source, rows, split, inOf, centuryOf, thumbOf };
