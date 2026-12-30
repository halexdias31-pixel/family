/* @family. — tools/lib/lang-sources.js WHERE A LANGUAGE'S WORDS, SOUNDS AND GRAMMAR COME FROM (owner, 26 Dec: every language rests on one
   meaning layer, an interlingua, data/web/meanings.json; no language is hand-built). Plumbing only: a language's reader maps the layer's
   meanings (the NSM primes, and the concepts below) to that language's words through these public sources, never by hand. A language's
   rows live in data/meanings/<lang>.json, each { prime | concept, word, source, ref }; tools/checks/meanings.js checks every row names a
   prime or a concept and a source listed here. No bulk import yet (26 Dec): data/meanings/pt-BR.json is one small worked sample. */
'use strict';
const SOURCES = {
  omw: { what: 'concepts -> words: Open Multilingual WordNet (Portuguese: OpenWordnet-PT), each word a lemma of a synset aligned to Princeton WordNet 3.0',
    url: 'https://omwn.org/', licence: 'per wordnet; OpenWordnet-PT CC BY-SA 3.0; Princeton WordNet licence (BSD-style)', gives: 'words' },
  wikidata: { what: 'concepts -> words: Wikidata lexemes (a lemma, its senses linked to items, its forms), for words WordNet lacks (pronouns, particles)',
    url: 'https://www.wikidata.org/wiki/Wikidata:Lexicographical_data', licence: 'CC0 1.0', gives: 'words' },
  ud: { what: 'grammar labels: Universal Dependencies part-of-speech tags (NOUN, VERB, ...) and features (Tense=Past, ...), the same labels in every treebank',
    url: 'https://universaldependencies.org/', licence: 'guidelines CC BY-SA 4.0; each treebank its own (pt: UD_Portuguese-Bosque CC BY-SA 4.0)', gives: 'grammar' },
  phoible: { what: 'sounds: PHOIBLE, each language\'s phoneme inventory in IPA', url: 'https://phoible.org/', licence: 'CC BY-SA 3.0', gives: 'sounds' },
  ipa: { what: 'sounds: the International Phonetic Alphabet chart, the symbols PHOIBLE writes in', url: 'https://www.internationalphoneticassociation.org/content/ipa-chart', licence: 'CC BY-SA 3.0', gives: 'sounds' },
  nsm: { what: 'a language\'s exponents of the primes, where an NSM study gives them (NSM Homepage, Griffith University)',
    url: 'https://intranet.secure.griffith.edu.au/schools-departments/natural-semantic-metalanguage', licence: 'cited fact (the exponent), no text copied', gives: 'words' }
};
/* THE LAYER'S CONCEPTS beyond the primes: each a language-free step of data/web/meanings.json and its Universal Dependencies label, so a
   language's grammar word for it comes from UD, not by hand */
const CONCEPTS = {
  'naming-word': { claim: 'Some words name someone or something: naming words.', ud: 'NOUN' },
  'doing-word': { claim: 'Some words say what someone does or what happens: doing words.', ud: 'VERB' },
  past: { claim: 'What happened before now is the past; what happens now is the present.', ud: 'Tense=Past' },
  'same-opposite': { claim: 'Some words mean the same as other words, and some mean the opposite.', ud: null }
};
/* ONE LANGUAGE'S READER (the import to come): for a language, which source gives which part */
const reader = lang => ({ lang, words: ['nsm', 'omw', 'wikidata'], grammar: ['ud'], sounds: ['phoible', 'ipa'] });
/* THE LAYER AT IMPORT (owner, 12 Dec "One schema": the build refuses bad rows, so no check guards them). `faults(read, tracked)` lists every row of
   data/web/*.json and data/meanings/*.json that breaks the one meaning layer: not the primes the table counts, a prime with no source the record lists; a rule
   "from the primes ..." naming a non-prime; a meaning step that is not language-free or rests on a language; a language-free step under a
   language ("Spoken <language> is made of its sounds.") that belongs on the layer; a word naming no prime or concept, or from no listed source;
   a concept, or a meaning the English steps rest on, that no step says. `importLayer` refuses (throws) on any; tools/meaning-layer.js runs it
   in every build, and tools/checks/meanings.js plants breaks to see it refuse. */
const LAYER = 'data/web/meanings.json', LANG = /^Spoken (\S+) is made of its sounds\.$/;
const SPEC = /\b(English|Portuguese|dictionary|letters?|spell\w*|alphabet|endings?|s|es|ing|ed|punctuation|comma|apostrophe|capital)\b|[“”"‘’\/()]/i;
const specific = c => SPEC.test(c) || /[^.:;!?]\s+[A-Z][a-z]/.test(c.replace(/^\s*\S+/, ''));
function faults(read, tracked) {
  const WC = require('./web-core.js'), out = [], L = JSON.parse(read(LAYER)), steps = WC.load(read, tracked);
  const primes = L.primes || [], names = new Set(primes.map(x => x.prime));
  const told = Object.values(L.sources || {}).map(x => /\((\d+)\)/.exec(x.what || '')).filter(Boolean).map(m => +m[1]); /* the table's own count, as its source record says */
  if (!told.length || told.some(n => n !== primes.length)) out.push(LAYER + ': ' + primes.length + ' primes, not the ' + told.join(', ') + ' of the table');
  primes.forEach(x => { if (!x.source || !(L.sources || {})[x.source]) out.push(LAYER + ': the prime ' + x.prime + ' has no source the record lists'); });
  const B = WC.build(steps), by = new Map(steps.map(s => [WC.key(s.claim), s]));
  const lang = k => { while (k) { const m = WC.norm(by.get(k).claim).match(LANG); if (m) return m[1]; k = B.parentOf.get(k); } return null; };
  steps.forEach(s => { const k = WC.key(s.claim), on = lang(B.parentOf.get(k)), at = s.file + ': ' + JSON.stringify(WC.norm(s.claim).slice(0, 60));
    const m = /^from the primes (.+)$/.exec(s.rule || ''); if (m) m[1].split(/, | and /).forEach(n => { if (!names.has(n)) out.push(at + ': its rule names ' + n + ', which is no prime'); });
    if (s.file === LAYER) { if (specific(s.claim)) out.push(at + ': a meaning step that is not language-free'); if (on) out.push(at + ': a meaning step resting on ' + on); return; }
    if (on && !/heading|topic/.test(s.rule) && !specific(s.claim)) out.push(at + ': language-free, yet rests on ' + on + ' (it belongs on the meaning layer)'); });
  const claims = new Set(steps.map(s => WC.key(s.claim)));
  Object.entries(CONCEPTS).forEach(([id, c]) => { if (!claims.has(WC.key(c.claim))) out.push('lang-sources: the concept ' + id + ' is no step'); });
  Object.entries(require('../english-web-steps.js').MEANING).forEach(([id, c]) => { if (!claims.has(WC.key(c))) out.push('english-web-steps: ' + id + ' rests on a meaning no step says'); });
  tracked.filter(f => f.startsWith('data/meanings/') && f.endsWith('.json')).forEach(f => (JSON.parse(read(f)).words || []).forEach(w => { const at = f + ': ' + JSON.stringify(w.word);
    if (!(w.prime ? names.has(w.prime) : CONCEPTS[w.concept])) out.push(at + ': names no prime or concept of the layer');
    if (!SOURCES[w.source] || !w.ref) out.push(at + ': no source row in tools/lib/lang-sources.js'); }));
  faults.count = { primes: primes.length, layer: steps.filter(s => s.file === LAYER).length };
  return out;
}
function importLayer(read, tracked) { const o = faults(read, tracked); if (o.length) throw new Error('the meaning layer refuses ' + o.length + ' row(s): ' + o.join('; ')); return faults.count; }
module.exports = { SOURCES, CONCEPTS, reader, DIR: 'data/meanings/', LAYER, LANG, faults, importLayer };
