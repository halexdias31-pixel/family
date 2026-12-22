/* @family. — tools/checks/ledger-move.js THE LEDGER'S MOVE LOSES NOTHING AND NEVER WRITES THE OLD BOOK (backend/ledger-move.gs; 22 Dec: the Ledger
   too large to edit). Read from the code: the old book is only read (no write call on it); each batch is read back from the new book; a
   lib_questions row is rewritten only when its words serve back byte for byte; the switch needs the copy done and the new id's confirmation, and
   keeps the old id; the door asks the CI key. Planted: each taken out. because: owner+should.safe */
'use strict';
const fs = require('fs'), path = require('path');
function faults(plant) {
  let s = fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'ledger-move.gs'), 'utf8'); const out = [];
  if (plant === 'back') s = s.replace("if (JSON.stringify(lmPlain_(d.getValues())) !== JSON.stringify(lmPlain_(vals)))", 'if (false)');
  if (plant === 'old') s = s.replace('const n = Math.min(', "src.getRange(1, 1).setValue('x'); const n = Math.min(");
  if (plant === 'serve') s = s.replace('if (figsIn_(json) !== have.json) return { inline: true };', '');
  if (plant === 'confirm') s = s.replace("if (S(p.confirm) !== st.newId.slice(-LM_.confirm))", 'if (false)');
  if (!/if \(JSON\.stringify\(lmPlain_\(d\.getValues\(\)\)\) !== JSON\.stringify\(lmPlain_\(vals\)\)\) throw/.test(s)) out.push('a copied batch is not read back from the new book');
  if (/\b(?:src|old)\.(?:getRange\([^)]*\)\.)?(?:setValue|setValues|setNumberFormats|insertSheet|deleteSheet|deleteRows|clear|appendRow|insertRowsAfter|insertColumnsAfter|setFrozenRows)\b|src\.getRange\([^)]*\)\.set/.test(s)) out.push('the move writes to the old Ledger (it must stay whole, the way back)');
  if (!/if \(figsIn_\(json\) !== have\.json\) return \{ inline: true \};/.test(s)) out.push('a lib_questions row may be rewritten though it does not serve back as it was');
  if (!/if \(!st \|\| !st\.done \|\| !st\.newId\) return/.test(s) || !/if \(S\(p\.confirm\) !== st\.newId\.slice\(-LM_\.confirm\)\)/.test(s) || !/setProperty\('LEDGER_ID_OLD', st\.oldId\)/.test(s)) out.push('the switch may happen unchecked, unconfirmed, or without keeping the old id');
  if (!/if \(!lmKeyOk_\(p\.key\)\) return \{ error: 'refused' \}/.test(s)) out.push('the move door is open without the CI key');
  return out;
}
module.exports = { fail: 'the Ledger move could lose data, write the old book, or switch unchecked', pass: 'the move reads the old Ledger only, reads each batch back, and switches only checked and confirmed',
  run: (t, tr, p) => faults(p && p.p), breaks: ['back', 'old', 'serve', 'confirm'].map(p => ({ what: p + ' taken out', p })) };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('ledger-move: ' + x)); console.log('ledger-move: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
