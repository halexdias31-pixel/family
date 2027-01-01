/* @family. — tools/checks/marks-plausible.js NEVER A WRONG SCORE FROM IMPORT (owner, 13 Dec): a worksheet or paper part whose text ran on into
   a later question (its number missed: 1st Class Maths' AQA sheets set it four spaces in, so 3D Trig and Pythagoras 1b held the whole sheet,
   66 of 68 marks) has unknown marks, never the sum of what it swallowed: tools/gen/paper-pdfs.js `swallowed` marks it, the importer's mint
   refuses the paper, and judge empties a held row's marks. The 1st Class Maths layout (data/settings/sources.json `text`) reads such a page
   whole, each part its own printed mark. Made-up text only. Planted: the test gone; mint not refusing; judge keeping a held 66; the layout
   rules dropped. because: owner */
'use strict';
const path = require('path'), Module = require('module');
const FILE = path.join(__dirname, '..', 'gen', 'paper-pdfs.js');
function load(src) { const m = new Module(FILE, module); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE)); m._compile(src, FILE); return m.exports; }
/* a made-up two-page sheet as its PDF text reads: furniture at the left edge, question 2 four spaces in */
const PAGE = ['                   @1sheet', '   1        Here is a box.', '', '   1 (a)    Work out the length.                                [2 marks]', '',
  '   1 (b)    Work out the angle.                                 [2 marks]', 'www.1stclassmaths.com     @1stclassmaths', '\f                   @1stclassmaths',
  '    2       Here is a cuboid.', '', '    2 (a)   Work out the length of BD.                          [3 marks]', '', '    2 (b)   Work out the angle.',
  '', '    3       Work out the volume.                                [5 marks]', 'www.1stclassmaths.com     @1stclassmaths'].join('\n');
function faults(read, plant) {
  const out = [], P = plant && plant.src ? load(plant.src(read('tools/gen/paper-pdfs.js'))) : require(FILE);
  const S = JSON.parse(plant && plant.sources ? plant.sources(read('data/settings/settings.json')) : read('data/settings/settings.json')).contentSources.value;
  const layout = ((S.list || S.sources || S).find ? (S.list || S.sources || S) : Object.values(S).find(Array.isArray) || []).find(s => s && s.id === '1CM') || {};
  /* THE TEST: a part holding question 2 is caught; a part of its own question is not */
  if (!P.swallowed('Work out the angle.   [2 marks]\n\n    2       Here is a cuboid.\n    2 (a)   Work out BD.   [3 marks]', '1')) out.push('a part that ran on into question 2 is not caught (swallowed)');
  if (P.swallowed('Work out the angle.   [2 marks]\n   1 (c)   Work out BD.   [3 marks]\n            12 cm', '1')) out.push('a part of its own question is taken for a swallowed one');
  /* THE LAYOUT: each part its own printed mark, the unmarked 2b none (left empty, never guessed) */
  const text = (layout.text || []).reduce((s, r) => s.replace(new RegExp(r.from, 'gm'), r.to), PAGE);
  const got = P.parts(text, 'W-1CM-made-up-aqa').filter(x => !x.id.startsWith('S-')).map(x => x.id.split('-').pop() + ':' + (P.swallowed(x.text, x.q) ? '?' : P.marksOf(x.text)));
  if (got.join(' ') !== '1a:2 1b:2 2a:3 2b:0 3:5') out.push('the 1st Class Maths layout does not read a page whole, each part its own mark: ' + got.join(' '));
  /* MINT REFUSES; JUDGE EMPTIES A HELD WRONG MARK */
  const g = [{ place: '1a', id: 'Q-1CM-x-aqa-1a', marks: 2, words: 'w', answer: 'a' }, { place: '1b', id: 'Q-1CM-x-aqa-1b', marks: 66, swallowed: true, words: 'w', answer: 'a' }];
  const M = P.mintFrom([], { papers: [] }, {}); const c = M.mint('W-1CM-x-aqa', g, '', true, { name: 'X', card: {} });
  if (!c || !c.why) out.push('a worksheet with a swallowed part is made: ' + JSON.stringify(c && c.rows && c.rows.map(r => r.marks)));
  const j = P.judge([{ row_id: 'Q-1CM-x-aqa-1a', marks: '2' }, { row_id: 'Q-1CM-x-aqa-1b', marks: '66' }], g, true);
  if (!j.fix.some(([id, m]) => id === 'Q-1CM-x-aqa-1b' && m === '')) out.push('a held part holding later questions keeps its marks (66), not emptied: ' + JSON.stringify(j.fix));
  /* THE LEDGER KEEPS EVERY ROW A PACK REPLACES BEFORE IT WRITES (owner, 13 Dec: back up first) */
  /* RUN (backend/library-machine.gs postLibImportMachine_ in the vm, its planted text where planted): a pack backs up the held rows before it writes, and a failed backup writes nothing */
  { const src = plant && plant.door ? { 'library-machine.gs': plant.door(read('backend/library-machine.gs')) } : {};
    const B = require('../lib/backend-vm.js').load({ at: true, src, google: { Utilities: { computeDigest: () => [1, 2], DigestAlgorithm: {}, Charset: {} } } }); let r;
    try { r = JSON.parse(B.$(`(() => { globalThis.CI_KEY_HASH = "0102"; globalThis.__o = []; jsonTry_ = f => f();
      libMachineBackup_ = () => { __o.push("backup"); return globalThis.__fail ? { error: "backup failed" } : { kept: 1 }; }; libMachineDrops_ = () => ({ kept: 0 }); libPublicIds_ = () => ({ "Q-X-1": 1 }); /* (a public row: the door leaves out only a row with no card anywhere, tools/checks/door-row-alone.js) */ libImport_ = () => { __o.push("import"); return { counts: {} }; };
      const body = { ciKey: "k", pack: { files: { questions: [{ id: "Q-X-1", html: "<p>q</p>" }] } } }; postLibImportMachine_(body); const ok = __o.join();
      __o.length = 0; globalThis.__fail = true; const b = postLibImportMachine_(body); return JSON.stringify({ ok, failed: __o.join(), error: !!(b && b.error) }); })()`)); } catch (e) { r = { threw: e.message }; }
    if (r.ok !== 'backup,import' || r.failed !== 'backup' || !r.error) out.push('the machine door writes rows without backing up the held ones first: ' + JSON.stringify(r)); }
  return out;
}
module.exports = { fail: 'an imported part may carry marks it swallowed from later questions', pass: 'a part that ran on into a later question has no marks: refused at import, emptied when held',
  run: (read, tracked, plant) => { try { return faults(read, plant); } catch (e) { return ['marks-plausible: ' + e.message]; } },
  breaks: [{ what: 'the test gone', src: t => t.replace('const swallowed = (text, q) => {', 'const swallowed = () => false, swallowedWas = (text, q) => {') },
    { what: 'mint not refusing', src: t => t.replace("if (got.some(g => g.swallowed)) return", "if (false) return") },
    { what: 'judge keeping a held 66', src: t => t.replace("fix.push([r.row_id, '']);", '') },
    { what: 'a failed backup writes all the same', door: t => t.replace('if (saved.error) return { error: saved.error };', '') },
    { what: 'no backup before the write', door: t => t.replace('const saved = rows.length ? libMachineBackup_(rows, H) : { kept: 0 };', 'const saved = { kept: 0 };') },
    /* (21 Dec) the reader itself now takes a part set four to six spaces in (LABEL), so the layout rules and the reader must both go to lose it */
    { what: 'the layout rules and the set-in label dropped', sources: t => t.replace('"text": [\n     {\n      "say": "its handle', '"textOff": [\n     {\n      "say": "its handle'), src: t => t.replace('\\s{4,6}(?=\\d{1,2}\\s?\\(\\s?[a-h]\\)\\s)', 'NEVER') }] };
