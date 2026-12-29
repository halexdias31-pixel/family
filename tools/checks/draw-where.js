/* @family. — tools/checks/draw-where.js DRAW ONLY WHERE THERE IS SOMETHING TO DRAW ON (owner, Questions 8, Diagrams 3; audit walk W5, 29 Dec:
   a DVSA multiple choice and plain algebra offered Draw). js/learn.js learnDrawable_, the Draw action's `when` (settings.json oneSchema),
   is true for a drawn answer and a question with a figure, and false for plain words. Run on made-up questions. Planted: always true; a const (not on globalThis). because: should.now */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let L = read('js/learn.js');
  if (p === 'const') L = L.replace('function learnDrawable_(x) { return ', 'const learnDrawable_ = x => { return ');
  if (p === 'always') L = L.replace('function learnDrawable_(x) { return !!(x && (', 'function learnDrawable_(x) { return !!(x || (');
  const m = /function learnDrawable_\(x\) [^\n]*\n/.exec(L); if (!m) return ['js/learn.js: learnDrawable_ not found'];
  const b = { LEARN_STEM_FIG_: new Set(['Q3b']), learnPadIs_: x => !!x.drawKey, learnFigOf_: x => x.fig || '' };
  vm.runInNewContext(m[0] + 'this.f = learnDrawable_;', b);
  if (typeof b.learnDrawable_ !== 'function') out.push('learnDrawable_ is not on globalThis, where view.js `may` looks an action\'s `when` up: Draw would show nowhere');
  const rows = [{ id: 'plain', html: '<p>Stay under the limit, Drink with food, Do not drink at all</p>', want: false }, { id: 'alg', html: '<p>Solve 3x + 2 = 11</p>', want: false },
    { id: 'drawn', html: '<p>Plot the points.</p>', drawKey: 1, want: true }, { id: 'fig', html: '<p>Work out AC.</p>', fig: '<svg></svg>', want: true },
    { id: 'img', html: '<p>Label the diagram.</p><img src="a.png">', want: true }, { id: 'stem', row_id: 'Q3b', html: '<p>Measure angle x.</p>', want: true }];
  rows.forEach(r => { if (b.f(r) !== r.want) out.push('question "' + r.id + '" ' + (r.want ? 'offers no Draw, though it has something to draw on' : 'offers Draw with nothing to draw on')); });
  const acts = []; (function walk(o) { if (!o || typeof o !== 'object') return; if (o.tap === 'draw' && o.word === 'draw') acts.push(o); Object.values(o).forEach(walk); })(JSON.parse(read('data/settings/settings.json')).oneSchema);
  if (!acts.length || !acts.every(a => a.when === 'learnDrawable_' && a.ask === true)) out.push('the Draw action does not ask learnDrawable_ (settings.json oneSchema actions `when`)');
  return out;
}
module.exports = { run, fail: 'Draw is offered with nothing to draw on', pass: 'Draw only where there is something to draw on', breaks: [{ what: 'always true', p: 'always' }, { what: 'a const, not on globalThis', p: 'const' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('draw-where: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('draw-where: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
