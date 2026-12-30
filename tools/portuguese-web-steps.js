#!/usr/bin/env node
/* @family. — tools/portuguese-web-steps.js THE PORTUGUESE READING STEPS INTO THE ONE WEB (29 Dec: the same engine as English, on the same
   meaning layer). The derived Portuguese reading web (tools/lib/portuguese-derive.js) written as core steps (tools/lib/web-core.js): each
   step's claim is its node's `def` (nodes saying the same def are one step), its `on` the claim of the node it comes from, word for word; the
   premise (language-free) is the meaning layer's own "Sounds stand for meaning, and marks stand for sounds.", "Spoken Portuguese is made of its sounds." on it,
   and the first links on that
   Run: node tools/portuguese-web-steps.js (write) or --check (fail if data/web/portuguese.json is not what the derivation gives). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = 'data/web/portuguese.json';
const START = 'Spoken Portuguese is made of its sounds.', SOUNDS = 'Spoken language is made of sounds.';
/* THE ONE LANGUAGE-FREE PREMISE OF EVERY READING ENGINE (its `premise` node's def), said once on the meaning layer; each language's start rests on it */
const MARKS = 'Sounds stand for meaning, and marks stand for sounds.';
function steps(W) {
  W = W || require('./lib/portuguese-derive.js').web();
  const by = new Map(W.nodes.map(n => [n.id, n])), seen = new Set(), out = [];
  W.nodes.forEach(n => { if (seen.has(n.def)) return; seen.add(n.def);
    if (n.rule === 'premise') { if (!n.def.startsWith(MARKS)) throw new Error('portuguese-web-steps: the premise is not the meaning layer\'s: ' + n.def); const rest = n.def.slice(MARKS.length).trim(); return out.push({ claim: START, on: MARKS, rule: rest ? 'read from its source: ' + rest : 'given' }); }
    const from = by.get((n.from || [])[0]), on = !from || from.rule === 'premise' || from.def === n.def ? START : from.def;
    out.push({ claim: n.def, on, rule: n.rule }); });
  return { about: 'THE PORTUGUESE READING STEPS (written by tools/portuguese-web-steps.js from tools/lib/portuguese-derive.js, never by hand): from the sounds, each sound and the letters that spell it in the derived order. Format: tools/checks/web-core.js.', steps: out };
}
const text = W => JSON.stringify(steps(W), null, 1) + '\n';
module.exports = { steps, text, OUT, START, SOUNDS, MARKS };
if (require.main === module) { const t = text(), f = path.join(ROOT, OUT);
  if (process.argv.includes('--check')) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t; console.log('portuguese-web-steps: ' + (ok ? 'up to date' : 'STALE: run node tools/portuguese-web-steps.js')); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(f, t); console.log('portuguese-web-steps: wrote ' + OUT); }
