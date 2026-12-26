/* @family. — tools/checks/question-books.js THE QUESTIONS' BOOKS ARE KNOWN IN ONE PLACE (owner, 26 Dec: the questions split by exam board;
   backend/question-books.gs). Read from the code: no backend file but the resolver (and the few named below, each for its stated reason) opens
   the lib_questions tab or names a questions book; the board -> book rule is settings.json questionBooks alone (no board name mapped to a book
   anywhere in backend/); a moved row's old cells are emptied only after it served back identical from its new book. Planted: a reader that
   opens the tab itself, a board's book typed in code, the move's check taken out. because: owner+should.once+should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const B = path.join(__dirname, '..', '..', 'backend');
/* who may still open a book itself, and why: the resolver; the definitions it is built on (constants.gs, library.gs libSheet_ and the finished
   first copy, libraryCopyStep); the Ledger move and the size report (ledger-move.gs) and the drawings' move's byte count, both of the home book */
const ALLOWED = { 'question-books.gs': 1, 'constants.gs': 1, 'ledger-move.gs': 1, 'access-job-svgOut26Dec.gs': 1, 'book-room.gs': 1 };
const BYPASS = /storeSheet_\((?:LIB_FILES\.questions\.tab|def\.tab|TAB\.libQuestions|'lib_questions')\)|tabSheet_\((?:LIB_FILES\.questions\.tab|def\.tab)\)|libIndex_\(|libBookId_\(|LIB_QUESTIONS_ID|LIB_Q_BOOK_/;
function faults(plant) {
  const files = fs.readdirSync(B).filter(f => f.endsWith('.gs') && !/^00-gen|gen\.gs$/.test(f)), out = [];
  const src = {}; files.forEach(f => { src[f] = fs.readFileSync(path.join(B, f), 'utf8'); });
  if (plant === 'bypass') src['library-machine.gs'] += "\nfunction plantedReader_() { return storeSheet_(LIB_FILES.questions.tab).getLastRow(); }\n";
  if (plant === 'rule') src['library-drive.gs'] += "\nconst plantedBook_ = id => (/^Q-AQA-/.test(id) ? 'aqa' : 'questions');\n";
  if (plant === 'verify') src['question-books.gs'] = src['question-books.gs'].replace('if (qSplitSame_(got, now)) {', 'if (true) {');
  Object.keys(src).forEach(f => {
    if (ALLOWED[f]) return;
    /* (library.gs: libSheet_ itself, libIndex_'s definition and its one use by the resolver's index, and the finished first copy) */
    const s = f === 'library.gs' ? src[f].replace(/function libIndex_\(/, '').replace("const sh = libSheet_(def, f.total);", '') : src[f];
    s.split('\n').forEach((l, i) => { if (BYPASS.test(l)) out.push(f + ':' + (i + 1) + ' opens the questions tab or a questions book itself, not through backend/question-books.gs'); });
  });
  /* the rule's boards, nowhere in backend/ beside a book name */
  const S = require(path.join(__dirname, '..', '..', 'data', 'settings', 'settings.json')).questionBooks;
  if (!S || !S.value || !S.value.books || !S.value.home) out.push('settings.json has no questionBooks rule (home, books)');
  else { const books = Object.values(S.value.books).concat([S.value.home]);
    Object.keys(src).forEach(f => { if (/^access-job-/.test(f)) return;
      Object.keys(S.value.books).forEach(b => books.forEach(k => { const re = new RegExp("(?:\\^|['\"/])(?:[A-Z]-)*" + b + "\\b[^\\n]{0,40}['\"]" + k + "['\"]");
        if (re.test(src[f])) out.push(f + ': the board ' + b + ' is sent to a book in code; the rule is settings.json questionBooks alone'); })); }); }
  const q = src['question-books.gs'] || '';
  if (!/if \(qSplitSame_\(got, now\)\) \{ home\.getRange\(x\.t\.row, 1, 1, W\)\.setValues\(\[new Array\(W\)\.fill\(''\)\]\)/.test(q)) out.push('a moved row\'s old cells may be emptied without it serving back identical from its new book');
  if (!/figsIn_\(got\.json\) === figsIn_\(was\.json\)/.test(q) || !/backupFile_\('question-split'/.test(q)) out.push('the split does not compare the served words, or keeps no backup before emptying');
  if (/deleteRow|deleteRows/.test(q)) out.push('the split deletes rows (row numbers must stay)');
  return out;
}
module.exports = { fail: 'a reader bypasses the questions\' book resolver, a board\'s book is typed outside settings, or a moved row is not verified',
  pass: 'every lib_questions reader asks backend/question-books.gs; the board rule is settings.json questionBooks; each moved row is served back before its old cells go',
  run: (t, tr, p) => faults(p && p.p), breaks: ['bypass', 'rule', 'verify'].map(p => ({ what: p + ' planted', p })) };
if (require.main === module) {
  let bad = faults(); ['bypass', 'rule', 'verify'].forEach(p => { if (!faults(p).length) bad = bad.concat(['planted ' + p + ' was not caught']); });
  bad.forEach(x => console.error('question-books: ' + x)); console.log('question-books: ' + (bad.length ? 'FAIL' : module.exports.pass)); process.exit(bad.length ? 1 : 0);
}
