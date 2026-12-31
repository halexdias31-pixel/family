/* @family. — tools/checks/words-version.js A MEMO OF WORDS KEYS ON THEIR VERSION, NEVER ON THEIR COUNT (31 Dec: js/learn.js learnRows_ keyed its
   rows on Object.keys(LEARN.words).length, so words replaced at the same count, a re-read paper or an edit, drew stale rows; Checks run
   52962011834, furniture-out "Made-up html"). LEARN.words is a Proxy that moves WORDS_V_ on every write and delete, as LEARN.tried moves
   TRIED_V_; no file of js/ keys anything on how many words have come. The page side is tools/checks/furniture-out.js (break `memo`).
   Planted: the Proxy gone; a memo keyed on the count again. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let L = read('js/learn.js');
  if (p === 'proxy') L = L.replace(/words: new Proxy\(\{\}, \{ set: \(t, k, v\) => \{ t\[k\] = v; WORDS_V_\+\+;/, 'words: new Proxy({}, { set: (t, k, v) => { t[k] = v;');
  if (p === 'count') L = L.replace('const wn = WORDS_V_', 'const wn = Object.keys(LEARN.words).length');
  if (!/words: new Proxy\(\{\}, \{ set: \(t, k, v\) => \{ t\[k\] = v; WORDS_V_\+\+; return true; \}, deleteProperty: \(t, k\) => \{ delete t\[k\]; WORDS_V_\+\+;/.test(L)) out.push('js/learn.js: LEARN.words is not the Proxy that moves WORDS_V_ on every write and delete');
  const files = fs.readdirSync(path.join(__dirname, '../../js')).filter(f => f.endsWith('.js'));
  files.forEach(f => { const t = f === 'learn.js' ? L : read('js/' + f); if (/Object\.keys\(LEARN\.words\)\.length/.test(t)) out.push('js/' + f + ': keyed on how many words have come, not WORDS_V_'); });
  return out;
}
module.exports = { run, fail: 'a memo of words keys on their count', pass: 'every memo of words keys on WORDS_V_, moved by every write',
  breaks: [{ what: 'the Proxy not moving the version', p: 'proxy' }, { what: 'a memo keyed on the count', p: 'count' }] };
if (require.main === module) { const read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8'); const o = run(read);
  o.forEach(x => console.error('words-version: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('words-version: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
