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
module.exports = { SOURCES, CONCEPTS, reader, DIR: 'data/meanings/' };
