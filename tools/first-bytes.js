#!/usr/bin/env node
/* @family. — tools/first-bytes.js NO ONE FETCH OUTWEIGHS ITS PEERS ON THE FIRST PATH (1 Dec: the 27 MB question file on the owner's iPhone).
   The path's data fetches are derived, never listed: the library index (data/q/index.json), each `LIB_EXTRA` file library.js asks for at
   boot, and every slice a Find path can fetch (data/q/index.json `slices`), boot and slices each a group of peers. Each is weighed as it travels (gzip); one beyond Tukey's fence on its
   peers' log sizes fails, naming it. The rule is relative so it never needs re-picking as the site grows: a file grows with its peers
   or it is split (tools/split-library.js is the pattern). Code is weighed apart: bundle/first.js may not exceed bundle/later.js, since the
   first screen calls less than everything after it. Run by CI after the build. because: derived */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
/* TUKEY'S FENCE ON LOG SIZES (sizes multiply, so their logs are the scale): a fetch beyond Q3 + 1.5·IQR of its peers' log sizes fails.
   The 27 MB question file this replaced fell beyond it; no number here is picked but Tukey's own 1.5. */
const ROOT = path.join(__dirname, '..');
const quant = (a, p) => { a = a.slice().sort((x, y) => x - y); const i = (a.length - 1) * p, l = Math.floor(i); return a[l] + (a[Math.ceil(i)] - a[l]) * (i - l); };
const gz = f => zlib.gzipSync(fs.readFileSync(path.join(ROOT, f))).length;
function run() {
  const lib = fs.readFileSync(path.join(ROOT, 'js/library.js'), 'utf8');
  const extra = JSON.parse((lib.match(/const LIB_EXTRA = (\[[^\]]*\])/) || [, '[]'])[1].replace(/'/g, '"').replace(/\s+/g, ''));
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/q/index.json'), 'utf8'));
  /* TWO GROUPS OF PEERS: what boot asks for, and the slices a path asks for; each weighed against its own kind. */
  const lits = [...new Set(lib.match(/'data\/[\w\/-]+\.json'/g) || [])].map(x => x.slice(1, -1));   /* every file library.js names at boot */
  const groups = [lits.concat(extra.map(n => (idx.slim && idx.slim[n]) || 'data/' + n + '.json')), idx.slices.map(s => s.file)]
    .map(g => g.filter(f => fs.existsSync(path.join(ROOT, f))).map(f => ({ f, b: gz(f) })));
  const w = [].concat(...groups), bad = [];
  groups.forEach(G => {
    const L = G.map(x => Math.log(x.b)), q1 = quant(L, 0.25), q3 = quant(L, 0.75), fence = Math.exp(q3 + 1.5 * (q3 - q1));
    G.forEach(x => { if (x.b > fence) bad.push(x.f + ' ' + (x.b >> 10) + ' KB is beyond its peers\' Tukey fence (' + (fence >> 10) + ' KB)'); });
  });
  const first = gz('bundle/first.js'), later = gz('bundle/later.js');
  if (first > later) bad.push('bundle/first.js ' + (first >> 10) + ' KB outweighs bundle/later.js ' + (later >> 10) + ' KB');
  const heavy = w.slice().sort((a, b) => b.b - a.b).slice(0, 3).map(x => x.f + ' ' + (x.b >> 10) + ' KB').join(', ');
  console.log('first-bytes: ' + w.length + ' fetches weighed (gzip), heaviest ' + heavy + '; first.js ' + (first >> 10) + ' KB, later.js ' + (later >> 10) + ' KB');
  if (bad.length) { console.error('first-bytes: FAIL\n  ' + bad.join('\n  ')); process.exit(1); }
}
module.exports = { run };
if (require.main === module) run();
