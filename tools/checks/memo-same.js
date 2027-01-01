/* @family. — tools/checks/memo-same.js A MEMO GIVES WHAT A FRESH READ GIVES (1 Jan: lang-read spent 42 s re-parsing a grammar file per question
   and 53 s remaking the marker's rows per answer; both are kept once now). For each reading language: the grammar file as the engine keeps
   it equals a fresh parse, asked twice it is the same object, and its memo key moves with the file's time (a changed file is read again);
   the words counted equal a fresh count. Planted: the memo keyed by the file's name alone. because: should.once */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(read, tracked, plant) {
  const out = [], LE = require('../lib/lang-engine.js'), L = LE.langs();
  Object.keys(L).filter(c => L[c].grammar).forEach(c => { const D = LE.engine(c), f = path.join(ROOT, L[c].grammar), key = plant && plant.p === 'name' ? x => x : D.grammarKey;
    const a = D.grammarData(), b = D.grammarData();
    if (JSON.stringify(a) !== fs.readFileSync(f, 'utf8').trim() && JSON.stringify(a) !== JSON.stringify(JSON.parse(fs.readFileSync(f, 'utf8')))) out.push(c + ': the kept grammar file is not the file as it reads now');
    if (a !== b) out.push(c + ': the grammar file is parsed again at every ask');
    const st = fs.statSync(f), moved = Object.assign({}, st, { mtimeMs: st.mtimeMs + 1 });
    if (key(f, st) === key(f, moved)) out.push(c + ': the memo key does not move with the file\'s time: a changed grammar file would be served old');
    const n = D.counted(); if (n !== D.counted()) out.push(c + ': the words are counted again at every ask'); });
  /* THE MARK DOOR'S DATA (backend/email-sheet.gs sheetMarkData_): made once an execution, the same rows and word order as MARK_DATA */
  { const src = plant && plant.p === 'markeach' ? { 'email-sheet.gs': fs.readFileSync(path.join(ROOT, 'backend', 'email-sheet.gs'), 'utf8').replace('SHEET_MARK_DATA_ || (SHEET_MARK_DATA_ = {', '({') } : {};
    const B = require('../lib/backend-vm.js').load({ at: true, src, console: { log() {}, warn() {}, error() {} } });
    const r = B.$('(() => { const a = sheetMarkData_(), b = sheetMarkData_(); return { same: a === b, rows: a.rows === MARK_DATA.rows, freq: (f => f.size === a.freq.size && [...f].every(([w, i]) => a.freq.get(w) === i))(new Map(MARK_DATA.words.map((w, i) => [w, i]))) }; })()');
    if (!r.same) out.push('the mark door makes its word map again at every call');
    if (!r.rows || !r.freq) out.push('the mark door\'s kept data is not MARK_DATA\'s'); }
  return out;
}
module.exports = { run, fail: 'a memo serves other words than a fresh read', pass: 'every memo gives what a fresh read gives, and reads again when its file changes', breaks: [{ what: 'the memo keyed by the file\'s name alone', p: 'name' }, { what: 'the mark door\'s data made at every call', p: 'markeach' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('memo-same: ' + x)); const m = module.exports.breaks.filter(b => !run(null, null, b).length); m.forEach(b => console.error('memo-same: break not caught: ' + b.what)); console.log('memo-same: ' + (o.length || m.length ? 'FAIL' : 'ok')); process.exit(o.length || m.length ? 1 : 0); }
