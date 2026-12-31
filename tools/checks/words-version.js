/* @family. — tools/checks/words-version.js A MEMO OF WORDS KEYS ON THEIR VERSION, NEVER ON THEIR COUNT (31 Dec: js/learn.js learnRows_ keyed its
   rows on Object.keys(LEARN.words).length, so words replaced at the same count, a re-read paper or an edit, drew stale rows; Checks run
   52962011834, furniture-out "Made-up html"). LEARN.words moves WORDS_V_ on every write and delete (run in a vm on a made-up word), as LEARN.tried moves
   TRIED_V_; no file of js/ keys anything on how many words have come. The page side is tools/checks/furniture-out.js (break `memo`).
   Planted: the Proxy gone; a memo keyed on the count again. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let L = read('js/learn.js');
  if (p === 'proxy') L = L.replace(/words: new Proxy\(\{\}, \{ set: \(t, k, v\) => \{ t\[k\] = v; WORDS_V_\+\+;/, 'words: new Proxy({}, { set: (t, k, v) => { t[k] = v;');
  if (p === 'count') L = L.replace('const wn = WORDS_V_', 'const wn = Object.keys(LEARN.words).length');
  /* RUN, NOT READ: LEARN and its versions, made in a vm from js/learn.js's own statements; a word written, written again at the same count, deleted */
  const decl = n => (L.match(new RegExp('^(?:let|const) ' + n + '\\b[^\\n]*', 'm')) || [''])[0], b = {};
  try { require('vm').runInNewContext([decl('ANS_V_'), decl('WORDS_V_'), decl('TRIED_V_'), decl('LEARN'), 'const v = () => WORDS_V_; const a = v(); LEARN.words.q1 = { html: "a" }; const x = v(); LEARN.words.q1 = { html: "b" }; const y = v(); delete LEARN.words.q1; this.r = [a, x, y, v()];'].join('\n'), b); }
  catch (e) { out.push('js/learn.js: LEARN and WORDS_V_ do not run: ' + e.message); }
  if (b.r) { const [a, x, y, z] = b.r; if (!(x > a && y > x && z > y)) out.push('js/learn.js: a write or delete to LEARN.words leaves WORDS_V_ where it was (' + b.r.join(', ') + ')'); }
  const files = fs.readdirSync(path.join(__dirname, '../../js')).filter(f => f.endsWith('.js'));
  files.forEach(f => { const t = f === 'learn.js' ? L : read('js/' + f); if (/Object\.keys\(LEARN\.words\)\.length/.test(t)) out.push('js/' + f + ': keyed on how many words have come, not WORDS_V_'); });
  return out;
}
module.exports = { run, fail: 'a memo of words keys on their count', pass: 'every memo of words keys on WORDS_V_, moved by every write',
  breaks: [{ what: 'the Proxy not moving the version', p: 'proxy' }, { what: 'a memo keyed on the count', p: 'count' }] };
if (require.main === module) { const read = x => fs.readFileSync(path.join(__dirname, '../..', x), 'utf8'); const o = run(read);
  o.forEach(x => console.error('words-version: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('words-version: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
