#!/usr/bin/env node
/* @family. — tools/base-words.js EVERY WORD IS BASE OR DERIVED (owner, 2 Dec), like SI base and derived units. In data/settings/axioms.json: `base` lists
   the undefined words; `words` defines each derived word once, in base words and words defined above it only (so no cycles); every fact's `says` uses
   base and derived words only. Function words (the, a, and, of …), numerals and code names (with a dot) are skipped; a word's simple forms
   (-s, -es, -ed, -ing, -ies, -ly, a few irregulars) count as the word. Fails listing each unknown word, early use or repeat. because: should */
'use strict';
const fs = require('fs'), path = require('path');
const FN = new Set(('the a an and or of to in on at by for with from as it its itself they them their themselves he his him who whom what which that this these ' +
  'those each every some any no not none only one own all if than there here then so but never always more most can should must be is are was ' +
  'about around under out else through within after before again once few enough certain how why when where well other another something ' +
  'first last long soft into too').split(' '));
const IRR = { made: 'make', known: 'know', chose: 'choose', taught: 'teach', paid: 'pay', seen: 'see', said: 'say', says: 'say', children: 'child', has: 'have', does: 'do', persons: 'person', asked: 'ask' };
function lemmas(w) {
  const c = [w]; if (IRR[w]) c.push(IRR[w]);
  [[/ies$/, 'y'], [/ly$/, ''], [/es$/, ''], [/s$/, ''], [/ed$/, ''], [/ed$/, 'e'], [/d$/, ''], [/ing$/, ''], [/ing$/, 'e'], [/'s$/, '']].forEach(([r, s]) => { if (r.test(w)) c.push(w.replace(r, s)); });
  return c.map(x => IRR[x] || x);
}
// unknown(text, known): the words of text that are neither function words nor known (a Set of base/derived words, phrases included).
function unknown(text, known) {
  const toks = String(text).replace(/\S*\.\S*[a-z]\S*/gi, ' ').toLowerCase().match(/[a-z][a-z']*/g) || [], out = [];
  for (let i = 0; i < toks.length; i++) {
    const two = i + 1 < toks.length && lemmas(toks[i]).map(a => a + ' ' + toks[i + 1]).concat(lemmas(toks[i + 1]).map(b => toks[i] + ' ' + b)).find(p => known.has(p) || lemmas(p.split(' ')[1]).some(b => known.has(p.split(' ')[0] + ' ' + b)));
    if (two) { i++; continue; }
    const w = toks[i].replace(/'s$/, '');
    if (FN.has(w) || lemmas(w).some(x => known.has(x) || FN.has(x))) continue;
    out.push(toks[i]);
  }
  return out;
}
function check(A) {
  const bad = [], base = A.base || [], words = A.words || {}, known = new Set(base);
  base.forEach((w, i) => { if (base.indexOf(w) !== i) bad.push(`base word twice: ${w}`); });
  Object.keys(words).forEach(w => {
    if (known.has(w)) bad.push(`word defined twice (or base): ${w}`);
    unknown(words[w], known).forEach(u => bad.push(`words.${w} uses "${u}", not base or defined above it`));
    known.add(w);
  });
  Object.keys(A).filter(k => k[0] !== '_' && k !== 'base' && k !== 'words').forEach(k => unknown((A[k] || {}).says, known).forEach(u => bad.push(`${k} uses "${u}", not base or derived`)));
  return { bad, known };
}
if (require.main === module) {
  const { bad, known } = check(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/settings/axioms.json'), 'utf8')));
  bad.forEach(l => console.error('words: ' + l));
  console.log(`words: ${known.size} base and derived word(s), ${bad.length} problem(s)`);
  if (bad.length) process.exit(1);
}
module.exports = { check, unknown };
