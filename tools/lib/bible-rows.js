/* @family. — tools/lib/bible-rows.js THE BIBLE AS LIBRARY RECORDS (owner, 4 Dec: one path, no reader of its own): the Bible in data/texts (tools/lib/texts.js, the one reader), give one record per chapter (its work, book, the book's place in the work, chapter) and, per book, its chapters'
   words (each verse a line, its number first). tools/split-library.js writes them beside the question index; tools/checks/bible-path.js walks them.
   because: site.form (every thing has one parent only; its address is its parents) */
'use strict';
const T = require('./texts.js'), DIR = T.DIR + '/bible', WORK = 'Bible';
/* the books in the work's own order, each with its place `n` and its chapter count. because: site.form */
const books = () => T.books('bible').map(b => Object.assign({}, b, { book: b.name, chapters: b.parts.length }));
const paperOf = b => 'bible-' + b.n;
/* one record per chapter: its parents as fields (w_work, w_book, w_chapter: the facets wWork, wBook, wChapter), `_at` the book's place, `_in` its book's words file (index.gen). because: site.form */
const rows = () => [].concat(...books().map(b => Array.from({ length: b.chapters }, (_, i) => ({ _in: paperOf(b), row_id: String(i + 1),
  name: b.book + ' ' + (i + 1), w_work: WORK, w_book: b.book, _at: b.n, w_chapter: String(i + 1), lib_has: 'text' }))));
/* a book's words: each chapter's verses, a line each, its number first; [supplied] words as plain words. because: persons (a person reads best in their own language) */
const words = b => Object.fromEntries(T.chapters(b).map((vs, i) => [String(i + 1),
  { text: vs.map((v, j) => (j + 1) + ' ' + String(v).replace(/^#\s*/, '').replace(/\[([^\]]*)\]/g, '$1')).join('\n') }]));
module.exports = { DIR, WORK, books, rows, words, paperOf };
