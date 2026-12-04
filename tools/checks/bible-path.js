/* @family. — tools/checks/bible-path.js THE BIBLE BY THE ONE PATH (owner, 4 Dec), walked: Library › Bible › book › chapter must open that
   chapter's verses as the one thing. From the records tools/lib/bible-rows.js gives (what the site reads) and the facets as kinds.json has them:
   the work is the parent of the book and the book of the chapter (`under`), so a book is asked only once Bible is chosen; the books come in the
   work's own order (`at`), the chapters by number; choosing a book and a chapter keeps one thing, whose words hold every verse of it; js/view.js
   asks a part only under its parent, js/shell.js sorts by `at`, and the chosen thing carries the one Docket toggle. Each break is planted and must
   be caught: every thing has one parent. because: site.form */
'use strict';
const BR = require('../lib/bible-rows.js');
const num = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
function faults(text, plant) {
  const out = [], p = plant || {}, SD = require('../lib/site-data.js');
  const fs = p.facets || SD.facets(), F = n => fs.find(f => f.field === n) || {};
  if (F('wBook').under !== 'wWork') out.push('a book is asked before its work is chosen (wBook under wWork)');
  if (F('wChapter').under !== 'wBook') out.push('a chapter is asked before its book is chosen (wChapter under wBook)');
  const books = BR.books(), rows = p.rows || BR.rows(), at = F('wBook').at;
  /* the walk: Bible, then every book in order, then the first and last book's first and last chapter */
  const bible = rows.filter(r => r.w_work === 'Bible');
  if (!bible.length) out.push('no thing of the Library answers Bible');
  const seen = [...new Set(bible.map(r => r.w_book))], place = new Map();
  bible.forEach(r => { const n = Number(r[at]); if (!at || !isFinite(n)) return; if (!(place.get(r.w_book) <= n)) place.set(r.w_book, n); });
  const shown = seen.slice().sort((a, b) => ((place.has(a) ? place.get(a) : Infinity) - (place.has(b) ? place.get(b) : Infinity)) || num(a, b));
  if (shown.join('|') !== books.map(b => b.book).join('|')) out.push('the books are not in the Bible\'s own order');
  [books[0], books[books.length - 1]].forEach(b => {
    const chs = bible.filter(r => r.w_book === b.book), ns = [...new Set(chs.map(r => r.w_chapter))].sort(num);
    if (ns.join(',') !== Array.from({ length: b.chapters }, (_, i) => String(i + 1)).join(',')) out.push(b.book + ': its chapters are not 1 to ' + b.chapters + ' in order');
    const words = p.words ? p.words(b) : BR.words(b);
    [ns[0], ns[ns.length - 1]].forEach(c => {
      const kept = chs.filter(r => r.w_chapter === c);
      if (kept.length !== 1) return out.push(b.book + ' ' + c + ': ' + kept.length + ' things kept, not one');
      const lines = String(((words || {})[kept[0].row_id] || {}).text || '').split('\n').filter(Boolean), want = b.chapterVerses[Number(c) - 1];
      if (kept[0].lib_has !== 'text' || lines.length !== want) out.push(b.book + ' ' + c + ': opens ' + lines.length + ' verses, not ' + want);
    });
  });
  const view = p.view != null ? p.view : text('js/view.js'), shell = p.shell != null ? p.shell : text('js/shell.js');
  if (!/facet\.under && asked\.indexOf\(facet\.under\) === -1/.test(view)) out.push('view.js: a part is asked before its parent is chosen');
  if (!/if \(f\.at\) \{/.test(shell)) out.push('shell.js: a part\'s values are not in its parent\'s order');
  if (!/dkItemPill_\(x\)/.test(shell)) out.push('shell.js: the chosen thing has no Docket toggle');
  if (!/whole \? itemPills_\(x\)/.test(shell)) out.push('shell.js: the chosen thing has no share, history or time-spent pills');
  const learn = p.learn != null ? p.learn : text('js/learn.js');
  ['set', 'timeline', 'spent'].forEach(m => { if (learn.indexOf("mode: '" + m + "'") === -1) out.push('learn.js: no pill uses the item door\'s ' + m + ' mode'); });
  if (!/panes\.indexOf\(open\) !== -1 \? ITEM_PANE\[open\]\.shows/.test(learn)) out.push('learn.js: a pane shows before it is chosen');
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'books asked beside the work', facets: [{ field: 'wBook', at: '_at' }, { field: 'wChapter', under: 'wBook' }] },
    { what: 'books A to Z', rows: BR.rows().map(r => Object.assign({}, r, { _at: undefined })) },
    { what: 'a chapter with no verses', words: () => ({}) },
    { what: 'a chapter twice', rows: BR.rows().concat(BR.rows().slice(0, 1)) },
    { what: 'parts asked anywhere', view: 'x' },
    { what: 'no Docket toggle', shell: 'if (f.at) {' },
    { what: 'no share, history or time pills', shell: 'if (f.at) { dkItemPill_(x)' },
    { what: 'time spent never sent', learn: "mode: 'set' mode: 'timeline' panes.indexOf(open) !== -1 ? ITEM_PANE[open].shows" },
    { what: 'history shown unasked', learn: "mode: 'set' mode: 'timeline' mode: 'spent'" }],
  fail: 'keep Library › Bible › book › chapter opening that chapter\'s verses',
  pass: 'Bible walked: work, books in order, chapters by number, verses opened'
};
