#!/usr/bin/env node
/* @family. — tools/english-web-steps.js THE ENGLISH STEPS INTO THE ONE WEB (owner, 26 Dec: one root, one route, deepens without breaking).
   The derived reading web's chain (tools/lib/english-derive.js: each link, a sound and the letters that spell it, and each concept born
   between them) written as core steps (tools/lib/web-core.js): each step's claim is its node's `def`, its `on` the claim of the one step
   before it, word for word; the first rests on "Spoken English is made of its sounds." (data/web/starts.json). Run: node tools/english-web-steps.js
   (write) or --check (fail if data/web/english.json is not what the derivation gives; tools/checks/english-steps.js runs it). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = 'data/web/english.json';
const START = 'Spoken English is made of its sounds.';
function steps(W) {
  W = W || require('./lib/english-derive.js').build();
  const by = new Map(W.nodes.map(n => [n.id, n])), claim = n => n.rule === 'premise' ? START : n.def;
  return { about: 'THE ENGLISH STEPS (written by tools/english-web-steps.js from tools/lib/english-derive.js, never by hand): from the sounds, each sound and the letters that spell it in the derived order, and blending, segmenting, tricky words, sentences, word classes and meanings each born at the first level that asks it. The practice questions stay with the reading web.',
    steps: W.nodes.filter(n => n.rule !== 'premise').map(n => ({ claim: claim(n), on: claim(by.get(n.from[0])), rule: n.rule })) };
}
const text = W => JSON.stringify(steps(W), null, 1) + '\n';
module.exports = { steps, text, OUT, START };
if (require.main === module) { const t = text(), f = path.join(ROOT, OUT);
  if (process.argv.includes('--check')) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t; console.log('english-web-steps: ' + (ok ? 'up to date' : 'STALE: run node tools/english-web-steps.js')); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(f, t); console.log('english-web-steps: wrote ' + OUT); }
