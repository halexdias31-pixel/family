#!/usr/bin/env node
/* @family. — tools/base-words.js EVERY WORD IS BASE OR DEFINED IN THE FACTS (owner, 2 Dec), like SI base and derived units, with no separate list of
   definitions. In data/settings/axioms.json `base` lists the undefined words; every other word is defined inside a fact's `says`, at its first use, by
   the one pattern `<word> (that is, <meaning>)` (no brackets inside the meaning). The facts are read in file order: each meaning may use only base
   words and words defined before it; the defined word is known from there on; every other word must already be known; no word is defined twice
   (nor a base word defined). Function words (the, a, and, of …) and numerals are skipped; a word's simple forms (-s, -es, -ed, -ing, -ies, -ly, a
   few irregulars) count as the word. Fails listing each unknown word, early use or repeat. defines(A) maps each defined word to the fact id that
   defines it, so a word:<w> tag resolves to that fact (tools/because.js). because: should.word (each word in one sense only; least work) */
'use strict';
const fs = require('fs'), path = require('path');
const FN = new Set(('the a an and or of to in on at by for with from as it its itself they them their themselves he his him who whom what which that this these ' +
  'those each every some any no not none only one own all if than there here then so but never always more most can should must be is are was ' +
  'about around under out else through within after before again once few enough certain how why when where well other another something ' +
  'hello please thank thanks').split(' ')); /* greetings and thanks: words with no sense to pin, like the, a, and */
const IRR = { made: 'make', known: 'know', chose: 'choose', taught: 'teach', paid: 'pay', seen: 'see', said: 'say', says: 'say', children: 'child', has: 'have', does: 'do', did: 'do', persons: 'person', asked: 'ask', given: 'give', gave: 'give', been: 'be', am: 'be', told: 'tell', got: 'get', forgotten: 'forget', forgot: 'forget', chosen: 'choose', had: 'have', done: 'do', shown: 'show', held: 'hold' };
const DEF = /\b([a-z][a-z']*) \(that is, ([^()]*)\)/gi;
function lemmas(w) {
  const c = [w]; if (IRR[w]) c.push(IRR[w]);
  [[/ies$/, 'y'], [/ied$/, 'y'], [/ly$/, ''], [/es$/, ''], [/s$/, ''], [/ed$/, ''], [/ed$/, 'e'], [/d$/, ''], [/ing$/, ''], [/ing$/, 'e'], [/'s$/, '']].forEach(([r, s]) => { if (r.test(w)) c.push(w.replace(r, s)); });
  return c.map(x => IRR[x] || x);
}
const isKnown = (w, known) => lemmas(w.replace(/'s$/, '')).some(x => known.has(x) || FN.has(x));
// unknown(text, known): the words of text that are neither function words nor known (a Set of base/defined words, phrases included).
function unknown(text, known) {
  const toks = String(text).replace(/\S*\.\S*[a-z]\S*/gi, ' ').toLowerCase().match(/[a-z][a-z']*/g) || [], out = [];
  for (let i = 0; i < toks.length; i++) {
    const two = i + 1 < toks.length && lemmas(toks[i]).map(a => a + ' ' + toks[i + 1]).concat(lemmas(toks[i + 1]).map(b => toks[i] + ' ' + b)).find(p => known.has(p) || lemmas(p.split(' ')[1]).some(b => known.has(p.split(' ')[0] + ' ' + b)));
    if (two) { i++; continue; }
    if (!isKnown(toks[i], known)) out.push(toks[i]);
  }
  return out;
}
const facts = A => Object.keys(A).filter(k => k[0] !== '_' && k !== 'base' && k !== 'senses');
// check(A): walks the facts in order; returns { bad, known, defines } (defines: word -> fact id).
function check(A) {
  const bad = [], base = A.base || [], known = new Set(base), defines = {};
  base.forEach((w, i) => { if (base.indexOf(w) !== i) bad.push(`base word twice: ${w}`); });
  if (A.words) bad.push('a separate `words` list: define each word inside the facts, at its first use');
  facts(A).forEach(k => {
    const says = String((A[k] || {}).says || ''); let at = 0, m; DEF.lastIndex = 0;
    while ((m = DEF.exec(says))) {
      unknown(says.slice(at, m.index), known).forEach(u => bad.push(`${k} uses "${u}", not base or defined earlier`));
      const w = m[1].toLowerCase();
      unknown(m[2], known).forEach(u => bad.push(`${k}: "${w}" is defined with "${u}", not base or defined earlier`));
      if (isKnown(w, known)) bad.push(`${k}: "${w}" defined twice (or is base or a function word)`);
      else { const l = lemmas(w).filter(x => x !== w && !/^.{0,2}$/.test(x)); [w].concat(l).forEach(x => known.add(x)); defines[w] = k; l.forEach(x => { defines[x] = k; }); }
      at = DEF.lastIndex;
    }
    unknown(says.slice(at), known).forEach(u => bad.push(`${k} uses "${u}", not base or defined earlier`));
    if (/\(that is,/i.test(says.replace(DEF, ''))) bad.push(`${k}: a "(that is, …)" not of the form <word> (that is, <meaning with no brackets>)`);
  });
  /* NO IDLE BASE WORD (owner, 3 Dec): a base word no fact uses is dropped. because: should.word (each word in one sense only; least work) */
  const all = facts(A).map(k => String((A[k] || {}).says || '').toLowerCase()).join(' '), toks = new Set((all.match(/[a-z][a-z']*/g) || []).flatMap(lemmas));
  base.forEach(w => { if (w.includes(' ') ? !new RegExp('\\b' + w.replace(' ', '(s|es|ed|ing)? ') + '\\b').test(all) : !toks.has(w)) bad.push(`base word "${w}" is used by no fact`); });
  return { bad, known, defines };
}
const defines = A => check(A).defines;
if (require.main === module) {
  const { bad, defines: d } = check(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data/settings/axioms.json'), 'utf8')));
  bad.forEach(l => console.error('words: ' + l));
  console.log(`words: ${new Set(Object.values(d)).size} fact(s) define ${Object.keys(d).length} word form(s), ${bad.length} problem(s)`);
  if (bad.length) process.exit(1);
}
module.exports = { check, unknown, defines };
