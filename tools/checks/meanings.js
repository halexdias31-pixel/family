/* @family. — tools/checks/meanings.js EVERY LANGUAGE RESTS ON ONE MEANING LAYER (owner, 26 Dec: an interlingua, never a language hand-built).
   Over data/web/meanings.json (the NSM primes, recorded facts, and the language-free steps), tools/lib/lang-sources.js and data/meanings/*.json:
   - every prime has a source the record lists (the primes are given, never derived), and there are the 65 of the 2017 table;
   - a meaning step is language-free and rests on no language; a step whose rule is "from the primes ..." names only primes;
   - a step under a language ("Spoken <language> is made of its sounds.") whose claim is language-free (no language's name, letters, spelled
     forms, quoted or bracketed examples, or proper names) is in the wrong place: it belongs on the meaning layer;
   - every per-language word names a prime or a concept of the layer, from a source tools/lib/lang-sources.js lists;
   - every concept of tools/lib/lang-sources.js, and every meaning the English steps rest on (tools/english-web-steps.js MEANING), is a step.
   Planted: a language-free step resting on English; a prime missing its source; a Portuguese word that names no prime or concept. because: owner */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..', '..');
const req = require('module').createRequire(path.join(ROOT, 'tools', 'x.js'));
const WC = req('./lib/web-core.js'), LS = req('./lib/lang-sources.js');
const LAYER = 'data/web/meanings.json', LANG = /^Spoken (\S+) is made of its sounds\.$/;
const SPEC = /\b(English|Portuguese|dictionary|letters?|spell\w*|alphabet|endings?|s|es|ing|ed|punctuation|comma|apostrophe|capital)\b|[“”"‘’\/()]/i;
const specific = c => SPEC.test(c) || /[^.:;!?]\s+[A-Z][a-z]/.test(c.replace(/^\s*\S+/, ''));
function faults(read, tracked, plant) {
  const p = plant && plant.p, out = [], L = JSON.parse(read(LAYER)), steps = WC.load(read, tracked);
  const primes = (L.primes || []).map(x => Object.assign({}, x));
  if (p === 'source') delete primes[3].source;
  const names = new Set(primes.map(x => x.prime));
  if (primes.length !== 65) out.push(LAYER + ': ' + primes.length + ' primes, not the 65 of the table');
  primes.forEach(x => { if (!x.source || !(L.sources || {})[x.source]) out.push(LAYER + ': the prime ' + x.prime + ' has no source the record lists'); });
  if (p === 'free') { const v = steps.find(s => /^To read a word, say the sound/.test(s.claim)); steps.push({ claim: 'Some words say how much or how many.', on: v.claim, rule: 'from the primes MUCH/MANY', file: 'data/web/english.json' }); }
  const B = WC.build(steps), by = new Map(steps.map(s => [WC.key(s.claim), s]));
  const lang = k => { while (k) { const m = WC.norm(by.get(k).claim).match(LANG); if (m) return m[1]; k = B.parentOf.get(k); } return null; };
  steps.forEach(s => { const k = WC.key(s.claim), on = lang(B.parentOf.get(k)), at = s.file + ': ' + JSON.stringify(WC.norm(s.claim).slice(0, 60));
    const m = /^from the primes (.+)$/.exec(s.rule || ''); if (m) m[1].split(/, | and /).forEach(n => { if (!names.has(n)) out.push(at + ': its rule names ' + n + ', which is no prime'); });
    if (s.file === LAYER) { if (specific(s.claim)) out.push(at + ': a meaning step that is not language-free'); if (on) out.push(at + ': a meaning step resting on ' + on); return; }
    if (on && !/heading|topic/.test(s.rule) && !specific(s.claim)) out.push(at + ': language-free, yet rests on ' + on + ' (it belongs on the meaning layer)'); });
  const claims = new Set(steps.map(s => WC.key(s.claim)));
  Object.entries(LS.CONCEPTS).forEach(([id, c]) => { if (!claims.has(WC.key(c.claim))) out.push('lang-sources: the concept ' + id + ' is no step'); });
  Object.entries(req('./english-web-steps.js').MEANING).forEach(([id, c]) => { if (!claims.has(WC.key(c))) out.push('english-web-steps: ' + id + ' rests on a meaning no step says'); });
  tracked.filter(f => f.startsWith(LS.DIR) && f.endsWith('.json')).forEach(f => { const words = JSON.parse(read(f)).words || [];
    if (p === 'word') words.push({ prime: 'SPOON', word: 'colher', source: 'omw', ref: 'spoon.n.01' });
    words.forEach(w => { const at = f + ': ' + JSON.stringify(w.word);
      if (!(w.prime ? names.has(w.prime) : LS.CONCEPTS[w.concept])) out.push(at + ': names no prime or concept of the layer');
      if (!LS.SOURCES[w.source] || !w.ref) out.push(at + ': no source row in tools/lib/lang-sources.js'); }); });
  faults.count = { primes: primes.length, layer: steps.filter(s => s.file === LAYER).length };
  return out;
}
module.exports = { guards: 'rows', fail: 'a language does not rest on the one meaning layer (a prime with no source, a language-free step resting on a language, or a word that names no meaning)',
  pass: 'every language rests on the one meaning layer: 65 sourced primes, language-free steps on no language, each language\'s words naming a prime or concept from a listed source',
  run: (read, tracked, plant) => faults(read, tracked, plant),
  breaks: [{ what: 'a language-free step resting on English', p: 'free' }, { what: 'a prime missing its source', p: 'source' }, { what: 'a Portuguese word naming no prime or concept', p: 'word' }] };
if (require.main === module) {
  const fs = require('fs'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tracked = require('child_process').execSync('git ls-files -co --exclude-standard data/web data/meanings', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const o = faults(read, tracked), missed = module.exports.breaks.filter(b => !faults(read, tracked, b).length);
  o.forEach(x => console.error('meanings: ' + x)); missed.forEach(b => console.error('meanings: plant not caught: ' + b.what));
  console.log('meanings: ' + (o.length || missed.length ? 'FAIL (' + o.length + ')' : module.exports.pass + ' ' + JSON.stringify(faults.count)));
  process.exit(o.length || missed.length ? 1 : 0);
}
