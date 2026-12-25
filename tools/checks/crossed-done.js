/* @family. — tools/checks/crossed-done.js A TICKED ONE-OFF IS CROSSED OUT UNTIL MIDNIGHT (owner, 24 Dec): the card of a listed task that is
   no repeat and ticked done by the viewer carries `crossed` (js/shell.js card_), drawn as class `crossed` (js/view.js taskCardOf_), whose
   name css/030-card.css strikes through. Planted: the flag dropped; the line-through dropped. because: should.once */
'use strict';
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let sh = read('js/shell.js'), v = read('js/view.js'), css = read('css/030-card.css');
  if (p === 'flag') sh = sh.replace(/crossed: !asked[^,]*learnDone_\(x, x\._t\) >= 1/, 'crossed: false');
  if (p === 'css') css = css.replace(/article\.card\.crossed[^\n]*/, '');
  if (!/crossed: !asked && !!x\._t && [^,]*!tickRep_\(x\) && learnDone_\(x, x\._t\) >= 1/.test(sh)) out.push('js/shell.js card_: a ticked one-off is not marked crossed');
  if (!/o\.crossed \? 'crossed'/.test(v)) out.push('js/view.js taskCardOf_: crossed is not drawn as a class');
  if (!/article\.card\.crossed [^{]*\{[^}]*line-through/.test(css)) out.push('css/030-card.css: a crossed card is not struck through');
  return out;
}
module.exports = { run, fail: 'a ticked one-off is not crossed out', pass: 'a ticked one-off is crossed out until midnight',
  breaks: [{ what: 'the flag dropped', p: 'flag' }, { what: 'the line-through dropped', p: 'css' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('crossed-done: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('crossed-done: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
