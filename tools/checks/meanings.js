/* @family. — tools/checks/meanings.js EVERY LANGUAGE RESTS ON ONE MEANING LAYER (owner, 26 Dec: an interlingua, never a language hand-built).
   The build refuses a bad row of the layer at import (tools/lib/lang-sources.js importLayer, run by tools/meaning-layer.js: 65 sourced primes,
   language-free steps on no language, every word naming a prime or concept from a listed source, every concept a step), so no check guards
   the rows: this one tests that the build imports today's layer and refuses each planted break. Planted: a language-free step resting on
   English; a prime missing its source; a Portuguese word that names no prime or concept; the refusal removed. because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const LS = require('../lib/lang-sources.js');
const PLANT = {
  source: ['data/web/meanings.json', t => { const L = JSON.parse(t); delete L.primes[3].source; return JSON.stringify(L); }],
  free: ['data/web/english.json', t => { const E = JSON.parse(t), v = E.steps.find(s => /^To read a word, say the sound/.test(s.claim));
    E.steps.push({ claim: 'Some words say how much or how many.', on: v.claim, rule: 'from the primes MUCH/MANY' }); return JSON.stringify(E); }],
  word: ['data/meanings/pt-BR.json', t => { const P = JSON.parse(t); P.words.push({ prime: 'SPOON', word: 'colher', source: 'omw', ref: 'spoon.n.01' }); return JSON.stringify(P); }]
};
function run(read, tracked, plant) {
  const p = plant && plant.p, pl = PLANT[p], r = pl ? f => (f === pl[0] ? pl[1](read(f)) : read(f)) : read;
  const imp = p === 'lax' ? () => ({}) : LS.importLayer, out = []; /* planted 'lax': the build's refusal removed */
  if (!pl) { try { const n = imp(r, tracked); if (!p) run.count = n; } catch (e) { out.push('the build refuses today\'s layer: ' + e.message); } }
  let thrown = false; const bad = PLANT.word;
  try { imp(f => (f === bad[0] ? bad[1](read(f)) : read(f)), tracked); } catch (e) { thrown = true; }
  if (!thrown) out.push('the build no longer refuses a bad meaning row (tools/lib/lang-sources.js importLayer)');
  if (pl) { try { imp(r, tracked); } catch (e) { out.push('the build refuses: ' + e.message); } }
  return out;
}
module.exports = { fail: 'a language does not rest on the one meaning layer, or the build no longer refuses a bad meaning row',
  pass: 'the build imports the one meaning layer and refuses a bad row (a prime with no source, a language-free step on a language, a word naming no meaning)',
  run, breaks: [{ what: 'a language-free step resting on English', p: 'free' }, { what: 'a prime missing its source', p: 'source' }, { what: 'a Portuguese word naming no prime or concept', p: 'word' }, { what: 'the refusal removed', p: 'lax' }] };
if (require.main === module) {
  const fs = require('fs'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), tracked = require('../meaning-layer.js').files();
  const o = run(read, tracked), missed = module.exports.breaks.filter(b => !run(read, tracked, b).length);
  o.forEach(x => console.error('meanings: ' + x)); missed.forEach(b => console.error('meanings: plant not caught: ' + b.what));
  console.log('meanings: ' + (o.length || missed.length ? 'FAIL (' + o.length + ')' : module.exports.pass + ' ' + JSON.stringify(run.count)));
  process.exit(o.length || missed.length ? 1 : 0);
}
