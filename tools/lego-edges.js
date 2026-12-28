#!/usr/bin/env node
// THE SHEET FINDER'S GATE, MEASURED (LEGO check, 28 Dec: the sheet found by its straight edges, js/lego-recog.js scaleFromSheetEdges): on
// rendered sheet-in-box photos (tools/lego-scene.js; plain, --hard and --cross ones together), each photo's four edges found with no gate, and
// the share of the paper they leave outside noted with whether the corners were right (within K.edgeRight of the sheet's long side). The
// gate is the largest share seen when right; every wrong one must lie above it, or nothing is written (exit 1) and nothing is published.
// The box finder (scaleFromBox) must give no scale on these sheet photos at its gate, or nothing is written either; read with no gate, the widest
// walls it takes on them set its gate (box.share: walls must span more than any of these), and above S.P.boxShareTop nothing is written.
// Usage: node tools/lego-edges.js --ldraw <dir> [--data data/rebrickable] [--from 1] [--n photos] --out <file>
'use strict';
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const S = require('./lego-scene.js'), Rec = require('../js/lego-recog.js');
const ctx = S.context(arg('--ldraw'), arg('--data', path.join(__dirname, '..', 'data', 'rebrickable'))), from = +arg('--from', 1), n = +arg('--n', S.P.photos), out = arg('--out');
const kinds = [{}, { hard: true }, { hard: true, cross: true }], right = [], wrong = [], boxed = []; let refused = 0, shared = 0;
for (let k = from; k < from + n; k++) for (const o of kinds) {
  const sc = S.make(k, ctx, o), why = { gate: Infinity, sidesGate: 0 }, r = Rec.scaleFromSheetEdges(sc, Rec.RULERS.a4, why), t = sc.corners, long = Math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1]);
  const bw = { boxShare: 0 }; if (Rec.scaleFromBox(sc, Rec.RULERS.rub9, bw)) boxed.push(bw.share); // the share a box read on this sheet photo spans
  if (Rec.scaleFromBox(sc, Rec.RULERS.rub9)) shared++;
  if (!r || why.sides < Rec.K.edgeSides) { refused++; continue; } // (the sides held to their gate: the outside share is measured on what passes it)
  const e = Math.max(...t.map(p => Math.min(...r.corners.map(c => Math.hypot(c[0] - p[0], c[1] - p[1]))))) / long;
  (e <= Rec.K.edgeRight ? right : wrong).push(why.outside);
}
const gate = right.length ? Math.max(...right) : null, sep = gate != null && wrong.every(w => w > gate);
console.log(`lego-edges: ${n * kinds.length} photos; four edges found ${right.length + wrong.length} (right ${right.length}, wrong ${wrong.length}), none ${refused}; gate ${gate}; wrong ones above it: ${sep}; read as the box: ${shared} (with no gate ${boxed.length}, widest ${boxed.length ? Math.max(...boxed) : 0})`);
const box = boxed.length ? Math.max(...boxed) : 0;
if (!sep || shared || box >= S.P.boxShareTop) { console.error('lego-edges: the gate does not separate right from wrong, or the box was read on a sheet photo: nothing written'); process.exit(1); }
if (out) fs.writeFileSync(out, JSON.stringify({ outside: gate, right: right.length, wrong: wrong.length, none: refused, photos: n * kinds.length, wrongLowest: wrong.length ? Math.min(...wrong) : null, box }));
