/* @family. — tools/checks/cs-keys.js AQA 8525 KEYS ONLY WHERE SURE, ITS SCHEME PAGES DROPPED (owner, 9 Dec: "never a wrong score"; the papers
   run kept whole scheme pages as keys, a row sent without an answer keeping the one it held). Three things:
   1. the one cell reader (tools/lib/ms-flow.js keyOf) by 8525's shape, as data (data/settings/sources.json read.cells): a lozenge multiple choice is its letter; one exact line with no space ("11;",
      "LEN(film);") is that line; alternatives, "A." accepts, "I. minor spelling errors", a line with a space, two marks: no key;
   2. the papers' reader (tools/gen/paper-pdfs.js): every 8525 part's answer is its sure key or none, and a read part with none is sent as
      `answer: null`;
   3. the Ledger's door (backend/library-machine.gs libMachineDrops_, on a book()): a held answer that is not firm is dropped, kept whole in the
      backup first; a firm one and an empty one are kept.
   Planted: any lozenge cell read as its letter; notes ignored; the null not sent; the door keeping every held page. because: owner */
'use strict';
const path = require('path'), Module = require('module');
const T = '\n\n\n                                                                                Total\nQuestion   Part                             Marking guidance                    marks';
const H = m => '     Mark is for AO2 (apply)                                         ' + m + '\n\n                  ';
/* [cell text (its question and part already cut), marks, { answer, accept } or null] */
const CELLS = [[H(1) + 'C       10;\n\n                  R. if more than one lozenge shaded' + T, 1, { answer: 'C', accept: '' }],
  [H(1) + 'D value  LEN(film);\n\n                  R. If more than one lozenge shaded' + T, 1, { answer: 'D', accept: '' }],
  [H(1) + '11;' + T, 1, { answer: '11', accept: '' }],
  [H(1) + 'Sara;\n\n                  I. Case' + T, 1, { answer: 'Sara', accept: '' }],
  [H(1) + 'POSITION(film, letter);\n\n                  I. Case\n                  R. Quotes' + T, 1, null],
  [H(1) + 'Decomposition;\n\n                  I. minor spelling errors' + T, 1, null],
  [H(1) + 'When a value is given to a variable;\n\n                  //\n\n                  When a variable is assigned a value;' + T, 1, null],
  [H(1) + '16 / 17 / 18 / 19;\n\n                  R. If more than one value given and one of the values is not correct.\n                  A. If more than one value given and all are correct.' + T, 1, null],
  [H(1) + 'A / B    either;\n\n                  R. if more than one lozenge shaded' + T, 1, null],
  [H(1) + 'IF num < 2 OR num > 20 THEN\n\n                  R. if more than one lozenge shaded' + T, 1, null],
  ['            3 marks for AO2 (apply)                                                 3\n\n                  C       10;\n\n                  R. if more than one lozenge shaded' + T, 3, null]];
const CELLS_OF = read => ((JSON.parse(read('data/settings/settings.json')).contentSources.value.sources.find(s => s.read && s.read.cells) || {}).read || {}).cells;
function faults(read, p) {
  const out = [];
  let src = read('tools/lib/ms-flow.js'), pp = read('tools/gen/paper-pdfs.js');
  if (p === 'loz') src = src.replace("return m && !S.notAlt.test(a) ? { answer: m[1], accept: '' } : null;", "return { answer: (m || [, 'A'])[1], accept: '' };");
  if (p === 'notes') src = src.replace("if (!notes.every(n => S.notes.test(n))) return null;", '');
  if (p === 'null') pp = pp.replace(': g.clear ? { answer: null } : {}', ': {}');
  const m = new Module(path.join(__dirname, '..', 'lib', 'ms-flow.js')); m.paths = Module._nodeModulePaths(path.join(__dirname, '..', 'lib'));
  try { m._compile(src, m.id); } catch (e) { return ['the cell reader does not load: ' + e.message]; }
  CELLS.forEach(([text, marks, want]) => { const F = m.exports, got = F.keyOf(F.rowsOfLayout(text), marks, null, F.shapeOf(CELLS_OF(read), 'P-AQA-8525-2206-1'));
    if (JSON.stringify(got) !== JSON.stringify(want)) out.push(JSON.stringify(text.split('\n')[2].trim()) + ' gives ' + JSON.stringify(got) + ', not ' + JSON.stringify(want)); });
  if (!/MSF\.keyOf\(MSF\.rowsOfLayout\(x\.text\), [^\n]*, inQ, shape\)/.test(pp) || /keyOf8525/.test(pp)) out.push('tools/gen/paper-pdfs.js does not read 8525 cells by the one reader and its shape');
  if (m.exports.shapeOf(CELLS_OF(read), 'P-AQA-8463-2306-1H') || m.exports.shapeOf(CELLS_OF(read), 'P-9MA0-2406-P1')) out.push('a paper with no shape of its own is read by one');
  if (!/if \(shape\) got\.forEach\(x => \{ x\.answer = csKey\.get\(x\.place\) \|\| ''/.test(pp)) out.push('an 8525 part may keep an answer that is not its sure key');
  if (!/g\.answer \? \{ answer: html\(unwrap\(g\.answer\)\) \} : g\.clear \? \{ answer: null \}/.test(pp)) out.push('a part read with no sure key is sent with no answer, so the Ledger keeps the page it holds');
  out.push(...door(p));
  return out;
}
/* the door on a book(): a scheme page dropped (backup first, whole), a firm key and an empty row kept */
function door(p) {
  const V = require('../lib/backend-vm.js'), out = [], bk = V.book(), files = {};
  /* (the backups are Drive files since 23 Dec, backend/book-room.gs: a folder that keeps them in memory) */
  const file = (id, name, text) => ({ getId: () => id, getName: () => name, getBlob: () => ({ getDataAsString: () => text }), setTrashed() { delete files[id]; } });
  const folder = { isTrashed: () => false, getId: () => 'F', getFiles: () => { const l = Object.keys(files).map(k => files[k]); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; },
    createFile: (name, text) => { const id = 'f' + Object.keys(files).length; files[id] = file(id, name, text); return files[id]; } };
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    DriveApp: { getFolderById: () => folder, createFolder: () => folder, getFileById: id => files[id] },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  bk.ss.getSheetByName = n => bk.tabs[n] || null;
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const PAGE = '<p>Mark is for AO2 (apply)                                             1</p><p>C       10;</p><p>R. if more than one lozenge shaded</p><p>Total</p>';
  const row = (id, w) => JSON.parse($('const j = JSON.stringify(' + JSON.stringify(w) + '); return JSON.stringify(libRowOut_({ id: ' + JSON.stringify(id) + ', json: j, sum: libSum_(j) }));'));
  const tab = $('return LIB_FILES.questions.tab;');
  mk(tab, [require('../lib/made-up.js').SATS_HEAD, row('Q-X-1', { html: '<p>q</p>', answer: PAGE }), row('Q-X-2', { html: '<p>q</p>', answer: 'C' }), row('Q-X-3', { html: '<p>q</p>' })]);
  /* THE HELD ROWS READ ONCE, A RUN OF NEIGHBOURS IN ONE CALL (push run 52205302923: two calls a row, 100-row packs 2-6 minutes): three held
     rows side by side are read in one getRange (backend/library-machine.gs libMachineHeld_) */
  { const sh = bk.tabs[tab], gr = sh.getRange; const W = +$('return 3 + LIB_PARTS;'); let calls = 0; sh.getRange = function () { if (arguments[3] === W) calls++; return gr.apply(this, arguments); }; /* (the rows' own reads: the id index reads its column apart) */
    if (p === 'each') $('libMachineHeld_ = rows => { const W = libWhere_(LIB_FILES.questions, "", null, true), o = {}; rows.forEach(r => { const x = W.at[r.id]; if (x) o[r.id] = libRowIn_(W.sheets[x.key].getRange(x.row, 1, 1, 3 + LIB_PARTS).getValues()[0]).json; }); return o; };');
    const h = $('return JSON.stringify(Object.keys(libMachineHeld_([{ id: "Q-X-1" }, { id: "Q-X-2" }, { id: "Q-X-3" }, { id: "Q-X-9" }])));'); sh.getRange = gr;
    if (h !== JSON.stringify(['Q-X-1', 'Q-X-2', 'Q-X-3'])) out.push('the held rows a pack names are not read back (' + h + ')');
    else if (calls > 1) out.push('three held rows side by side read in ' + calls + ' calls, not one (a call each: a 100-row pack took minutes)'); }
  if (p === 'door') $('libMachineDrops_ = rows => { rows.forEach(r => { if (r.answer === null) delete r.answer; }); return { kept: 0 }; };');
  const got = $('const rows = [{ id: "Q-X-1", html: "<p>q</p>", answer: null }, { id: "Q-X-2", html: "<p>q</p>", answer: null }, { id: "Q-X-3", html: "<p>q</p>", answer: null }];' +
    ' const d = libMachineDrops_(rows, libMachineHeld_(rows)); return JSON.stringify({ d: d, rows: rows });');
  let r; try { r = JSON.parse(got); } catch (e) { return ['the door stopped: ' + got]; }
  const by = id => r.rows.find(x => x.id === id);
  if (!('answer' in by('Q-X-1')) || by('Q-X-1').answer !== null) out.push('a held scheme page is kept when the read gave no sure key');
  if ('answer' in by('Q-X-2')) out.push('a firm held key ("C") would be dropped');
  if ('answer' in by('Q-X-3')) out.push('a row with no answer is sent a null');
  const kept = [].concat.apply([], Object.keys(files).filter(k => /^machine-answers /.test(files[k].getName())).map(k => JSON.parse(files[k].getBlob().getDataAsString())));
  if (!r.d.kept || !kept.some(x => x.id === 'Q-X-1' && x.answer === PAGE)) out.push('a dropped page is not kept whole in the backup first');
  return out;
}
module.exports = { fail: 'an AQA 8525 key must be sure, and a scheme page held as a key dropped (backup first)',
  pass: 'AQA 8525: lozenge letters and one exact line are keys, nothing else; a held scheme page dropped, backup first, a firm key kept',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'any lozenge cell read as a letter', p: 'loz' }, { what: 'an 8525 note ignored', p: 'notes' }, { what: 'no null sent for a part read with no key', p: 'null' }, { what: 'the door keeping every held page', p: 'door' }, { what: 'each held row read with a call of its own', p: 'each' }] };
if (require.main === module) { const fs = require('fs'), R = path.join(__dirname, '..', '..'), read = f => fs.readFileSync(path.join(R, f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('cs-keys: ' + x)); module.exports.breaks.forEach(b => { if (!faults(read, b.p).length) console.error('cs-keys: plant not caught: ' + b.what); });
  console.log('cs-keys: ' + (f.length ? 'FAIL' : 'ok')); process.exit(f.length ? 1 : 0); }
