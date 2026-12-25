#!/usr/bin/env node
/* @family. — tools/paper-redraw.js EVERY PAPER FIGURE REDRAWN BY THE SITE, ITS GRID KEPT, ITS WORDS AS THE PAPER SETS THEM (owner, 25 Dec:
   a cropped picture neither looks like the site nor has coordinates to draw on or mark against; AQA 2019 1H's choices ran together as
   "11 7.5 9 4", its fractions flattened, its tables merged). A made-up paper (tools/paper-redraw-fixture.py: no board's paper in the
   repository) is read by the one figure reader (tools/sheet-figures.py, tools/pdf_redraw.py) and held to the PDF it was read from:
   1. every vector figure is redrawn (SVG, no picture); a line-art picture (as AQA holds its diagrams) is traced and redrawn; only the
      photograph stays a picture, and says so (`kind`);
   2. the grid gets coordinates: the marker's own reader (js/mark-draw.js drawFig_, frameOf) finds its every rule and reads its scale from its
      numbers, so the point (3, 4) lands where the PDF drew it, within half a point; the traced grid's rules are found too;
   3. a redrawn figure's lines are the PDF's: every rule of the grid and the table within half a point;
   4. its words are the PDF's, each where the paper set it (within a point): the four choices four, never one run; each fraction stacked (top
      above its bar above its bottom); the table its two rows of five cells;
   5. the importer (tools/gen/paper-pdfs.js withFigs) shows the choices as the redrawing, the flat run of them gone from the words.
   Planted (--plants, each must fail): every figure kept as a picture; the words' columns no longer found; the rules drawn as one path, not
   lines; everything a few points off; a fraction's top set on its bottom's line; the traced picture's rules not found; the flat run kept.
   Run in its own job of .github/workflows/checks.yml (PyMuPDF, potrace and tesseract). because: owner */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const PLANTS = {
  picture: { py: ['pdf_redraw.py', s => s.replace('def redraw(page, clip, strict=True, full=True):\n', 'def redraw(page, clip, strict=True, full=True):\n    return None\n').replace('def trace(page, clip):\n', 'def trace(page, clip):\n    return None\n')] },
  columns: { py: ['pdf_redraw.py', s => s.replace("out.append([L[0][0], min(w[1] for w in L), L[-1][2], max(w[3] for w in L), 'cols'])", 'pass').replace("out.append([min(a[0], b[0]), min(a[1], b[1]), max(a[2], b[2]), max(a[3], b[3]), 'stack'])", 'pass')] },
  path: { py: ['pdf_redraw.py', s => s.replace("for x1, y1, x2, y2, w in merge(segments(page, clip)):", 'for x1, y1, x2, y2, w in []:')] },
  shift: { py: ['pdf_redraw.py', s => s.replace('px = lambda v: n(v - X); py = lambda v: n(v - Y)', 'px = lambda v: n(v - X + 3); py = lambda v: n(v - Y + 3)')] },
  stack: { py: ['pdf_redraw.py', s => s.replace("body.append('<text x=\"' + px(x) + '\" y=\"' + py(o[1]) + '\"'", "body.append('<text x=\"' + px(x) + '\" y=\"' + py(o[1] + (12 if t.isdigit() and o[1] < 360 else 0)) + '\"'")] },
  traced: { py: ['pdf_redraw.py', s => s.replace('lv, up = _rules(b, 1, 0.3), _rules(b, 0, 0.3)', 'lv, up = [], []')] },
  flat: { js: s => s.replace('if (!f) out.push(p.replace(FIG_LABEL_TAIL', 'if (true) out.push(p.replace(FIG_LABEL_TAIL') }
};
function marker() { const box = {}; vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'js/shared-levels.js'), 'utf8').split('\n').filter(l => /NUMBER_TEXT_RE =/.test(l)).join('\n') + '\n' + fs.readFileSync(path.join(ROOT, 'js/mark-draw.js'), 'utf8') + '\nthis.F = drawFig_; this.M = DRAW_MARK;', box); return box; }
/* the SVG's own pieces, in its units: lines [x1, y1, x2, y2] and words [text, x, y] */
const linesOf = svg => [...String(svg).matchAll(/<line\b[^>]*>/g)].map(m => ['x1', 'y1', 'x2', 'y2'].map(k => +(new RegExp('\\b' + k + '="([-\\d.]+)"').exec(m[0]) || [])[1]));
const wordsOf = svg => [...String(svg).replace(/<g\b[^>]*transform[\s\S]*?<\/g>/g, '').matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)].map(m => [m[2], +(/\bx="([-\d.]+)"/.exec(m[1]) || [])[1], +(/\by="([-\d.]+)"/.exec(m[1]) || [])[1]]);
function check(plant) {
  const P = plant ? PLANTS[plant] : {}, dir = fs.mkdtempSync(path.join(os.tmpdir(), 'redraw-')), out = [];
  for (const f of ['pdf_redraw.py', 'sheet-figures.py']) { let s = fs.readFileSync(path.join(ROOT, 'tools', f), 'utf8'); if (P.py && P.py[0] === f) { const t = P.py[1](s); if (t === s) return ['plant ' + plant + ' did not apply']; s = t; } fs.writeFileSync(path.join(dir, f), s); }
  const pdf = path.join(dir, 'paper.pdf'), fx = spawnSync('python3', ['-W', 'ignore', path.join(ROOT, 'tools/paper-redraw-fixture.py'), pdf], { encoding: 'utf8' });
  if (fx.status) return ['the made-up paper was not made: ' + String(fx.stderr).trim().split('\n').pop()];
  const F = JSON.parse(fx.stdout), r = spawnSync('python3', ['-W', 'ignore', path.join(dir, 'sheet-figures.py'), pdf], { encoding: 'utf8', maxBuffer: 1 << 28 });
  if (r.status) return ['the figure reader failed: ' + String(r.stderr).trim().split('\n').pop()];
  const figs = JSON.parse(r.stdout).figs, of = q => figs.filter(f => f.q === q), B = marker();
  /* 1. redrawn, a picture only for the photograph */
  for (const q of [1, 2, 3, 4]) { if (!of(q).length) out.push('question ' + q + ': no figure read'); of(q).forEach(f => { if (f.kind !== 'redrawn' || !f.svg) out.push('question ' + q + ': a drawing kept as a picture (' + f.kind + ')'); }); }
  if (!of(5).length || of(5).some(f => f.kind !== 'picture')) out.push('the photograph is not kept as its picture');
  /* 2-3. the grid: every rule where the PDF drew it, read by the marker with its scale */
  const G = F.grid, g = of(1)[0];
  if (g && g.svg) { const L = linesOf(g.svg), ox = g.clip[0], oy = g.clip[1], near = (a, b) => Math.abs(a - b) <= 0.5;
    for (let i = 0; i <= G.nx; i++) if (!L.some(l => near(l[0] + ox, G.x0 + i * G.sq) && near(l[2] + ox, G.x0 + i * G.sq) && near(Math.min(l[1], l[3]) + oy, G.y0) && near(Math.max(l[1], l[3]) + oy, G.y0 + G.ny * G.sq))) { out.push('grid: upright rule ' + i + ' not redrawn where the PDF drew it'); break; }
    for (let j = 0; j <= G.ny; j++) if (!L.some(l => near(l[1] + oy, G.y0 + j * G.sq) && near(l[3] + oy, G.y0 + j * G.sq) && near(Math.min(l[0], l[2]) + ox, G.x0))) { out.push('grid: level rule ' + j + ' not redrawn where the PDF drew it'); break; }
    let fig = null; try { fig = B.F(g.svg); } catch (e) { out.push('grid: the marker can not read it: ' + e.message); }
    if (fig && (!fig.grid || fig.grid.xs.length !== G.nx + 1 || fig.grid.ys.length !== G.ny + 1)) out.push('grid: the marker finds ' + (fig.grid ? fig.grid.xs.length + ' by ' + fig.grid.ys.length : 'no') + ' rules, not ' + (G.nx + 1) + ' by ' + (G.ny + 1) + ' (no coordinates to draw on)');
    else if (fig) { const p = B.M.frameOf({}, fig).v([3, 4]), want = [G.x0 + 3 * G.sq - ox, G.y0 + (G.ny - 4) * G.sq - oy];
      if (Math.hypot(p[0] - want[0], p[1] - want[1]) > 0.5) out.push('grid: (3, 4) read at ' + p.map(v => v.toFixed(1)) + ', the PDF draws it at ' + want.map(v => v.toFixed(1))); } }
  /* 4. the choices: four, each its own, each fraction stacked, every word where the PDF set it */
  const C = of(2).find(f => f.svg), T = C ? wordsOf(C.svg) : [];
  if (!C) out.push('choices: not redrawn as the paper sets them (a run of words)');
  else F.choices.opts.forEach((o, k) => { const at = (t, y) => T.find(w => w[0] === t && Math.abs(w[1] + C.clip[0] - o.x) <= 1 && Math.abs(w[2] + C.clip[1] - y) <= 1);
    const top = at(o.top, 352), bot = at(o.bottom, 368);
    if (!top || !bot) out.push('choice ' + (k + 1) + ': its fraction ' + o.top + '/' + o.bottom + ' is not where the paper set it (merged or moved)');
    else if (!(top[2] + C.clip[1] < o.bar && bot[2] + C.clip[1] > o.bar)) out.push('choice ' + (k + 1) + ': its fraction is not stacked over its bar'); });
  if (C && T.some(w => /\s/.test(w[0].trim()))) out.push('choices: words of two columns run together in one: ' + T.find(w => /\s/.test(w[0].trim()))[0]);
  /* the table: its two rows of five cells, every cell its own, its rules the PDF's */
  const Tb = of(3).find(f => f.svg), TW = Tb ? wordsOf(Tb.svg) : [];
  if (!Tb) out.push('table: not redrawn');
  else { const ys = [...new Set(TW.map(w => Math.round(w[2])))].sort((a, b) => a - b), rows = ys.map(y => TW.filter(w => Math.round(w[2]) === y).sort((a, b) => a[1] - b[1]).map(w => w[0]));
    if (JSON.stringify(rows) !== JSON.stringify(F.table.rows)) out.push('table: its rows read ' + JSON.stringify(rows) + ', the paper prints ' + JSON.stringify(F.table.rows));
    if (linesOf(Tb.svg).length < 9) out.push('table: ' + linesOf(Tb.svg).length + ' of its 9 rules redrawn'); }
  /* the line-art picture traced: its rules found as rules, its numbers read */
  const Tr = of(4).find(f => f.svg);
  if (Tr) { const L = linesOf(Tr.svg), up = L.filter(l => Math.abs(l[0] - l[2]) < 0.2).length, lv = L.filter(l => Math.abs(l[1] - l[3]) < 0.2).length, nums = wordsOf(Tr.svg).map(w => w[0]);
    if (up < F.traced.vertical || lv < F.traced.level) out.push('traced grid: ' + up + ' upright and ' + lv + ' level rules found, not ' + F.traced.vertical + ' and ' + F.traced.level);
    if (F.traced.labels.filter(t => nums.includes(t)).length < F.traced.labels.length - 1) out.push('traced grid: its numbers read ' + JSON.stringify(nums));
    let fig = null; try { fig = B.F(Tr.svg); } catch (e) { /* said above */ }
    if (!fig || !fig.grid) out.push('traced grid: the marker finds no grid in it'); }
  /* 5. the importer: the choices shown as the redrawing, their flat run gone */
  if (C) { let src = fs.readFileSync(path.join(ROOT, 'tools/gen/paper-pdfs.js'), 'utf8'); if (P.js) { const t = P.js(src); if (t === src) return ['plant ' + plant + ' did not apply']; src = t; }
    const m = { exports: {} }; vm.runInNewContext(src + '\nmodule.exports.withFigs = withFigs;', { module: m, require: x => require(x.startsWith('.') ? path.join(ROOT, 'tools/gen', x) : x), __dirname: path.join(ROOT, 'tools/gen'), console, process, Buffer, URL, setTimeout });
    const w = { id: 'Q-X-2', html: '<p>Circle the fraction equal to one third.</p><p>1         4         2         7</p><p>9         3         6         9</p>' };
    m.exports.withFigs(w, { place: '2' }, figs, new Set());
    if (!/<svg/.test(w.html)) out.push('importer: the choices\' redrawing is not on the card');
    if (/<p>1\s+4\s+2\s+7<\/p>/.test(w.html)) out.push('importer: the choices still shown as one flat run beside their redrawing'); }
  fs.rmSync(dir, { recursive: true, force: true });
  return out;
}
const bad = check(null);
bad.forEach(b => console.log('paper-redraw: ' + b));
let missed = 0;
if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const got = check(p); if (!got.length) { missed++; console.log('paper-redraw: planted break "' + p + '" was NOT caught'); } else console.log('paper-redraw: planted "' + p + '" caught: ' + got[0]); }
console.log('paper-redraw: ' + (bad.length || missed ? 'FAIL' : 'every figure redrawn, its grid read, its words as the paper sets them'));
process.exit(bad.length || missed ? 1 : 0);
