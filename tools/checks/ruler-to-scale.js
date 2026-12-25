/* @family. — tools/checks/ruler-to-scale.js THE RULER ONLY ON A FIGURE DRAWN TO SCALE (owner, 25 Dec): js/mark-draw.js rulerToScale_ says
   a figure marked "not drawn accurately", "Diagram NOT accurately drawn" or "not to scale" is not to scale, and js/learn.js learnPad_ offers
   the Ruler tag only where it is. Planted: the test always passes; learnPad_ asks nothing. because: should.once */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let md = read('js/mark-draw.js'), ln = read('js/learn.js');
  if (p === 'any') md = md.replace(/const rulerToScale_ = [^\n]*/, 'const rulerToScale_ = () => true;');
  if (p === 'pad') ln = ln.replace(/ && \(typeof rulerToScale_ !== 'function' \|\| rulerToScale_\([^\n]*?\)\)\) \?/, ' ?');
  const g = re => (re.exec(md) || [''])[0], src = [g(/^const RULER_NOT_TO_SCALE_ = [^\n]*/m), g(/^const rulerToScale_ = [^\n]*/m)];
  if (src.some(s => !s)) return ['js/mark-draw.js: rulerToScale_ not found'];
  const W = {}; vm.runInNewContext(src.join('\n') + '\nthis.f = rulerToScale_;', W);
  [['<svg><text>Diagram NOT accurately drawn</text></svg>', false], ['', 'The diagram is not drawn accurately.', false], ['Not to scale', false], ['<svg><text>6 cm</text></svg>', 'Measure the length of AB.', true]]
    .forEach(c => { const want = c[c.length - 1], got = W.f(...c.slice(0, -1)); if (got !== want) out.push('rulerToScale_(' + JSON.stringify(c.slice(0, -1)) + ') is ' + got + ', not ' + want); });
  if (!/fig && done == null && \(typeof rulerToScale_ !== 'function' \|\| rulerToScale_\(/.test(ln)) out.push('js/learn.js learnPad_: the Ruler tag is offered without asking whether the figure is drawn to scale');
  return out;
}
module.exports = { run, fail: 'a figure not drawn to scale has a ruler', pass: 'the ruler only on figures drawn to scale',
  breaks: [{ what: 'the test always passes', p: 'any' }, { what: 'learnPad_ asks nothing', p: 'pad' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('ruler-to-scale: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('ruler-to-scale: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
