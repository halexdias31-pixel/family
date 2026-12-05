#!/usr/bin/env node
/* @step fast — data/settings/words.<lang>.json (read by tools/gen.js from Wikidata and Wiktionary, its card world:wikidata) -> js/words-lang.js; fails when a fact word on screen has no one sense. because: persons (each reads best in their own language) */
/* @family. — tools/words-lang.js THE SITE'S WORDS IN OTHER LANGUAGES, NEVER GUESSED (owner fact no-ai; because: world:wikidata). The words are
   read by tools/gen.js (shape lexemes, tools/gen/lexemes.js) into data/settings/words.<lang>.json; this joins them into js/words-lang.js and
   proves each fact word on screen shows in each language. Built on deploy, never committed. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, writeIfChanged } = require('./lib/gen.js');
const WJ = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/words.json'), 'utf8'));
const SV_ = k => (JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8'))[k] || {}).value;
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

async function run() {
  const all = {}, facts = {};
  for (const lang of WJ.languages || []) {
    const file = path.join(ROOT, 'data/settings/words.' + lang + '.json');
    const o = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {}, words = o.words || {}, fl = o.facts || {};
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
module.exports.io = {"reads": ["data/settings/words.json", "data/settings/settings.json", "data/settings/words.*.json"], "writes": ["js/words-lang.js"]};
