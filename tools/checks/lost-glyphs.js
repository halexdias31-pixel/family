/* @family. — tools/checks/lost-glyphs.js LOST MATHS IS WITHHELD (owner, 6 Dec: AQA 2018 1H drew its column vectors as boxes): a question whose
   words carry a private-use glyph (U+E000-F8FF) is not shown (js/learn.js lostGlyphs_, the screen's one list in js/shell.js). Made-up rows:
   the vector question is withheld, a whole one and a non-question are kept. Planted: the rule blind, and the screen not asking it. because: should.true */
'use strict';
const vm = require('vm');
const ROWS = [
  { id: 'a', kind: 'question', html: '<p>The vector   translates A to B.</p>', want: true },
  { id: 'b', kind: 'question', html: '<p>Work out 3 × 1000</p>', want: false },
  { id: 'c', kind: 'question', html: '<p>ok</p>', answer: ' 3 ', want: false }, /* a garbled key alone: shown, marks nothing (owner, 20 Dec) */
  { id: 'd', kind: 'library', html: '<p> a dingbat in a book</p>', want: false }];
function faults(read, plant) {
  const learn = read('js/learn.js') + '\n' + read('js/shared-lost.js'), shell = read('js/shell.js'), out = [];
  const src = 'const KINDS_ = () => (' + JSON.stringify(require('../lib/kinds-src.js').kindsJson().kinds) + ');\nconst defOf_ = x => KINDS_()[x && x.kind];\n' + (learn.match(/^const LOST_GLYPH_ = .*$/m) || [''])[0] + '\n' + (learn.match(/^const lostGlyphs_ = .*$/m) || [''])[0];
  const box = {}; try { vm.runInNewContext(src + (plant === 'blind' ? '\nlostGlyphs_ = () => false;' : '') + '\nthis.f = lostGlyphs_;', box); } catch (e) { return ['js/learn.js lostGlyphs_ does not load: ' + e.message]; }
  ROWS.forEach(r => { if (box.f(r) !== r.want) out.push('row ' + r.id + (r.want ? ' with a lost glyph is shown' : ' is withheld, though whole')); });
  const sh = plant === 'unasked' ? shell.replace(' && !lostGlyphs_(x)', '') : shell;
  if (!/stuffTasksBuild_\(\)\.filter\(x => kindOf_\(x\)\.label && !lostGlyphs_\(x\)(?: && !\w+\(x\))*\)/.test(sh)) out.push("the screen's one list (js/shell.js) does not withhold lost-glyph questions");
  return out;
}
module.exports = {
  fail: 'a question with lost maths (private-use glyphs) can be shown', pass: 'questions whose words carry private-use glyphs are withheld from the screen',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the rule blind', p: 'blind' }, { what: 'the screen not asking it', p: 'unasked' }],
};
if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('lost-glyphs: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0);
  console.log('lost-glyphs: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
