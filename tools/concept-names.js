#!/usr/bin/env node
/* @step fast — data/formula-concepts.json + data/concept-labels.json -> js/concept-names.js: each formula line's name in each site language */
/* @family. — tools/concept-names.js A FORMULA LINE SAYS ITS NAME IN THE SITE'S LANGUAGE (owner, 31 Dec: names from a source per language, never
   typed, no AI): a line whose name data/formula-concepts.json ties to one Wikidata item, and whose name that item's held English names
   (data/concept-labels.json) hold, says the item's label in the site's language (js/cheatsheet.js conceptName_); any other line stays English.
   tools/checks/formula-concepts.js */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
/* THE CONCEPT FILES, one name -> one item: a formula line's (`lines`) and a topic's (`names`), read as one */
const FILES = ['data/formula-concepts.json', 'data/topic-concepts.json'];
const allNames = (rd = f => read(f)) => Object.assign({}, ...FILES.map(f => { const j = rd(f); return j.lines || j.names || {}; }));
/* one name read one way: case and the apostrophe's two shapes alike */
const same = s => String(s).toLowerCase().replace(/[\u2019\u2018]/g, "'");
/* WHAT IS WRONG WITH THE CURATION: a line whose item is unheld, whose held English names lack the line's name, which is a disambiguation
   page (the class the card's own items name: Wikimedia disambiguation page), or whose name is a held English name of another line's item */
const DISAMBIGUATION = 'Q4167410';
function faults(lines, items) {
  const out = [];
  Object.entries(lines).forEach(([n, q]) => { const o = items[q];
    if (!o) return out.push(n + ': ' + q + ' has no held names (node tools/gen.js data/concept-labels.json)');
    if (!o.en.some(e => same(e) === same(n))) out.push(n + ': not a held English name of ' + q + ' (' + o.en.slice(0, 4).join(', ') + ')');
    if (o.is.includes(DISAMBIGUATION)) out.push(n + ': ' + q + ' is a disambiguation page');
    Object.entries(lines).forEach(([m, p]) => { if (p !== q && (items[p] || { en: [] }).en.some(e => same(e) === same(n))) out.push(n + ': also a name of ' + p + ' (' + m + '): ambiguous'); });
  });
  return out;
}
const names = (lines, items) => { const o = {}; Object.entries(lines).forEach(([n, q]) => { if (items[q] && Object.keys(items[q].labels).length) o[n] = items[q].labels; }); return o; };
function run() {
  const lines = allNames(), items = read('data/concept-labels.json').items, f = faults(lines, items);
  if (f.length) throw new Error('concept-names: ' + f.join('; '));
  const o = names(lines, items);
  fs.writeFileSync(path.join(ROOT, 'js/concept-names.js'), '/* BUILT by tools/concept-names.js (data/formula-concepts.json, data/concept-labels.json); never edit, never committed. */\nconst CONCEPT_NAMES = ' + JSON.stringify(o) + ';\n');
  console.log('concept-names: ' + Object.keys(o).length + ' formula names in the site\'s languages');
}
module.exports = { run, faults, names, same, allNames, FILES };
module.exports.io = { reads: ['data/formula-concepts.json', 'data/topic-concepts.json', 'data/concept-labels.json'], writes: ['js/concept-names.js'] };
if (require.main === module) run();
