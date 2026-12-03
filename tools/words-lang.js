#!/usr/bin/env node
/* @step fast — words.json -> data/settings/words.<lang>.json and js/words-lang.js, from Wikidata's human-made lexemes, then Wiktionary's translation tables, because: persons (each reads best in their own language) */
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
const KAIKKI = 'https://kaikki.org/dictionary/English/meaning/'; // because: world:wiktionary (kaikki.org's machine-readable English Wiktionary, CC BY-SA)
const BATCH = 80; // because: world:wikidata (a query's VALUES list kept well under the service's 60 s limit)
const lemmaOf = s => (typeof s === 'string' && !/[{}]/.test(s) && /^[\p{L}][\p{L} '’-]*$/u.test(s.trim()) && s.trim().split(/\s+/).length <= 3) ? s.trim().toLowerCase() : null;
const lit = s => '"' + s.replace(/["\\]/g, '\\$&') + '"@en';
/* A LANGUAGE AS SPOKEN IN ONE COUNTRY (a BCP 47 locale such as pt-BR; owner, 3 Dec: his Portuguese is Brazilian): its base language's
   lexemes, preferring the lemma or label the source tags with the locale, and a Wiktionary translation tagged with its country (CLDR's
   English name for the region, Intl.DisplayNames); one tagged with another country only is never taken. because: world:wikidata, world:wiktionary */
const baseOf = l => String(l).split('-')[0].toLowerCase(), regionOf = l => String(l).split('-')[1] || '';
const REGION_NAMES = (() => { const d = new Intl.DisplayNames(['en'], { type: 'region' }), o = new Set(), A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const a of A) for (const b of A) { try { const n = d.of(a + b); if (n && n !== a + b) o.add(n); } catch (e) { /* not a region */ } } return o; })();
const regionName = l => { const r = regionOf(l); return r ? new Intl.DisplayNames(['en'], { type: 'region' }).of(r.toUpperCase()) : ''; };

async function ask(lemmas, lang) {
  const code = baseOf(lang), item = LANG_ITEM[code], loc = lang.toLowerCase(), tags = '"' + code + '"' + (loc !== code ? ', "' + loc + '"' : '');
  const q = 'SELECT ?en ?s ?cat ?tl ?t ?ti WHERE { VALUES ?en {' + lemmas.map(lit).join(' ') + '} ?l dct:language wd:' + LANG_ITEM.en +
    '; wikibase:lemma ?en; wikibase:lexicalCategory ?cat; ontolex:sense ?s. OPTIONAL { ?s wdt:P5972 ?ts. ?tl ontolex:sense ?ts; dct:language wd:' + item +
    '; wikibase:lemma ?t FILTER(lang(?t) IN (' + tags + ')) } OPTIONAL { ?s wdt:P5137 ?it. ?it rdfs:label ?ti FILTER(lang(?ti) IN (' + tags + ')) } }';
  const r = await fetch(ENDPOINT + '?query=' + encodeURIComponent(q), { headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'family-site-build/1.0 (static site build)' } });
  if (!r.ok) throw new Error('wikidata ' + r.status);
  /* one word per translation lexeme (or item): the locale's own lemma or label where the source has one, else the base language's */
  const best = new Map(), rank = x => (x && x['xml:lang'] && x['xml:lang'].toLowerCase() === loc ? 2 : x ? 1 : 0);
  for (const b of (await r.json()).results.bindings) { const k = [b.en.value, b.s.value, b.cat.value, b.tl ? b.tl.value : ''].join('|'), o = best.get(k);
    if (!o) { best.set(k, b); continue; }
    if (rank(b.t) > rank(o.t)) o.t = b.t; if (rank(b.ti) > rank(o.ti)) o.ti = b.ti; }
  return [...best.values()];
}

/* WIKTIONARY'S TRANSLATION TABLES (kaikki.org), for a text Wikidata left in English: taken only when every translation the English
   entry lists into the language, across all its senses and parts of speech, is one and the same word, and no entry is another word's form (else it stays English). */
async function kaikki(lemma, locale) {
  const lang = baseOf(locale), mine = regionName(locale);
  const r = await fetch(KAIKKI + lemma[0] + '/' + lemma.slice(0, 2) + '/' + encodeURIComponent(lemma) + '.jsonl', { headers: { 'User-Agent': 'family-site-build/1.0 (static site build)' } });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error('kaikki ' + r.status);
  const got = new Set(), local = new Set();
  for (const line of (await r.text()).split('\n')) {
    if (!line.trim()) continue;
    const e = JSON.parse(line);
    if ((e.senses || []).some(s => s.form_of || s.alt_of || (s.tags || []).includes('form-of'))) return null; // another word's form (found = find's past): its sense is unknown
    for (const t of [...(e.translations || []), ...(e.senses || []).flatMap(s => s.translations || [])])
      if ((t.code === lang || t.lang_code === lang) && t.word) { const where = (t.tags || []).filter(g => REGION_NAMES.has(g));
        if (mine && where.includes(mine)) local.add(t.word.trim()); else if (!where.length || !mine) got.add(t.word.trim()); }
  }
  for (const w of local) got.add(w);
  return got.size === 1 ? [...got][0] : null;
}

async function pickAll(lemmas, lang) {
  const senses = {}, found = {};
  for (let i = 0; i < lemmas.length; i += BATCH) for (const b of await ask(lemmas.slice(i, i + BATCH), lang)) {
    const en = b.en.value; (senses[en] = senses[en] || new Set()).add(b.s.value);
    const t = b.t ? b.t.value : b.ti && /Q1084$/.test(b.cat.value) ? b.ti.value : null;
    if (t) (found[en] = found[en] || new Set()).add(t);
  }
  const pick = {};
  for (const l of lemmas) if (senses[l] && senses[l].size === 1 && found[l] && found[l].size === 1) pick[l] = [...found[l]][0];
  const rest = lemmas.filter(l => !pick[l]);
  for (let i = 0; i < rest.length; i += 8) await Promise.all(rest.slice(i, i + 8).map(async l => { const t = await kaikki(l, lang); if (t) pick[l] = t; }));
  return pick;
}
/* THE FACTS' OWN WORDS (FACT_WORDS, tools/facts-gate.js) in the language, by the same two sources and the same one-clear-translation rule. */
const FG = require('./facts-gate.js');
const AXIOMS = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/axioms.json'), 'utf8'));
/* A FACT WORD'S ONE SENSE (axioms.json `senses`, should: each word in one sense only): its Wikidata English sense L…-S… says it in the
   language through that sense alone: the language's lexeme sense it names as a translation (P5972, either way round), else the language's
   lexeme senses that name the same item (P5137); taken only when that gives exactly one word. because: world:wikidata */
async function bySense(senses, lang) {
  const ids = [...new Set(Object.values(senses).filter(v => /^L\d+-S\d+$/.test(v)))], got = {};
  if (!ids.length) return {};
  const code = baseOf(lang), loc = lang.toLowerCase();
  const L = 'dct:language wd:' + LANG_ITEM[code] + '; wikibase:lemma ?t', q = 'SELECT ?s ?tl ?t ?k WHERE { VALUES ?s {' + ids.map(i => 'wd:' + i).join(' ') +
    '} { { ?s wdt:P5972 ?ts } UNION { ?ts wdt:P5972 ?s } ?tl ontolex:sense ?ts; ' + L + '. BIND(1 AS ?k) } UNION { ?s wdt:P5137 ?it. ?ts wdt:P5137 ?it. ?tl ontolex:sense ?ts; ' + L +
    '. BIND(2 AS ?k) } FILTER(lang(?t) IN ("' + code + '", "' + loc + '")) }';
  const r = await fetch(ENDPOINT + '?query=' + encodeURIComponent(q), { headers: { Accept: 'application/sparql-results+json', 'User-Agent': 'family-site-build/1.0 (static site build)' } });
  if (!r.ok) throw new Error('wikidata ' + r.status);
  const best = new Map(); /* one lemma per lexeme: the locale's own where it has one */
  for (const b of (await r.json()).results.bindings) { const key = b.s.value + '|' + b.k.value + '|' + b.tl.value, o = best.get(key);
    if (!o || (b.t['xml:lang'] || '').toLowerCase() === loc) best.set(key, b); }
  for (const b of best.values()) { const id = b.s.value.split('/').pop(), k = b.k.value; ((got[id] = got[id] || {})[k] = got[id][k] || new Set()).add(b.t.value); }
  const out = {};
  for (const [w, id] of Object.entries(senses)) { const g = got[id] || {}, one = [g[1], g[2]].find(x => x && x.size === 1); if (one && !(g[1] && g[1].size > 1)) out[w] = [...one][0]; }
  return out;
}
const factWords = () => { try { return FG.words(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/axioms.json'), 'utf8'))); } catch (e) { return []; } };
async function one(lang) {
  const words = WJ.words || {}, fw = factWords();
  const pick = await pickAll([...new Set(Object.values(words).concat(fw).map(lemmaOf).filter(Boolean))], lang);
  const senses = AXIOMS().senses || {}, sensed = await bySense(senses, lang), facts = {};
  for (const w of fw) { const t = senses[w] ? sensed[w] : pick[w]; if (t) facts[w] = t; } // a pinned word goes only through its sense
  const out = {};
  for (const [k, v] of Object.entries(words)) {
    const l = lemmaOf(v), t = l && pick[l];
    if (!t) continue;
    out[k] = /^\p{Lu}/u.test(v.trim()) ? t[0].toLocaleUpperCase(lang) + t.slice(1) : t;
  }
  return { words: out, facts };
}

/* WHAT SHOWS ON SCREEN: each fact word the page says (a literal W_('…') in js/), and in each language W_ gives its word there or, with
   none, the English one, never '' (a fact word with no translation falls back visibly; the build stops otherwise). because: persons */
function onScreen(factsLang) {
  const said = new Set();
  for (const f of fs.readdirSync(path.join(ROOT, 'js'))) if (f.endsWith('.js'))
    for (const m of fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').matchAll(/\bW_\(\s*'([^']+)'\s*\)/g)) said.add(m[1]);
  const fw = factWords(), shown = [...said].filter(w => fw.includes(w)).sort(), senses = AXIOMS().senses || {};
  const loose = shown.filter(w => !/^L\d+-S\d+$/.test(senses[w] || ''));
  if (loose.length) throw new Error('words-lang: fact word(s) on screen with no one sense in axioms.json senses: ' + loose.join(', ') + ' (should: each word in one sense only)');
  const vm = require('vm'), FB = FG.block([], fw);
  for (const lang of Object.keys(factsLang)) {
    const ctx = { WORDS_LANG: {}, FACT_WORDS_LANG: factsLang, lang_: () => lang }; ctx.WORDS_LANG[lang] = {};
    vm.runInNewContext(FB + 'this.W_ = W_;', ctx);
    const gone = shown.filter(w => !ctx.W_(w));
    if (gone.length) throw new Error('words-lang: ' + lang + ' W_ shows nothing for ' + gone.join(', '));
    const n = shown.filter(w => factsLang[lang][w]).length;
    console.log('words-lang: ' + lang + ' on screen ' + n + '/' + shown.length + ' fact words, each with its one sense (' + (shown.length ? 100 * n / shown.length : 100).toFixed(1) + '%), fact words ' + Object.keys(factsLang[lang]).length + '/' + fw.length + '; the rest show in English');
  }
}

async function run() {
  const all = {}, facts = {};
  for (const lang of WJ.languages || []) {
    if (!LANG_ITEM[baseOf(lang)]) throw new Error('words-lang: no Wikidata item for language ' + lang + ' (add it to LANG_ITEM)');
    const file = path.join(ROOT, 'data/settings/words.' + lang + '.json');
    let words, fl;
    try { ({ words, facts: fl } = await one(lang)); writeIfChanged(file, JSON.stringify({ _about: 'BUILT by tools/words-lang.js from Wikidata lexemes; never edit, never committed.', because: 'world:wikidata', words, facts: fl }, null, 1) + '\n'); }
    catch (e) { const o = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}; words = o.words || {}; fl = o.facts || {}; console.log('words-lang: ' + lang + ' not fetched (' + e.message + '); ' + (Object.keys(words).length ? 'kept the last copy' : 'English stays')); }
    all[lang] = words; facts[lang] = fl;
    const n = Object.keys(WJ.words || {}).length;
    console.log('words-lang: ' + lang + ' ' + Object.keys(words).length + '/' + n + ' texts (' + (100 * Object.keys(words).length / n).toFixed(1) + '%)');
  }
  writeIfChanged(path.join(ROOT, 'js/words-lang.js'), '/* BUILT by tools/words-lang.js (data/settings/words.<lang>.json); never edit, never committed. */\nconst WORDS_LANG = ' + JSON.stringify(all) + ';\nconst FACT_WORDS_LANG = ' + JSON.stringify(facts) + ';\n');
  onScreen(facts);
}
module.exports = { run };
if (require.main === module) run().catch(e => { console.error(e); process.exit(1); });
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/words.json", "data/settings/axioms.json"], "writes": ["data/settings/words.*.json", "js/words-lang.js"]};
