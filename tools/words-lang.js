#!/usr/bin/env node
/* @step fast — words.json -> data/settings/words.<lang>.json and js/words-lang.js, from Wikidata's human-made lexemes because: persons (each reads best in their own language) */
/* @family. — tools/words-lang.js THE SITE'S WORDS IN OTHER LANGUAGES, NEVER GUESSED (owner fact no-ai; because: world:wikidata).
   For each language in words.json `languages`, each text is looked up as an English lexeme on Wikidata (query.wikidata.org). A text is
   translated only when every English lexeme with that lemma has, in all, exactly one sense, and that sense names exactly one word in the
   language (its P5972 translation lexeme's lemma, or, for a noun, its P5137 item's label: an item names a thing, so a verb such as Delete is never given a noun). Anything else (a text with {vars}, a word of several senses,
   no published translation, no network) stays in English: true-now, no guessed translations. Built on deploy, never committed. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, writeIfChanged } = require('./lib/gen.js');
const WJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/words.json'), 'utf8'));
/* WIKIDATA'S ITEM FOR EACH LANGUAGE (because: world:wikidata — ISO 639-1 code -> its Wikidata item); English is the source. */
const LANG_ITEM = { en: 'Q1860', pt: 'Q5146', es: 'Q1321', fr: 'Q150', de: 'Q188', it: 'Q652' };
const ENDPOINT = 'https://query.wikidata.org/sparql';
const BATCH = 80; // because: world:wikidata (a query's VALUES list kept well under the service's 60 s limit)
const lemmaOf = s => (typeof s === 'string' && !/[{}]/.test(s) && /^[\p{L}][\p{L} '’-]*$/u.test(s.trim()) && s.trim().split(/\s+/).length <= 3) ? s.trim().toLowerCase() : null;
const lit = s => '"' + s.replace(/["\\]/g, '\\$&') + '"@en';

async function ask(lemmas, item) {
  const code = Object.keys(LANG_ITEM).find(k => LANG_ITEM[k] === item);
  const q = 'SELECT ?en ?s ?cat ?t ?ti WHERE { VALUES ?en {' + lemmas.map(lit).join(' ') + '} ?l dct:language wd:' + LANG_ITEM.en +
    '; wikibase:lemma ?en; wikibase:lexicalCategory ?cat; ontolex:sense ?s. OPTIONAL { ?s wdt:P5972 ?ts. ?tl ontolex:sense ?ts; dct:language wd:' + item +
    '; wikibase:lemma ?t } OPTIONAL { ?s wdt:P5137 ?it. ?it rdfs:label ?ti FILTER(lang(?ti) = "' + code + '") } }';
  const r = await fetch(ENDPOINT + '?query=' + encodeURIComponent(q), { headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'family-site-build/1.0 (static site build)' } });
  if (!r.ok) throw new Error('wikidata ' + r.status);
  return (await r.json()).results.bindings;
}

async function one(lang) {
  const words = WJ.words || {}, lemmas = [...new Set(Object.values(words).map(lemmaOf).filter(Boolean))];
  const senses = {}, found = {};
  for (let i = 0; i < lemmas.length; i += BATCH) for (const b of await ask(lemmas.slice(i, i + BATCH), LANG_ITEM[lang])) {
    const en = b.en.value; (senses[en] = senses[en] || new Set()).add(b.s.value);
    const t = b.t ? b.t.value : b.ti && /Q1084$/.test(b.cat.value) ? b.ti.value : null;
    if (t) (found[en] = found[en] || new Set()).add(t);
  }
  const out = {};
  for (const [k, v] of Object.entries(words)) {
    const l = lemmaOf(v);
    if (!l || !senses[l] || senses[l].size !== 1 || !found[l] || found[l].size !== 1) continue;
    const t = [...found[l]][0];
    out[k] = /^\p{Lu}/u.test(v.trim()) ? t[0].toLocaleUpperCase(lang) + t.slice(1) : t;
  }
  return out;
}

async function run() {
  const all = {};
  for (const lang of WJ.languages || []) {
    if (!LANG_ITEM[lang]) throw new Error('words-lang: no Wikidata item for language ' + lang + ' (add it to LANG_ITEM)');
    const file = path.join(ROOT, 'data/settings/words.' + lang + '.json');
    let words;
    try { words = await one(lang); writeIfChanged(file, JSON.stringify({ _about: 'BUILT by tools/words-lang.js from Wikidata lexemes; never edit, never committed.', because: 'world:wikidata', words }, null, 1) + '\n'); }
    catch (e) { words = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).words : {}; console.log('words-lang: ' + lang + ' not fetched (' + e.message + '); ' + (Object.keys(words).length ? 'kept the last copy' : 'English stays')); }
    all[lang] = words;
    const n = Object.keys(WJ.words || {}).length;
    console.log('words-lang: ' + lang + ' ' + Object.keys(words).length + '/' + n + ' texts (' + (100 * Object.keys(words).length / n).toFixed(1) + '%)');
  }
  writeIfChanged(path.join(ROOT, 'js/words-lang.js'), '/* BUILT by tools/words-lang.js (data/settings/words.<lang>.json); never edit, never committed. */\nconst WORDS_LANG = ' + JSON.stringify(all) + ';\n');
}
module.exports = { run };
if (require.main === module) run().catch(e => { console.error(e); process.exit(1); });
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/words.json"], "writes": ["data/settings/words.*.json", "js/words-lang.js"]};
