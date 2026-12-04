/* @family. — tools/lib/bible-rows.js THE BIBLE AS LIBRARY RECORDS (owner, 4 Dec: one path, no reader of its own): data/bible/index.json and its
   book files, read as they are, give one record per chapter (its work, book, the book's place in the work, chapter) and, per book, its chapters'
   words (each verse a line, its number first). tools/split-library.js writes them beside the question index; tools/checks/bible-path.js walks them.
   because: site.form (every thing has one parent only; its address is its parents) */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT } = require('./gen.js');
const DIR = 'data/bible', WORK = 'Bible';
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, DIR, f), 'utf8'));
/* the books in the work's own order (index.json `n`). because: site.form */
const books = () => read('index.json').books.slice().sort((a, b) => a.n - b.n);
const paperOf = b => 'bible-' + b.n;
/* one record per chapter: its parents as fields (w_work, w_book, w_chapter: the facets wWork, wBook, wChapter), `_at` the book's place, `_in` its book's words file (index.gen). because: site.form */
const rows = () => [].concat(...books().map(b => Array.from({ length: b.chapters }, (_, i) => ({ _in: paperOf(b), row_id: String(i + 1),
  name: b.book + ' ' + (i + 1), w_work: WORK, w_book: b.book, _at: b.n, w_chapter: String(i + 1), lib_has: 'text' }))));
/* a book's words: each chapter's verses, a line each, its number first; [supplied] words as plain words. because: persons (a person reads best in their own language) */
const words = b => Object.fromEntries(read(b.file).chapters.map((vs, i) => [String(i + 1),
  { text: vs.map((v, j) => (j + 1) + ' ' + String(v).replace(/^#\s*/, '').replace(/\[([^\]]*)\]/g, '$1')).join('\n') }]));
module.exports = { DIR, WORK, books, rows, words, paperOf };
