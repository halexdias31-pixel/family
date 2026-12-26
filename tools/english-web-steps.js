#!/usr/bin/env node
/* @family. — tools/english-web-steps.js THE ENGLISH STEPS INTO THE ONE WEB (owner, 26 Dec: one root, one route, deepens without breaking).
   The derived reading web's chain (tools/lib/english-derive.js: each link, a sound and the letters that spell it, and each concept born
   between them) written as core steps (tools/lib/web-core.js): each step's claim is its node's `def`, its `on` the claim of the one step
   before it, word for word; the first rests on "Spoken English is made of its sounds." (data/web/starts.json). Run: node tools/english-web-steps.js
   (write) or --check (fail if data/web/english.json is not what the derivation gives; tools/checks/english-steps.js runs it). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = 'data/web/english.json';
const START = 'Spoken English is made of its sounds.';
/* THE HAND-WRITTEN HEADINGS AND TOPICS (settings.json englishWeb), folded into the one tree (owner, 26 Dec: one root): each heading rests (`on`)
   on a derived step or a heading before it, each topic on its heading; a hand node's claim is its name */
const hand = S => (((S || JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8'))).englishWeb || {}).value || {}).nodes || [];
const folded = (W, S) => W.nodes.concat(hand(S).map(n => ({ id: n.id, rule: n.parent ? 'topic' : 'heading', def: n.name, from: [n.parent || n.on].filter(Boolean) })));
/* RESTING ON THE MEANING LAYER (owner, 26 Dec: languages rest on one interlingua, data/web/meanings.json): a concept whose claim is about a
   meaning every language names, not about English spelling, rests on that meaning's language-free step, not on the English chain */
const MEANING = { noun: 'Some words name someone or something: naming words.', verb: 'Some words say what someone does or what happens: doing words.',
  tense: 'What happened before now is the past; what happens now is the present.', meaning: 'Some words mean the same as other words, and some mean the opposite.' };
const meaningOf = n => n.rule === 'concept' ? MEANING[String(n.id).split('.').pop().replace(/^c-/, '')] : undefined;
function steps(W, S) {
  W = W || require('./lib/english-derive.js').build();
  const all = folded(W, S), by = new Map(all.map(n => [n.id, n])), claim = n => n.rule === 'premise' ? START : n.def;
  return { about: 'THE ENGLISH STEPS (written by tools/english-web-steps.js from tools/lib/english-derive.js, never by hand): from the sounds, each sound and the letters that spell it in the derived order, and blending, segmenting, tricky words, sentences, word classes, grammar and meanings each born at the first level that asks it, and the hand-written reading headings on them. The practice questions stay with the reading web.',
    steps: all.filter(n => n.rule !== 'premise').map(n => ({ claim: claim(n), on: meaningOf(n) || (by.has(n.from[0]) ? claim(by.get(n.from[0])) : ''), rule: n.rule })) };
}
const text = (W, S) => JSON.stringify(steps(W, S), null, 1) + '\n';
module.exports = { steps, text, folded, OUT, START, MEANING };
if (require.main === module) { const t = text(), f = path.join(ROOT, OUT);
  if (process.argv.includes('--check')) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t; console.log('english-web-steps: ' + (ok ? 'up to date' : 'STALE: run node tools/english-web-steps.js')); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(f, t); console.log('english-web-steps: wrote ' + OUT); }
