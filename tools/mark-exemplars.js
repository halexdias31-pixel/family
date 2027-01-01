#!/usr/bin/env node
/* @family. — tools/mark-exemplars.js HOW CLOSE THE WRITTEN MARKER COMES TO THE BOARDS' OWN EXEMPLARS (owner, 1 Jan: essays marked by the
   site, no AI, tested honestly). Over the schemes kept in .cache/papers that print an Indicative Standard column (tools/lib/indicative.js),
   each level's exemplar is marked by js/mark-words.js against its scheme without any exemplar's words (indicative.bare): the level given
   against the level it was written to, exact and within one. Run by hand: `node tools/mark-exemplars.js [--show]`. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), ROOT = path.join(__dirname, '..'), CACHE = path.join(ROOT, '.cache', 'papers');
const I = require('./lib/indicative.js'), { markWordsMark_, mwScheme_ } = require('../js/mark-words.js');
const show = process.argv.includes('--show'), rows = [];
fs.readdirSync(CACHE).filter(f => /\.ms\.pdf$/.test(f)).forEach(f => {
  let t; try { t = cp.execFileSync('pdftotext', ['-layout', path.join(CACHE, f), '-'], { maxBuffer: 1 << 27 }).toString(); } catch (e) { return; }
  let from = 0; I.grids(t).forEach(g => { const of = Math.max(...g.levels.map(l => l.hi || 0)); if (!of) { from = g.end; return; }
    const scheme = I.bare(t, g, from); from = g.end; const S = mwScheme_(scheme, of); if (!S || S.levels.length < 2) return;
    const lvOf = m => (S.levels.find(l => m >= l.lo && m <= l.hi) || { n: 0 }).n;
    g.levels.forEach(l => { if (!l.text || l.lo == null) return; const r = markWordsMark_(scheme, l.text, of);
      rows.push({ f: f.replace('.ms.pdf', ''), of, want: l.n, got: r ? lvOf(r.marks) : 0, marks: r ? r.marks : null, lo: l.lo, hi: l.hi }); }); }); });
const n = rows.length, exact = rows.filter(r => r.got === r.want).length, near = rows.filter(r => Math.abs(r.got - r.want) <= 1).length;
const inBand = rows.filter(r => r.marks >= r.lo && r.marks <= r.hi).length;
if (show) rows.forEach(r => console.log(r.f.padEnd(22), String(r.of).padStart(3), 'level ' + r.want + ' -> ' + r.got, '(' + r.marks + ', band ' + r.lo + '-' + r.hi + ')'));
const by = {}; rows.forEach(r => { const b = by[r.want] = by[r.want] || [0, 0]; b[0]++; b[1] += r.got - r.want; });
console.log('mark-exemplars: ' + n + ' board exemplars; level exact ' + exact + ' (' + Math.round(100 * exact / Math.max(1, n)) + '%), within one ' + near + ' (' + Math.round(100 * near / Math.max(1, n)) + '%); mark inside the band ' + inBand);
Object.keys(by).sort().forEach(k => console.log('  level ' + k + ': ' + by[k][0] + ' exemplars, mean error ' + (by[k][1] / by[k][0]).toFixed(2)));
