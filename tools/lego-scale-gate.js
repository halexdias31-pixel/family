#!/usr/bin/env node
// THE NO-BOX SCALE'S GATES, MEASURED (LEGO check, owner 26 Dec: a result only when sure). Reads tools/lego-accuracy.js --scaledump files
// (one per surface and mode, named <split>-<surface>-<pieces|library>.json: each photo's scale error, sharpness and whether its surface is
// textured) and prints, per mode (set typed: pieces -> set; not: library), every surface pooled, the lowest sharpness a
// scale within js/lego-check.js K.scaleRight had above every scale further out (LegoCheck.threshold; none: that case is never used): the
// value of js/lego-check.js K.pieces. With --test, the gates (from --gates file, else K.pieces) are applied to the held-out dumps instead:
// per surface, photos used / right / refused.
// Usage: node tools/lego-scale-gate.js <dump.json...>   |   node tools/lego-scale-gate.js --test <dump.json...>
'use strict';
const fs = require('fs'), path = require('path'), LC = require('../js/lego-check.js');
const args = process.argv.slice(2), TEST = args.includes('--test'), files = args.filter(a => a.endsWith('.json'));
const mode = f => /-library\.json$/.test(f) ? 'library' : 'set', surf = f => path.basename(f).split('-')[1];
const S = { set: [], library: [] };
if (!TEST) {
  files.forEach(f => JSON.parse(fs.readFileSync(f)).forEach(x => S[mode(f)].push({ v: x.sharp, right: x.err <= LC.K.scaleRight })));
  // rounded up, so the gate stays above every wrong one
  const G = {}; Object.keys(S).forEach(m => { const t = LC.threshold(S[m]); G[m] = t == null ? null : Math.ceil(t * 100) / 100;
    console.error(`${m}: ${S[m].length} photos, ${S[m].filter(x => x.right).length} right; gate ${G[m] == null ? 'none' : G[m]}`); });
  console.log(JSON.stringify(G));
} else {
  const K = LC.K.pieces; let all = [0, 0, 0, 0];
  files.forEach(f => { const a = JSON.parse(fs.readFileSync(f)), g = () => K[mode(f)];
    const used = a.filter(x => g(x) != null && x.sharp >= g(x)), right = used.filter(x => x.err <= LC.K.scaleRight).length;
    all = [all[0] + a.length, all[1] + used.length, all[2] + right, all[3] + a.length - used.length];
    console.log(`${surf(f)} ${mode(f)}: ${a.length} photos with a scale; used ${used.length}, right ${right}/${used.length}; refused ${a.length - used.length}`); });
  console.log(`all: ${all[0]} photos; used ${all[1]}, right ${all[2]}/${all[1]}; refused ${all[3]}`);
}
