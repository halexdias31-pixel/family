/* @family. — tools/checks/public-words-key.js THE PUBLIC WORDS' KEY IS WHAT A FETCH KEEPS (31 Dec: a new flag reader in
   tools/lib/public-words.js changed the file's hash, so every group was fetched again, hours, while unmarkable Greek questions stayed live).
   tools/public-words.js keyOf: the same for the same kept and never-kept fields, whatever else changed; different when a row keeps another
   field or a field joins the never-kept. And --groups fetches named groups again at once. Planted: the key the file's hash. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const out = [], src = fs.readFileSync(path.join(ROOT, 'tools/public-words.js'), 'utf8');
  const { keyOf: real } = require('../public-words.js');
  const keyOf = plant ? (w, a) => real(w, a) + require('crypto').createHash('sha256').update(String(Math.random())).digest('hex').slice(0, 2) : real;
  const w = [{ act: 'question', keep: ['html', 'asks'] }, { act: 'question', keep: ['asks', 'html'] }, { act: 'info', keep: ['html'] }], A = new Set(['answer']);
  const k = keyOf(w, A);
  if (keyOf(w.slice().reverse(), new Set(['answer'])) !== k) out.push('the key moves when nothing a fetch keeps changed');
  if (keyOf(w.concat({ act: 'question', keep: ['html', 'diagram'] }), A) === k) out.push('the key stays when a row keeps another field');
  if (keyOf(w, new Set(['answer', 'accept'])) === k) out.push('the key stays when a field joins the never-kept');
  if (/RULE_FILES|readFileSync\(path\.join\(ROOT, f\)\)/.test(src)) out.push('tools/public-words.js still keys by a file');
  if (!/process\.argv\.indexOf\('--groups'\)/.test(src)) out.push('tools/public-words.js has no --groups (a server fix waits on a whole refetch)');
  return out;
}
module.exports = { run, fail: 'the public words are fetched again whole for a change to what is not kept', pass: 'the public words key by what a fetch keeps; --groups fetches a few again',
  breaks: [{ what: 'the key moving on anything' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('public-words-key: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
