/* @family. — tools/checks/svg-fit.js A FIGURE'S WORDS STAY INSIDE IT (audit walk, 29 Dec: Read › Biology › Bioenergetics, the photosynthesis
   practical's labels "bubbles coun" and "he lamp; the beaker of water keeps the he" cut at the edge of their viewBox, 13 Read leaves in all).
   js/view.js svgFit_, run on every paint (js/shell.js paintPath_), gives a figure whose words reach past its box a box that holds them, and
   leaves a figure under a drawing pad as it is. Run on made-up figures (their words' measured boxes given). Planted: the fit never run; a
   figure under a pad refitted. because: word:shows */
'use strict';
const vm = require('vm');
function fig(vb, boxes, pad) {
  const at = { viewBox: vb }, texts = boxes.map(r => ({ getBBox: () => r, closest: () => null }));
  const s = { getAttribute: k => at[k], setAttribute: (k, v) => { at[k] = v; }, querySelectorAll: q => (q === 'text' ? texts : []), contains: () => false,
    closest: q => (q === '.ans-pad' ? null : q === 'article' ? { querySelector: () => (pad ? {} : null) } : null), parentElement: null };
  return { s, at };
}
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let V = read('js/view.js'), S = read('js/shell.js');
  if (p === 'off') S = S.replace("if (typeof svgFit_ === 'function') svgFit_(s);", '');
  if (p === 'pad') V = V.replace("if (s.closest('.ans-pad') || (card && card.querySelector('.ans-pad'))) return;", '');
  if (!/if \(typeof svgFit_ === 'function'\) svgFit_\(s\);/.test(S)) out.push('js/shell.js: paintPath_ never fits its figures (svgFit_)');
  const i = V.indexOf('function svgFit_('), j = V.indexOf('\n}\n', i); if (i < 0) return out.concat('js/view.js: svgFit_ not found');
  const W = {}; vm.runInNewContext(V.slice(i, j + 2) + '\nthis.f = svgFit_;', W);
  const wide = fig('0 0 340 238', [{ x: 238, y: 56, width: 150, height: 12 }, { x: 20, y: 220, width: 380, height: 12 }]);
  W.f({ querySelectorAll: () => [wide.s] });
  const v = String(wide.at.viewBox).split(' ').map(Number);
  if (!(v[0] <= 20 && v[0] + v[2] >= 400 && v[1] + v[3] >= 238)) out.push('a figure whose words reach past its box keeps a box that cuts them (' + wide.at.viewBox + ')');
  const inside = fig('0 0 300 200', [{ x: 10, y: 10, width: 100, height: 12 }]); W.f({ querySelectorAll: () => [inside.s] });
  if (inside.at.viewBox !== '0 0 300 200') out.push('a figure whose words fit was changed (' + inside.at.viewBox + ')');
  const padded = fig('0 0 100 100', [{ x: 50, y: 10, width: 200, height: 12 }], true); W.f({ querySelectorAll: () => [padded.s] });
  if (padded.at.viewBox !== '0 0 100 100') out.push('a figure under an open drawing pad was refitted, so its strokes would no longer lie on it');
  return out;
}
module.exports = { run, fail: 'a figure\'s words are cut at its edge', pass: 'a figure\'s words stay inside it',
  breaks: [{ what: 'the fit never run', p: 'off' }, { what: 'a figure under a pad refitted', p: 'pad' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('svg-fit: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('svg-fit: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
