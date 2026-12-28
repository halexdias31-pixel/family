#!/usr/bin/env node
/* @family. — tools/lego-sure-merge.js THE TEXTURED GATES, MEASURED (LEGO check, 28 Dec: photos on wood, carpet, a bedsheet were never sure because
   no gate was measured there). Each textured run of tools/lego-accuracy.js (--surface <name> --sure <file>) writes its own gates; this keeps,
   across them, the strictest of each (highest agreement and margin, the narrowest complete and widest incomplete tolerance), and writes them as
   sure.json's `textured` (js/lego-check.js sure and evaluate use them for a photo read as textured). A run that wrote nothing, or a gate any run
   could not set, leaves `textured` unset: never sure there. Usage: node tools/lego-sure-merge.js <sure.json> <textured run file>... */
'use strict';
const Rec_K = () => require('../js/lego-recog.js').K;
const fs = require('fs');
function merge(runs) {
  if (!runs.length || runs.some(r => !r || r.agree == null || r.margin == null || !r.tol)) return null;
  const mx = k => Math.max(...runs.map(r => r[k]));
  return { agree: mx('agree'), margin: mx('margin'), tol: { completeAt: Math.min(...runs.map(r => r.tol.completeAt)), incompleteAbove: Math.max(...runs.map(r => r.tol.incompleteAbove)) }, surfaces: runs.length };
}
module.exports = { merge };
if (require.main === module) {
  /* node tools/lego-sure-merge.js --out <sure.json> --sheet <part>... --textured <run>...: the sheet's gates the strictest of its parts (set
     ranges measured side by side), with the textured ones under `textured`. A sheet part missing or with a gate unset publishes nothing (exit 1). */
  const A = process.argv.slice(2), list = k => { const i = A.indexOf(k); if (i < 0) return []; const o = []; for (let j = i + 1; j < A.length && !A[j].startsWith('--'); j++) o.push(A[j]); return o; };
  const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch (e) { return null; } }, sheet = list('--sheet').map(read), out = list('--out')[0];
  const g = merge(sheet); if (!g || !out) { console.error('lego-sure-merge: a sheet part is missing or set no gate: nothing published'); process.exit(1); }
  const S = Object.assign({}, sheet[0], g, { parts: sheet.length, sets: sheet.reduce((n, r) => n + (r.sets || 0), 0), batches: sheet.reduce((n, r) => n + (r.batches || 0), 0) }), t = merge(list('--textured').map(read));
  delete S.surfaces; if (t) S.textured = t; else delete S.textured;
  /* --photo: the phone-photo parts (perspective, cast shadows). Measured, they are `photo`; measured but a gate unset, `photo` is null, and
     js/lego-check.js is then never sure (28 Dec: the sheet gates still publish, a phone photo is only ever stricter) */
  const ph = list('--photo'); if (ph.length) S.photo = merge(ph.map(read));
  /* --edges: the sheet finder's gate (tools/lego-edges.js), the strictest (smallest) of its parts; a part missing or unset publishes nothing */
  const ed = list('--edges'); if (ed.length) { const E = ed.map(read); if (E.some(e => !e || typeof e.outside !== 'number')) { console.error('lego-sure-merge: an edges part is missing or set no gate: nothing published'); process.exit(1); }
    S.box = { share: Math.max(Rec_K().boxShare, ...E.map(e => e.box || 0)) }; // the box's walls must span more than any it was fooled by: the strictest
    S.edges = { outside: Math.min(...E.map(e => e.outside)), photos: E.reduce((t, e) => t + e.photos, 0), right: E.reduce((t, e) => t + e.right, 0), wrong: E.reduce((t, e) => t + e.wrong, 0), none: E.reduce((t, e) => t + e.none, 0), parts: E.length }; }
  fs.writeFileSync(out, JSON.stringify(S)); console.log('lego-sure-merge: ' + JSON.stringify(S));
}
