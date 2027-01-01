/* @family. — tools/checks/stem-retire-door.js AN EMPTY SHARED START'S RETIREMENT IS ONE THE DOOR TAKES (1 Jan, papers runs 53090081813 and
   53101420135: tools/gen/paper-pdfs.js heldEmptyStems retires a held S-Q- start with no words by its card alone, inactive, and
   backend/library-machine.gs libMachineRowOk_ took no card on a start, so each such pack was refused whole, six papers at a time, AQA 7152,
   7672 and STA KS2 2018 among them, their schemes never landing). The door's rule is run here on the reader's own retireRows output; a start
   with words and a card, or a retirement left active, is still refused. Planted: the door's old rule; the retirement left active.
   because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let door = R('backend/library-machine.gs');
  if (p === 'door') door = door.replace(/  if \(\/\^S-Q-\/\.test\(id\) && r\.card != null\) \{[\s\S]*?\n(?=  if \(\/\^S-Q-\/\.test\(id\)\) return)/, '');
  const m = /function libMachineRowOk_\(r\) \{[\s\S]*?\n\}\n/.exec(door);
  if (!m) return ['the door has no libMachineRowOk_'];
  const ok = new Function('colName_', 'LIB_FILES', 'libMachineDrawnOk_', m[0] + '; return libMachineRowOk_;')(k => ({ paperId: 'paper_id' })[k] || k, { questions: { private: ['notes_private'] } }, () => false);
  const P = require('../gen/paper-pdfs.js');
  let rows = P.retireRows([{ row_id: 'S-Q-AQA-7152-2406-3-1', paper_id: 'P-AQA-7152-2406-3', kind: 'preamble', active: 'True' }, { row_id: 'Q-AQA-7152-2406-3-9', paper_id: 'P-AQA-7152-2406-3', kind: 'question', active: 'True' }]);
  if (p === 'active') rows = rows.map(r => Object.assign({}, r, { card: r.card.replace('"active":"False"', '"active":"True"') }));
  rows.forEach(r => { if (!ok(r)) out.push('the door refuses the reader\'s retirement of ' + r.id + ': its whole pack is refused with it'); });
  const card = JSON.stringify({ row_id: 'S-Q-X-1', paper_id: 'P-X', kind: 'preamble', active: 'False' });
  if (ok({ id: 'S-Q-X-1', html: '<p>Words</p>', card })) out.push('the door takes a start with words and a card');
  if (ok({ id: 'S-Q-X-1', card: card.replace('False', 'True') })) out.push('the door takes a start\'s card that is not a retirement');
  if (ok({ id: 'S-Q-X-1', card: card.replace('P-X', 'RS123') })) out.push('the door takes a start\'s card on a hand-made paper');
  if (!ok({ id: 'S-Q-X-1', html: '<p>Words</p>' })) out.push('the door no longer takes a start\'s words');
  return out;
}
module.exports = { run, fail: 'an empty start\'s retirement refuses its whole pack', pass: 'the door takes an empty start\'s retirement, and only that card on a start',
  breaks: [{ what: 'the door\'s old rule', p: 'door' }, { what: 'the retirement left active', p: 'active' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('stem-retire-door: ' + x));
  miss.forEach(b => console.error('stem-retire-door: break not caught: ' + b.what));
  const bad = o.length || miss.length; console.log('stem-retire-door: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
