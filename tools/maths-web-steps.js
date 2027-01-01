#!/usr/bin/env node
/* @family. — tools/maths-web-steps.js THE MATHS STEPS INTO THE ONE WEB (owner, 1 Jan: one maths web only). The derived maths web
   (tools/lib/maths-derive.js, what the Finder shows) written as core steps (tools/lib/web-core.js) into data/web/maths.json: each idea's claim
   is its name and its definition ("Adding: Start at a number a …"), its `on` the claim of the one idea it came from, its `rule` the rule that
   made it, its `cites` the UK statements it is matched to (each statement on the first idea matched to it); the premise is the start it rests on ("After any amount there is one more.",
   data/web/starts.json), never said again here. Nothing in the file is typed: run node tools/maths-web-steps.js (write) or --check;
   tools/checks/maths-steps.js fails on a file that is not the derivation. */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..'), OUT = 'data/web/maths.json';
function steps(W) {
  W = W || require('./lib/maths-derive.js').build();
  const by = new Map(W.nodes.map(n => [n.id, n]));
  const claim = n => n.rule === 'premise' ? n.def : n.name + ': ' + n.def;
  /* ONE STATEMENT, ONE STEP (tools/lib/web-cites.js): a UK statement matched to several ideas is cited by the first of them in the derived order */
  const taken = new Set();
  return { about: 'THE MATHS STEPS (written by tools/maths-web-steps.js from tools/lib/maths-derive.js, never by hand): every idea the derived maths web reaches from its start, each on the one idea it came from. Format: tools/checks/web-core.js.',
    steps: W.nodes.filter(n => n.rule !== 'premise').map(n => { const s = { claim: claim(n), on: claim(by.get(n.from[0])), rule: n.rule };
      const c = [...new Set(((W.view && W.view.uk.views[n.id]) || []).filter(v => /^uk:dfe\./.test(v)).map(v => v.slice(3)))].filter(v => !taken.has(v)).sort(); c.forEach(v => taken.add(v)); if (c.length) s.cites = c; return s; }) };
}
const text = W => JSON.stringify(steps(W), null, 1) + '\n';
module.exports = { steps, text, OUT };
if (require.main === module) { const t = text(), f = path.join(ROOT, OUT);
  if (process.argv.includes('--check')) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t; console.log('maths-web-steps: ' + (ok ? 'up to date' : 'STALE: run node tools/maths-web-steps.js')); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(f, t); console.log('maths-web-steps: wrote ' + OUT); }
