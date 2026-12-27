#!/usr/bin/env node
/* @step fast — data/settings/words.<lang>.json (read by tools/gen.js from Wikidata and Wiktionary, its card world:wikidata) -> js/words-lang.js; fails when a fact word on screen has no one sense. because: persons (each reads best in their own language) */
/* @family. — tools/words-lang.js THE SITE'S WORDS IN OTHER LANGUAGES, NEVER GUESSED (owner fact no-ai; because: world:wikidata). The words are
   read by tools/gen.js (shape lexemes, tools/gen/lexemes.js) into data/settings/words.<lang>.json; this joins them into js/words-lang.js and
   proves each fact word on screen shows in each language. Built on deploy, never committed. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, writeIfChanged } = require('./lib/gen.js');
const WJ = require('./lib/words-file.js').of(); /* settings.json words */
const SV_ = k => require('./lib/one-settings.js').values()[k]; /* a setting's value, read the one way */
const factWords = () => SV_('factWords') || [];
/* WHAT SHOWS ON SCREEN: each fact word the page says (a literal W_('…') in js/), and in each language W_ gives its word there or, with
   none, the English one, never '' (a fact word with no translation falls back visibly; the build stops otherwise). because: persons */
function onScreen(factsLang) {
  const said = new Set();
  for (const f of fs.readdirSync(path.join(ROOT, 'js'))) if (f.endsWith('.js'))
    for (const m of fs.readFileSync(path.join(ROOT, 'js', f), 'utf8').matchAll(/\bW_\(\s*'([^']+)'\s*\)/g)) said.add(m[1]);
  const fw = factWords(), shown = [...said].filter(w => fw.includes(w)).sort(), senses = SV_('senses') || {};
  const loose = shown.filter(w => !/^L\d+-S\d+$/.test(senses[w] || ''));
  if (loose.length) throw new Error('words-lang: fact word(s) on screen with no one sense in settings.json senses: ' + loose.join(', ') + ' (should: each word in one sense only)');
  const vm = require('vm'), FB = 'const SHARED_SETTINGS = ' + JSON.stringify({ factWords: fw }) + ';\n' + fs.readFileSync(path.join(ROOT, 'js/shared.js'), 'utf8').split('\n').find(l => l.startsWith('const W_ = ')) + '\n';
  for (const lang of Object.keys(factsLang)) {
    const ctx = { WORDS_LANG: {}, FACT_WORDS_LANG: factsLang, lang_: () => lang }; ctx.WORDS_LANG[lang] = {};
    vm.runInNewContext(FB + 'this.W_ = W_;', ctx);
    const gone = shown.filter(w => !ctx.W_(w));
    if (gone.length) throw new Error('words-lang: ' + lang + ' W_ shows nothing for ' + gone.join(', '));
    const n = shown.filter(w => factsLang[lang][w]).length;
    console.log('words-lang: ' + lang + ' on screen ' + n + '/' + shown.length + ' fact words, each with its one sense (' + (shown.length ? 100 * n / shown.length : 100).toFixed(1) + '%), fact words ' + Object.keys(factsLang[lang]).length + '/' + fw.length + '; the rest show in English');
  }
}

/* THE DERIVED WORDS EVERY LANGUAGE MUST HAVE: each Finder step's name (label_'s rule over every facet), each kind and activity, each end's
   words. A subject or other value with no word there shows in English. because: persons */
function derivedNeeded() {
  const SD = require('./lib/site-data.js'), K = SD.json('data/settings/kinds.json');
  /* each step's name by label_ itself (js/view.js), its unit cut as there, said in English (sayWords_ the identity here) */
  const vw = fs.readFileSync(path.join(ROOT, 'js/view.js'), 'utf8'), line = n => { const i = vw.indexOf('const ' + n + ' = '); return vw.slice(i, vw.indexOf('\n', i) + 1); };
  const lb = vw.indexOf('const label_ = '), C = { SHARED_SETTINGS: { units: SV_('units') || {} }, listDetailOf_: () => ({}), capFirst_: t => t, sayWords_: t => t };
  require('vm').runInNewContext(line('detailSuffix_') + line('detailUnit_') + vw.slice(lb, vw.indexOf('};\n', lb) + 3) + 'this.label_ = label_;', C);
  const lab = p => C.label_('', p).toLowerCase();
  return [...new Set([].concat(SD.facets().map(f => lab(f.detail)), Object.keys(K.kinds || {}).map(lab), Object.keys(K.activities || {}).filter(k => k !== 'say').map(lab),
    Object.values(SV_('endSay') || {}).map(w => String(w).toLowerCase())))].filter(Boolean).sort();
}

async function run() {
  const all = {}, facts = {}, derived = {}, need = derivedNeeded();
  for (const lang of WJ.languages || []) {
    const file = path.join(ROOT, 'data/settings/words.' + lang + '.json');
    const o = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, words = o.words || {}, fl = o.facts || {};
    /* EVERY KEY IN EVERY LANGUAGE (owner, 22 Dec: any country, any language): settings.json words.translations gives each key its text;
       a Wikidata word only fills a key it leaves out, and a key with neither, or a {name} the English has and the translation lacks, stops
       the build. because: persons */
    const hand = (WJ.translations || {})[lang] || {}, en = WJ.words || {};
    for (const k of Object.keys(hand)) if (!(k in en)) throw new Error('words-lang: ' + lang + ' translates ' + k + ', which settings.json words does not have');
    const joined = Object.assign({}, words, hand), slots = t => (String(t).match(/\{\w+\}/g) || []).sort().join(' ');
    const none = Object.keys(en).filter(k => typeof joined[k] !== 'string' || !joined[k].trim()), off = Object.keys(en).filter(k => k in hand && slots(en[k]) !== slots(hand[k]));
    if (none.length) throw new Error('words-lang: ' + lang + ' has no text for ' + none.length + ' key(s): ' + none.slice(0, 20).join(', ') + ' (should: add each to settings.json words.translations.' + lang + ')');
    if (off.length) throw new Error('words-lang: ' + lang + ' fills other {names} than the English for ' + off.join(', '));
    const D = (WJ.derived || {})[lang] || {}, lack = need.filter(w => typeof D[w] !== 'string' || !D[w].trim());
    if (lack.length) throw new Error('words-lang: ' + lang + ' has no derived word for ' + lack.join(', ') + ' (should: add each to settings.json words.derived.' + lang + ')');
    derived[lang] = D;
    all[lang] = joined; facts[lang] = fl;
    const n = Object.keys(en).length;
    console.log('words-lang: ' + lang + ' ' + Object.keys(hand).length + '/' + n + ' keys translated, ' + Object.keys(joined).length + ' texts in all');
  }
  /* THE FIRST SCREEN'S WORDS FIRST, THE REST ON DEMAND (owner, 25 Dec: never raise the first screen's budget; first.js stood at 300 KB, 27 Dec):
     a key the first bundle's own code names whole ('…' in a js/ file not marked @lazy) is in js/words-lang.js; every other key (one a code
     builds, msg-…, rd-…, dk-…, or one only a lazy file says) is in js/words-lang-more.js, marked @lazy (tools/files-order.js), which the page
     asks at once when it reads in another language than English (js/shell.js lazyJs_, langMore_) and then paints again, so pt-BR still says
     each in its words. */
  const firstSrc = fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && !/^(words-lang|words-lang-more|settings)\.js$/.test(f))
    .map(f => fs.readFileSync(path.join(ROOT, 'js', f), 'utf8')).filter(t => !/@lazy\b/.test(t.split('*/')[0])).join('\n');
  const named = k => firstSrc.includes("'" + k + "'") || firstSrc.includes('"' + k + '"') || firstSrc.includes('`' + k + '`');
  const first = {}, more = {};
  Object.keys(all).forEach(l => { first[l] = {}; more[l] = {}; Object.keys(all[l]).forEach(k => { (named(k) ? first : more)[l][k] = all[l][k]; }); });
  writeIfChanged(path.join(ROOT, 'js/words-lang.js'), '/* BUILT by tools/words-lang.js (data/settings/words.<lang>.json); never edit, never committed. */\nconst WORDS_LANG = ' + JSON.stringify(first) + ';\nconst FACT_WORDS_LANG = ' + JSON.stringify(facts) + ';\nconst DERIVED_LANG = ' + JSON.stringify(derived) + ';\n');
  writeIfChanged(path.join(ROOT, 'js/words-lang-more.js'), '/* @lazy BUILT by tools/words-lang.js: the words the first screen does not name (js/words-lang.js has those); never edit, never committed. */\n'
    + '(M => { Object.keys(M).forEach(l => { WORDS_LANG[l] = Object.assign({}, WORDS_LANG[l] || {}, M[l]); }); if (typeof sayWords_ === \'function\') sayWords_.wb = {}; if (typeof wordsEn_ === \'function\') wordsEn_.said = {}; })(' + JSON.stringify(more) + ');\n');
  onScreen(facts);
}
module.exports = { run };
if (require.main === module) run().catch(e => { console.error(e); process.exit(1); });
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/settings.json", "data/settings/words.*.json"], "writes": ["js/words-lang.js", "js/words-lang-more.js"]};
