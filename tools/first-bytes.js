#!/usr/bin/env node
/* @family. — tools/first-bytes.js NO ONE FETCH OUTWEIGHS ITS PEERS ON THE FIRST PATH (1 Dec: the 27 MB question file on the owner's iPhone).
   The path's data fetches are derived, never listed: the library index (data/q/index.json), each `LIB_EXTRA` file library.js asks for at
   boot, and every slice a Find path can fetch (data/q/index.json `slices`), boot and slices each a group of peers. Each is weighed as it travels (gzip); one heavier than FACTOR (64) times
   the median of its peers fails, over WARN (16) warns, naming it. The rule is relative so it never needs re-picking as the site grows: a file grows with its peers
   or it is split (tools/split-library.js is the pattern). Code is weighed apart: bundle/first.js may not exceed bundle/later.js, since the
   first screen calls less than everything after it. Run by CI after the build. */
'use strict';
const fs = require('fs'), path = require('path'), zlib = require('zlib');
/* 64x FAILS, 16x WARNS: the 27 MB question file this replaced was 150x the boot median; textbooks.json (its chapters' words, 43x) warns, the next split. */
const ROOT = path.join(__dirname, '..'), FACTOR = 64, WARN = 16;
const gz = f => zlib.gzipSync(fs.readFileSync(path.join(ROOT, f))).length;
function run() {
  const lib = fs.readFileSync(path.join(ROOT, 'js/library.js'), 'utf8');
  const extra = JSON.parse((lib.match(/const LIB_EXTRA = (\[[^\]]*\])/) || [, '[]'])[1].replace(/'/g, '"').replace(/\s+/g, ''));
  const idx = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/q/index.json'), 'utf8'));
  /* TWO GROUPS OF PEERS: what boot asks for, and the slices a path asks for; each weighed against its own kind. */
  const groups = [['data/q/index.json'].concat(extra.map(n => 'data/' + n + '.json')), idx.slices.map(s => s.file)]
    .map(g => g.filter(f => fs.existsSync(path.join(ROOT, f))).map(f => ({ f, b: gz(f) })));
  const w = [].concat(...groups), bad = [];
  groups.forEach(G => G.forEach(x => { const w = G;
    const others = w.filter(y => y !== x).map(y => y.b).sort((a, b) => a - b), med = others[others.length >> 1] || 1;
    if (x.b > WARN * med && x.b <= FACTOR * med) console.log('::warning::first-bytes: ' + x.f + ' ' + (x.b >> 10) + ' KB is ' + (x.b / med).toFixed(0) + 'x the median of its peers: the next split');
    if (x.b > FACTOR * med) bad.push(x.f + ' ' + (x.b >> 10) + ' KB is ' + (x.b / med).toFixed(0) + 'x the median of the others (' + (med >> 10) + ' KB)');
  }));
  const first = gz('bundle/first.js'), later = gz('bundle/later.js');
  if (first > later) bad.push('bundle/first.js ' + (first >> 10) + ' KB outweighs bundle/later.js ' + (later >> 10) + ' KB');
  const heavy = w.slice().sort((a, b) => b.b - a.b).slice(0, 3).map(x => x.f + ' ' + (x.b >> 10) + ' KB').join(', ');
  console.log('first-bytes: ' + w.length + ' fetches weighed (gzip), heaviest ' + heavy + '; first.js ' + (first >> 10) + ' KB, later.js ' + (later >> 10) + ' KB');
  if (bad.length) { console.error('first-bytes: FAIL\n  ' + bad.join('\n  ')); process.exit(1); }
}
module.exports = { run };
if (require.main === module) run();
