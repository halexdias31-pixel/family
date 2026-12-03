#!/usr/bin/env node
/* @step fast — words.json -> js/core.js (cards-gen copies it on) because: word:derive (least work: code does it, not a person) */
/* @family. — tools/words.js THE ONE WORDS FILE (foundation 3): data/settings/words.json, read through text_(key, vars) (core.js). */
/* run() copies it into core.js between the WORDS markers; tools/build.js runs it. */
'use strict';
const fs = require('fs'), path = require('path');
const { ROOT, blockInto, writeIfChanged } = require('./lib/gen.js');
const WF = path.join(ROOT, 'data/settings/words.json'), CORE = path.join(ROOT, 'js/core.js');
const WJ = JSON.parse(fs.readFileSync(WF, 'utf8')), words = Object.assign({}, WJ.words || {});
/* ONE TEXT, ONE KEY (because: should.word — the site uses each word in one sense only; said once): a text written under two keys is refused;
   the second key goes in `aliases`, pointing at the first. */
{ const seen = {}, two = [];
  for (const [k, v] of Object.entries(WJ.words || {})) if (typeof v === 'string') { if (seen[v]) two.push(k + ' = ' + seen[v]); else seen[v] = k; }
  if (two.length) { console.error('words: one text under two keys (move the second to aliases): ' + two.join('; ')); process.exit(1); } }
/* ONE SOURCE OF WORDS (owner, 3 Dec): a fact's own word is never typed here again; text_(key) gives it from the facts (W_).
   because: should.word */
{ const A = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/axioms.json'), 'utf8'));
  const fact = new Set([].concat(A.base || [], Object.keys(require('./base-words.js').defines(A))));
  const dup = Object.entries(WJ.words || {}).filter(([k, v]) => typeof v === 'string' && fact.has(k) && v.toLowerCase() === k).map(([k]) => k);
  if (dup.length) { console.error('words: a fact word typed again in words.json (text_ gives it from the facts): ' + dup.join(', ')); process.exit(1); } }
/* AN OLD KEY READS ITS ONE KEY'S TEXT (`aliases`, UNIFY NEXT 4), so a name kept in data or a sheet still works. */
for (const [old, to] of Object.entries(WJ.aliases || {})) if (old[0] !== '_' && typeof words[to] === 'string') words[old] = words[to];
const B = '/* WORDS:BEGIN', HEAD = B + ' — a copy of data/settings/words.json, written by `node tools/build.js`; edit the json, never this. */\n';
const E = '/* WORDS:END */', BODY = 'const WORDS_FILE = ' + JSON.stringify(words) + ';\n';
function run() {
  const core = blockInto(fs.readFileSync(CORE, 'utf8'), B, E, BODY, src => src.replace(/\n/, () => '\n' + HEAD + BODY + E + '\n'));
  const wrote = writeIfChanged(CORE, core);
  console.log('words: ' + Object.keys(words).length + (wrote ? ' written into' : ' already in') + ' js/core.js');
}
module.exports = { run };
if (require.main === module) run();
/* WHAT THIS STEP READS AND WRITES (tools/build.js derives the build's order from these; `#part` is one generated block of a file). */
module.exports.io = {"reads": ["data/settings/words.json"], "writes": ["js/core.js#words"]};
