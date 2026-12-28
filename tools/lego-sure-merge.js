#!/usr/bin/env node
/* @family. — tools/lego-sure-merge.js THE TEXTURED GATES, MEASURED (LEGO check, 28 Dec: photos on wood, carpet, a bedsheet were never sure because
   no gate was measured there). Each textured run of tools/lego-accuracy.js (--surface <name> --sure <file>) writes its own gates; this keeps,
   across them, the strictest of each (highest agreement and margin, the narrowest complete and widest incomplete tolerance), and writes them as
   sure.json's `textured` (js/lego-check.js sure and evaluate use them for a photo read as textured). A run that wrote nothing, or a gate any run
   could not set, leaves `textured` unset: never sure there. Usage: node tools/lego-sure-merge.js <sure.json> <textured run file>... */
'use strict';
const fs = require('fs');
function merge(runs) {
  if (!runs.length || runs.some(r => !r || r.agree == null || r.margin == null || !r.tol)) return null;
  const mx = k => Math.max(...runs.map(r => r[k]));
  return { agree: mx('agree'), margin: mx('margin'), tol: { completeAt: Math.min(...runs.map(r => r.tol.completeAt)), incompleteAbove: Math.max(...runs.map(r => r.tol.incompleteAbove)) }, surfaces: runs.length };
}
module.exports = { merge };
if (require.main === module) {
  const [out, ...files] = process.argv.slice(2), S = JSON.parse(fs.readFileSync(out, 'utf8'));
  const runs = files.map(f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }), t = merge(runs);
  if (t) S.textured = t; else delete S.textured;
  fs.writeFileSync(out, JSON.stringify(S)); console.log('lego-sure-merge: textured ' + (t ? JSON.stringify(t) : 'unset (never sure there)'));
}
