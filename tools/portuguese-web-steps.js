#!/usr/bin/env node
/* @family. — tools/portuguese-web-steps.js THE PORTUGUESE READING STEPS: tools/lang-web-steps.js on the pt-BR row (one tool for every
   language). Run: node tools/portuguese-web-steps.js (write) or --check. */
'use strict';
const fs = require('fs'), path = require('path'), L = require('./lang-web-steps.js'), CODE = 'pt-BR', OUT = 'data/web/portuguese.json';
const START = L.startOf('Portuguese'), steps = W => L.steps(CODE, W), text = W => L.text(CODE, W);
module.exports = { steps, text, OUT, START, SOUNDS: L.SOUNDS, MARKS: L.MARKS };
if (require.main === module) { const t = text(), f = path.join(__dirname, '..', OUT);
  if (process.argv.includes('--check')) { const ok = fs.existsSync(f) && fs.readFileSync(f, 'utf8') === t; console.log('portuguese-web-steps: ' + (ok ? 'up to date' : 'STALE: run node tools/portuguese-web-steps.js')); process.exit(ok ? 0 : 1); }
  fs.writeFileSync(f, t); console.log('portuguese-web-steps: wrote ' + OUT); }
