#!/usr/bin/env node
/* @family. — tools/portuguese-web-steps.js THE PORTUGUESE READING STEPS INTO THE ONE WEB (29 Dec: the same engine as English, on the same
   meaning layer). The derived Portuguese reading web (tools/lib/portuguese-derive.js) written as core steps (tools/lib/web-core.js): each
   step's claim is its node's `def` (nodes saying the same def are one step), its `on` the claim of the node it comes from, word for word; the
   premise (language-free) rests on the meaning layer's "Spoken language is made of sounds.", "Spoken Portuguese is made of its sounds." on it,
   and the first links on that
   Run: node tools/portuguese-web-steps.js (write) or --check (fail if data/web/portuguese.json is not what the derivation gives). */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = 'data/web/portuguese.json';
const START = 'Spoken Portuguese is made of its sounds.', SOUNDS = 'Spoken language is made of sounds.';
function steps(W) {
  W = W || require('./lib/portuguese-derive.js').web();
  const by = new Map(W.nodes.map(n => [n.id, n])), seen = new Set(), out = [];
  W.nodes.forEach(n => { if (seen.has(n.def)) return; seen.add(n.def);
    if (n.rule === 'premise') return out.push({ claim: n.def, on: SOUNDS, rule: 'given' }, { claim: START, on: n.def, rule: 'given' });
    const from = by.get((n.from || [])[0]), on = !from || from.rule === 'premise' || from.def === n.def ? START : from.def;
    out.push({ claim: n.def, on, rule: n.rule }); });
  return { about: 'THE PORTUGUESE READING STEPS (written by tools/portuguese-web-steps.js from tools/lib/portuguese-derive.js, never by hand): from the sounds, each sound and the letters that spell it in the derived order. Format: tools/checks/web-core.js.', steps: out };
}
const text = W => JSON.stringify(steps(W), null, 1) + '\n';
module.exports = { steps, text, OUT, START, SOUNDS };
if (require.main === module) { const t = text(), f = path.join(ROOT, OUT);
  if (process.argv.includes('--check')) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t; console.log('portuguese-web-steps: ' + (ok ? 'up to date' : 'STALE: run node tools/portuguese-web-steps.js')); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(f, t); console.log('portuguese-web-steps: wrote ' + OUT); }
