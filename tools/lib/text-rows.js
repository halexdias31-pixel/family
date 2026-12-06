/* @family. — tools/lib/text-rows.js SET TEXTS AS LIBRARY RECORDS (owner, 6 Dec: the AQA English Literature set texts in Learn, by the one path
   the Bible takes, tools/lib/bible-rows.js): every text of data/texts that names a `subject` (written by tools/import-texts.js) gives one record per
   chapter (a scene, a chapter, a stave, a poem) under its subject, board and level, its work the play, novel or poem cluster; and, per book, its
   chapters' words, a line each. tools/split-library.js writes them beside the Bible's. because: site.form (every thing has one parent only; its
   address is its parents) */
'use strict';
const T = require('./texts.js');
const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/* the texts that are set for a subject, in index order. */
const texts = () => (T.index().texts || []).filter(t => t.subject && (t.works || []).length);
/* each book with its text and its words file's key (`_in`, index.gen). */
const books = () => [].concat(...texts().map(t => t.works.map(b => Object.assign({}, b, { t, key: 'text-' + t.id + '-' + slug(b.name) }))));
/* one record per chapter: its parents as fields (subject, exam_board, level, w_work), `_at` its place, `_in` its book's words file. */
const rows = () => [].concat(...books().map((b, n) => b.parts.map(([say, id], i) => ({ _in: b.key, row_id: String(id), _at: n * 1000 + i,
  name: (b.t.set === 'Poetry anthology' ? '' : b.name + ', ') + say, subject: b.t.subject, exam_board: b.t.board, level: b.t.level,
  w_work: b.name, lib_has: 'text' }))));
/* a book's words: each chapter's lines, its source and licence last (attribution on every page read). */
const words = b => { const L = T.chapters(b), src = (b.sources || [b]);
  return Object.fromEntries(b.parts.map(([say, id], i) => { const s = src.find(x => !x.poem || say.indexOf(x.poem + ',') === 0) || src[0];
    return [String(id), { text: (L[i] || []).join('\n') + '\nSource: ' + s.url + ' (' + s.licence + ')' }]; })); };
module.exports = { texts, books, rows, words };
