/* @family. — tools/checks/hand-gold.js THE HANDWRITING ENGINES NEVER WRONG ON THEIR GOLD SET (owner: a stronger open-source handwriting reader
   is approved, trusted only if it is never wrong on a gold set; tools/fixtures/hand-gold.json, read by tools/hand-read.py 21 Dec): every line
   where tesseract and TrOCR agree (tools/lib/mark-import.js enginesAgree) gives the number written there, and none where no single number is
   written. Planted: the handwriting engine taken alone. because: owner */
'use strict';
const path = require('path');
function faults(read, plant) {
  let src = read('tools/lib/mark-import.js');
  if (plant) src = src.replace("if (r.length < 3 || !HAND_NUM.test(e) || !r.slice(0, 2).some(t => sameNum(tessOf(t), e))) return '';\n  if ((h.specks || 0) > (e.match(/[.-]/g) || []).length) return '';", "if (!HAND_NUM.test(e)) return '';");
  const m = { exports: {} }; new Function('module', 'exports', 'require', '__dirname', src)(m, m.exports, require, path.join(__dirname, '..', 'lib'));
  const G = JSON.parse(read('tools/fixtures/hand-gold.json')).lines, out = [];
  G.forEach(l => { const e = m.exports.enginesAgree(l);
    if (e && (l.written == null || +e !== +l.written)) out.push('line ' + l.q + '-' + l.k + ' of ' + l.answers + ': the engines agreed on ' + e + ', but ' + (l.written == null ? 'no single number' : l.written) + ' is written'); });
  if (!plant && !G.some(l => m.exports.enginesAgree(l))) out.push('the gold set has no line the engines agree on: it proves nothing');
  return out;
}
module.exports = { fail: 'the handwriting engines gave a key other than what is written', pass: 'the handwriting engines are never wrong on their gold set',
  run: (read, tracked, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the handwriting engine taken alone', p: 'alone' }] };
