/* @family. — tools/checks/draw-tidy.js A STROKE IS TIDIED BY WHAT IT MEANS, AND THE RULER MEASURES TRUE (owner, 25 Dec, owner.json
   "Diagrams and drawing"). (1) js/mark-draw.js padTidy_ on made-up hand strokes (a seeded wobble, many seeds, a square pad and a phone's
   4:3 one): a nearly straight stroke becomes a line; a closing curve a circle (round as seen); an even bend without closing its arc (a
   compass's construction, for now); a wave a sine finished to its crossings; a scribble, a parabola and a corner stay as drawn. Each tidied
   shape lies on what was meant (the line's ends, the circle's centre and radius, the wave's height and half wave, within a wobble). (2)
   rulerRead_: a figure in PDF points (an exam's redrawn figure), else at the figure's own declared scale (rulerScale_: a grid's square 1 cm, so a 3-4-5 side reads 5 cm), read in centimetres at 72 / 2.54 points each, its angle in degrees, any turn of the ruler, exact to a
   hundredth. Planted: lines never straightened; the circle test loosened so a parabola rounds; one swing (a parabola) taken for a wave;
   the pad's shape ignored; the ruler in pixels at 96 a inch; the angle measured the long way round. because: owner */
'use strict';
const vm = require('vm'), path = require('path');
const PLANTS = { noline: s => s.replace("return { is: 'line', pts: out([A, B]) };", "return keep;"),
  loose: s => s.replace('ring: 0.06,', 'ring: 0.3,'),
  wobble: s => s.replace('sineTurns: 3,', 'sineTurns: 1,'),
  aspect: s => s.replace('ar = ar > 0 ? ar : 1;', 'ar = 1;'),
  px: s => s.replace('ptPerCm: 72 / 2.54,', 'ptPerCm: 96 / 2.54,'),
  long: s => s.replace('if (g > RULER_.half) g = 2 * RULER_.half - g;', ''),
  noscale: s => s.replace('return v > 0 ? v : RULER_.ptPerCm; };', 'return RULER_.ptPerCm; };'),
  gridpt: s => s.replace(`'" data-cm="' + sq + '">'`, `'">'`),
  gensq: s => s, overlap: s => s, readover: s => s };
/* THE LEARN PAGE'S RULER DRAWN (js/learn.js learnRuler_), its pieces stubbed: every protractor tick on one side of the edge, every centimetre
   number on the other, so neither covers the other at any turn */
const LEARN_PLANTS = { overlap: s => s.split('const a = th0 + ').join('const a = th0 - '), readover: s => s.replace('readAt: 1.8,', 'readAt: 1.25,') };
function rulerFaults(read, plant, M) {
  const out = [], src = (LEARN_PLANTS[plant] || (x => x))(read('js/learn.js')), pick = re => { const m = re.exec(src); return m ? m[0] : ''; };
  const cut = name => { const i = src.indexOf(name); if (i < 0) return ''; let d = 0, j = src.indexOf('{', i); for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && !--d) break; } return src.slice(i, j + 1); };
  const code = pick(/const LEARN_RULER_ = \{[^\n]*\};/) + '\n' + cut('function learnRuler_(');
  if (!code.includes('learnRuler_')) return ['js/learn.js has no learnRuler_'];
  const box = { RULER_: M.RULER_, rulerRead_: M.rulerRead_, locale_: () => 'en-GB', Intl, pill_: (k, o) => Object.assign({ k }, o) };
  try { vm.runInNewContext(code + '\nthis.f = learnRuler_;', box); } catch (e) { return ['js/learn.js learnRuler_ does not load: ' + e.message]; }
  [0, 0.7, 2.4, 4].forEach(t0 => { const a = [200, 200], R = { a, b: [a[0] + 300 * Math.cos(t0), a[1] + 300 * Math.sin(t0)], c: [a[0] + 100, a[1] + 40] }, f = box.f('q', [0, 0, 600, 500], R, 20);
    const u = [Math.cos(t0), Math.sin(t0)], n = [u[1], -u[0]], side = p => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1], ink = f.html.filter(o => o.k === 'stroke' && !(o.data || {}).grip);
    const texts = f.html.filter(o => o.k === 'svg-text'), nums = texts.filter(o => /^\d+(\.\d+)?$/.test(o.text)).map(o => side([o.attrs.x, o.attrs.y]));
    const said = texts.filter(o => !/^\d+(\.\d+)?$/.test(o.text)).map(o => ({ k: side([o.attrs.x, o.attrs.y]), fs: +o.attrs['font-size'] })), numFs = +(texts.find(o => /^\d+(\.\d+)?$/.test(o.text)) || { attrs: {} }).attrs['font-size'] || 0;
    if (!said.length) out.push('the ruler says no reading'); else if (said.some(r => Math.abs(r.k) < Math.max(...nums.map(Math.abs)) + numFs + r.fs * 0.2)) out.push('the ruler\'s reading is written over its centimetre numbers (turned ' + t0 + ')');
    const prot = ink.filter(o => o.attrs.points.split(' ').length === 2).map(o => o.attrs.points.split(' ').map(q => q.split(',').map(Number))).filter(L => Math.abs(side(L[0])) > 0.5).map(L => side(L[1])); /* a ruler tick starts on the edge; a protractor tick on its ring */
    if (!nums.length || !prot.length) return out.push('the ruler drew no numbers or no protractor ticks');
    const sN = Math.sign(nums.reduce((x, y) => x + y, 0)); if (prot.some(v => v * sN > 0.01) || nums.some(v => v * sN <= 0)) out.push('the protractor\'s ticks lie on the side of the edge its centimetre numbers are on (turned ' + t0 + ')'); });
  return out;
}
const rng = seed => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
function faults(read, plant) {
  const box = {}; try { vm.runInNewContext(/NUMBER_TEXT_RE = [^,]+/.exec(read('js/shared-levels.js'))[0].replace(/^/, 'const ') + ';\n' + (plant ? PLANTS[plant](read('js/mark-draw.js')) : read('js/mark-draw.js')) + '\nthis.M = { padTidy_, rulerRead_, rulerScale_, padFigOf_, drawFig_, DRAW_MARK, RULER_ };', box); } catch (e) { return ['js/mark-draw.js does not load: ' + e.message]; }
  const M = box.M, { padTidy_, rulerRead_ } = M, out = [], say = m => { if (out.indexOf(m) === -1) out.push(m); };
  [1, 4 / 3].forEach(ar => { for (let seed = 1; seed <= 12; seed++) {
    const r = rng(seed * 97 + Math.round(ar * 10)), w = k => (r() - 0.5) * k, pad = p => [p[0] / ar, p[1]], back = p => [p[0] * ar, p[1]], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    const W = 1000 * ar, at = ' (pad ' + ar.toFixed(2) + ', seed ' + seed + ')', cx = W / 2, R = 180 + r() * 100, a0 = r() * 6, th = r() * Math.PI, turn = 0.95 + r() * 0.08, bend = 1.5 + r(), waves = 2 + r();
    const S = {
      line: Array.from({ length: 30 }, (_, i) => [cx - 300 * Math.cos(th) + 600 * Math.cos(th) * i / 29 + w(10), 500 - 300 * Math.sin(th) + 600 * Math.sin(th) * i / 29 + w(10)]),
      circle: Array.from({ length: 60 }, (_, i) => { const a = a0 + i / 59 * 2 * Math.PI * turn; return [cx + R * Math.cos(a) + w(12), 500 + R * Math.sin(a) + w(12)]; }),
      arc: Array.from({ length: 40 }, (_, i) => { const a = a0 + i / 39 * bend; return [cx + R * Math.cos(a) + w(10), 500 + R * Math.sin(a) + w(10)]; }),
      sine: Array.from({ length: 90 }, (_, i) => [W * 0.1 + W * 0.8 * i / 89, 500 + 120 * Math.sin(i / 89 * waves * 2 * Math.PI) + w(16)]),
      noise: Array.from({ length: 50 }, () => [W * 0.2 + r() * W * 0.6, 200 + r() * 600]),
      parabola: Array.from({ length: 41 }, (_, i) => { const x = -2 + i * 0.1; return [cx + x * 150 + w(6), 800 - x * x * 150 + w(6)]; }),
      corner: [[W * 0.2, 200], [W * 0.5, 800], [W * 0.8, 200]].reduce((o, p, i, A) => (i ? o.concat(Array.from({ length: 20 }, (_, k) => [A[i - 1][0] + (p[0] - A[i - 1][0]) * (k + 1) / 20 + w(6), A[i - 1][1] + (p[1] - A[i - 1][1]) * (k + 1) / 20 + w(6)])) : [p]), []) };
    const want = { line: 'line', circle: 'circle', arc: 'arc', sine: 'sine', noise: 'free', parabola: 'free', corner: 'free' };
    Object.keys(S).forEach(k => { const g = padTidy_(S[k].map(pad).map(p => p.map(Math.round)), ar), P = (g.pts || []).map(back);
      if (g.is !== want[k]) return say('a hand-drawn ' + k + ' was tidied as ' + g.is + at);
      if (k === 'line' && (P.length !== 2 || d(P[0], S.line[0]) > 20 || d(P[1], S.line[29]) > 20)) say('the tidied line does not join the stroke\'s ends' + at);
      if (k === 'circle' && P.some(p => Math.abs(d(p, [cx, 500]) - R) > 12)) say('the tidied circle is not round about its centre, as seen' + at);
      if (k === 'arc' && (P.some(p => Math.abs(d(p, [cx, 500]) - R) > 12) || d(P[0], S.arc[0]) > 20)) say('the tidied arc is off its circle or its start' + at);
      if (k === 'sine') { const ys = P.map(p => p[1]), h = (Math.max(...ys) - Math.min(...ys)) / 2; if (Math.abs(h - 120) > 16) say('the finished wave is ' + Math.round(h) + ' high, not 120' + at); } });
    /* the ruler: a length L cm at any turn, an angle G between its edge and its arm */
    const L = 1 + Math.round(r() * 140) / 10, G = Math.round(r() * 1790) / 10, t0 = r() * 2 * Math.PI, pt = 72 / 2.54, a = [100 + r() * 50, 100 + r() * 50];
    const m = rulerRead_(a, [a[0] + L * pt * Math.cos(t0), a[1] + L * pt * Math.sin(t0)], [a[0] + 50 * Math.cos(t0 - G * Math.PI / 180), a[1] + 50 * Math.sin(t0 - G * Math.PI / 180)]);
    if (Math.abs(m.cm - L) > 0.005) say('the ruler read ' + m.cm.toFixed(3) + ' cm for ' + L + ' cm' + at);
    if (Math.abs(m.deg - G) > 0.005) say('the protractor read ' + m.deg.toFixed(2) + '\u00b0 for ' + G + '\u00b0' + at);
  } });
  /* EVERY FIGURE'S CENTIMETRES ARE THE PAPER'S: a grid worked out from the answer (padFigOf_) and a generated question's own grid
     (tools/lib/qgen-draw.js, "one square 1 cm") each say their scale; a 3-4-5 triangle's long side, laid along by the ruler, reads 5 cm */
  const five = (svg, where) => { const fig = M.drawFig_(svg), F = M.DRAW_MARK.frameOf({ is: 'grid', at: 'grid' }, fig); if (!fig.grid) return say(where + ': no grid read');
    const m = rulerRead_(F.v([1, 1]), F.v([4, 5]), F.v([4, 1]), M.rulerScale_(svg)); if (Math.abs(m.cm - 5) > 0.01) say(where + ': the ruler read ' + m.cm.toFixed(2) + ' cm along a 5 cm side'); };
  five(M.padFigOf_(JSON.stringify({ items: [{ k: 'pts', at: [[1, 1], [4, 5]] }] })), 'a grid worked out from the answer');
  try { const G = require('../lib/qgen-draw.js'), d = { grid: [8, 7], points: { A: [1, 1], B: [4, 5] }, segs: [['A', 'B']], key: [{ is: 'pt', at: 'A' }], right: [[[1, 1]]] };
    let svg = G.ofDraw(d, {}, (x, env) => (x in env ? env[x] : Number(x))).svg; if (plant === 'gensq') svg = svg.replace(/ data-cm="[\d.]+"/, ''); five(svg, 'a generated question\'s grid'); } catch (e) { say('tools/lib/qgen-draw.js grid not made: ' + e.message); }
  rulerFaults(read, plant, M).forEach(say);
  return out.slice(0, 12);
}
module.exports = { fail: 'a stroke is not tidied by what it means, or the ruler-protractor does not measure true', pass: 'strokes tidy to lines, circles, arcs and waves (scribbles kept), and the ruler-protractor measures centimetres and degrees true',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'lines never straightened', p: 'noline' }, { what: 'the circle test loosened', p: 'loose' }, { what: 'one swing taken for a wave', p: 'wobble' }, { what: 'the pad\'s shape ignored', p: 'aspect' }, { what: 'the ruler in screen pixels', p: 'px' }, { what: 'the angle measured the long way round', p: 'long' }, { what: 'a figure\'s own scale ignored', p: 'noscale' }, { what: 'the answer\'s grid says no scale', p: 'gridpt' }, { what: 'a generated grid says no scale', p: 'gensq' }, { what: 'the protractor drawn over the numbers', p: 'overlap' }, { what: 'the reading written over the numbers', p: 'readover' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
  const f = faults(rd, null); f.forEach(x => console.error('draw-tidy: ' + x)); module.exports.breaks.forEach(b => { if (!faults(rd, b.p).length) console.error('draw-tidy: planted break NOT caught: ' + b.what); });
  console.log('draw-tidy: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
