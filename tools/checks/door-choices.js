/* @family. — tools/checks/door-choices.js THE DOOR TAKES A ROW'S PRINTED OPTIONS AND THEIR LETTER (1 Jan, papers run 53153511641: the reader
   (tools/lib/shape.js lineOptions, via tools/gen/paper-pdfs.js rowOf) sent "Tick one box" questions as `choices` + `choice_right`, and
   backend/library-machine.gs took only id, html, answer, accept, card, draw_answer and diagram, so every pack holding one was refused whole,
   AQA 8464C and 8464P among them). The door's own rule is run here on the reader's own row; options with a typed key beside them, a letter
   past the options, one option alone, or options without their letter are still refused. A held typed key is cleared (sent as null, which the import deletes). Planted: the door's old keys; no letter check; the held key kept.
   because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
const fnOf = (src, name) => { const m = new RegExp('function ' + name + '\\([^)]*\\) \\{[\\s\\S]*?\\n\\}\\n').exec(src); return m ? m[0] : ''; };
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let door = R('backend/library-machine.gs');
  if (p === 'keys') door = door.replace(" || k === 'choices' || k === 'choice_right';", ';');
  if (p === 'held') door = door.replace("r.accept = null; });", "void 0; });");
  if (p === 'letter') door = door.replace("picks.every(p => p.length === 1 && L.indexOf(p) !== -1 && L.indexOf(p) < o.length)", 'true');
  const row = fnOf(door, 'libMachineRowOk_'), ch = fnOf(door, 'libMachineChoicesOk_'), ko = fnOf(door, 'libMachineKeyOk_'), one = fnOf(door, 'libMachineOneKey_');
  if (!row || !ch || !ko || !one || !/libMachineOneKey_\(rows\);/.test(door)) return ['the door has no libMachineKeyOk_, libMachineRowOk_ or libMachineChoicesOk_'];
  const D = new Function('colName_', 'LIB_FILES', 'libMachineDrawnOk_', ko + ch + row + one + '; return { row: libMachineRowOk_, key: libMachineKeyOk_, one: libMachineOneKey_ };')(k => ({ paperId: 'paper_id' })[k] || k, { questions: { private: ['notes_private'] } }, () => false);
  const ok = r => !!r && Object.keys(r).every(D.key) && D.row(r);
  const P = require('../gen/paper-pdfs.js');
  const mine = P.rowOf('Q-AQA-8464C-1806-1F-031', { words: 'Tick (\u2713) one box.\nNa+        Cl\u2013        H+', answer: 'H+', accept: 'rule: points max 1' });
  if (!mine.choice_right) out.push('the reader no longer keys the printed options (tools/checks/line-options.js)');
  else if (!ok(mine)) out.push('the door refuses the reader\'s keyed options row, and its whole pack with it: ' + JSON.stringify(Object.keys(mine)));
  const base = { id: 'Q-X-1', html: '<p>Tick one box.</p>', answer: '<p>H+</p>', choices: 'Cl\u2013 | H+ | OH\u2013', choice_right: 'B' };
  if (!ok(Object.assign({}, base, { choice_right: 'A,C' }))) out.push('the door refuses two options keyed');
  if (ok(Object.assign({}, base, { accept: 'rule: x' }))) out.push('the door takes a typed key beside the letter (two keys)');
  if (ok(Object.assign({}, base, { choice_right: 'D' }))) out.push('the door takes a letter past the options');
  if (ok(Object.assign({}, base, { choices: 'H+' , choice_right: 'A' }))) out.push('the door takes one option alone');
  if (ok(Object.assign({}, base, { choice_right: undefined }))) out.push('the door takes options without their letter');
  if (ok(Object.assign({}, base, { id: 'S-Q-X-1' }))) out.push('the door takes options on a shared start');
  if (ok(Object.assign({}, base, { notes_private: 'x' }))) out.push('the door takes a detail it does not know');
  /* (the import deletes a detail sent as null: a held typed key is cleared when options arrive; a row without options keeps its own) */
  { const rs = [Object.assign({}, mine), { id: 'Q-X-2', html: '<p>Words</p>', answer: '<p>4</p>', accept: 'rule: x' }]; D.one(rs);
    if (!('accept' in rs[0]) || rs[0].accept !== null) out.push('the door leaves a held typed key beside the letter (two keys on one part)');
    if (rs[1].accept !== 'rule: x') out.push('the door clears the typed key of a row with no options'); }
  if (!ok({ id: 'Q-X-1', html: '<p>Words</p>', answer: '<p>4</p>' })) out.push('the door no longer takes a question\'s plain words');
  return out;
}
module.exports = { run, fail: 'a question keyed by its printed options refuses its whole pack at the door', pass: 'the door takes printed options with their letter, and only those',
  breaks: [{ what: 'the door\'s old keys', p: 'keys' }, { what: 'no letter check', p: 'letter' }, { what: 'a held typed key kept', p: 'held' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('door-choices: ' + x));
  miss.forEach(b => console.error('door-choices: break not caught: ' + b.what));
  const bad = o.length || miss.length; console.log('door-choices: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
