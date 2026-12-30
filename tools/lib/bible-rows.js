/* @family. — tools/lib/bible-rows.js THE BIBLE AS LIBRARY RECORDS (owner, 4 Dec: one path, no reader of its own): the Bible in data/texts (tools/lib/texts.js, the one reader), give one record per chapter (its work, book, the book's place in the work, chapter) and, per book, its chapters'
   words (each verse a line, its number first). tools/split-library.js writes them beside the question index; tools/checks/bible-path.js walks them.
   because: site.form (every thing has one parent only; its address is its parents) */
'use strict';
const T = require('./texts.js'), DIR = T.DIR + '/bible', WORK = 'Bible';
/* EVERY SCRIPTURE IN THE INDEX, NOT THE BIBLE ALONE (owner, 26 Dec: "taxonomy is knowledge too"; the Apocrypha, Enoch, the Mishnah, the
   Apostolic Fathers ... were held and reachable by no step): each text of the index set for no subject (scripture, Josephus, the prayers) (a set text is
   tools/lib/text-rows.js's) gives its books, in the work's own order, each with its place `n` and its chapter count; its subject is the one the
   texts' library activity names for scripture (schema.json activities.libcard `writings`), so the Finder reaches it by Subject › Writing.
   The Bible's books keep their keys (bible-<n>); another text's are <id>-<n>. because: site.form */
const ACT = () => (require('./schema-text.js').object().activities.libcard || {});
const works = () => (T.index().texts || []).filter(t => !t.subject && (t.works || []).length);
const books = () => [].concat(...works().map(t => T.books(t.id).map((b, i) => Object.assign({}, b, { t, n: b.n || i + 1, book: b.name, chapters: b.parts.length }))));
const paperOf = b => (b.t && b.t.id !== 'bible' ? b.t.id : 'bible') + '-' + b.n;
/* one record per chapter: its parents as fields (subject, writing, book, w_chapter), its edition when the writing has two (the Mishnah in Hebrew
   and in English), `_at` the book's place, `_in` its book's words file (index.gen). because: site.form */
const twice = () => { const n = {}; works().forEach(t => { n[t.writing] = (n[t.writing] || 0) + 1; }); return n; };
/* A LARGE TEXT'S WORDS A FILE A CHAPTER (index `split`: the Talmud, Hadith ...; a book's file of them would be megabytes for one card): its
   chapter's `_in` is its book's key and its own id, so opening a card fetches that chapter's words alone. */
const inOf = (b, id) => paperOf(b) + (b.t && b.t.split ? '.' + String(id).replace(/[^\w-]+/g, '-') : '');
/* A PART'S OWN KEY (Read walk, 30 Dec: Ignatius's "Salutation" has no id of its own; it took "1", Chapter 1's, so the Salutation read Chapter 1 and its
   own words were lost, in 19 books): a part with an id keeps it; one with none is "0" (before Chapter 1), or its place in the book if "0" is taken.
   tools/checks/part-keys.js */
const keyOf = (b, i) => { const id = String((b.parts[i] || [])[1] || ''); if (id) return id; const has = new Set(b.parts.map(p => String(p[1] || '')));
  return !has.has('0') && b.parts.findIndex(p => !String(p[1] || '')) === i ? '0' : 'p' + (i + 1); };
const rows = () => { const S = ACT().writings, two = twice();
  return [].concat(...books().map(b => b.parts.map(([say, id], i) => Object.assign({ _in: inOf(b, keyOf(b, i)), row_id: keyOf(b, i),
    name: /^Chapter /.test(say) ? b.book + ' ' + id : say, subject: S, writing: b.t.writing || WORK, book: b.book, _at: b.n, w_chapter: keyOf(b, i), lib_has: 'text' },
    two[b.t.writing] > 1 ? { translationOrEdition: b.t.text } : {})))); };
/* a book's words: each chapter's verses, a line each, its number first; [supplied] words as plain words. because: persons (a person reads best in their own language) */
const SUPPLIED_ = /\[([^\]]*)\]/g; /* [supplied] words, read as plain words */
const words = b => { const num = T.numbered(b); return Object.fromEntries(T.chapters(b).map((vs, i) => [keyOf(b, i),
  { text: vs.map((v, j) => (num ? '' : (j + 1) + ' ') + String(v).replace(/^#\s*/, '').replace(SUPPLIED_, '$1')).join('\n') + (b.t && b.t.id !== 'bible' ? '\nSource: ' + (b.source || b.t.source) + ((b.url || b.t.url) ? ', ' + require('./shown-url.js')(b.url || b.t.url) : '') + ' (' + (b.licence || b.t.licence) + ')' : '') }])); }; /* attribution on every page read but the Bible's own, as text-rows does; a book's own source and licence where it names them */
/* each words file of a book: its key (index.gen) and its words; a split text's one a chapter (inOf). */
const files = b => { const w = words(b); if (!(b.t && b.t.split)) return [[paperOf(b), w, [paperOf(b)]]];
  /* A BOOK'S CHAPTERS IN A FEW FILES, NOT ONE EACH (Read walk, 30 Dec: Hapgood's 545 chapters asked 545 files and the screen took 42 s; the
     median book over 3 s): a run of √n chapters a file, so n chapters come in about √n requests of about √n chapters each. Each chapter's
     record still names its own place (inOf); the build points each at its run's file. [file, words, the places it holds]. tools/checks/book-runs.js */
  const ks = b.parts.map((p, i) => keyOf(b, i)), per = Math.ceil(Math.sqrt(ks.length)), out = [];
  for (let i = 0; i < ks.length; i += per) { const run = ks.slice(i, i + per); out.push([inOf(b, run[0]), Object.fromEntries(run.map(k => [k, w[k]])), run.map(k => inOf(b, k))]); }
  return out; };
module.exports = { DIR, WORK, works, books, rows, words, files, paperOf, inOf, keyOf, SUPPLIED_ };
