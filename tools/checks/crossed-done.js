/* @family. — tools/checks/crossed-done.js A TICKED ONE-OFF IS CROSSED OUT UNTIL MIDNIGHT (owner, 24 Dec): js/shell.js card_ marks a listed
   task that is no repeat and ticked done `crossed`, and js/view.js taskCardOf_ draws its name struck through (<s>). Both run on made-up rows.
   Planted: the flag never set; the strike dropped. because: should.once */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let sh = read('js/shell.js'), v = read('js/view.js');
  if (p === 'flag') sh = sh.replace("crossed: !asked && !!x._t &&", 'crossed: false && !!x._t &&');
  if (p === 'strike') v = v.replace("html: o.crossed ? '<s>' + o.title + '</s>' : o.title", 'html: o.title');
  const m = /crossed: ([^\n]*?) \/\* a ticked one-off/.exec(sh), card = (/^const taskCardOf_ = [\s\S]*?ring\] \}\); \};\n/m.exec(v) || [''])[0];
  if (!m || !card) return ['js/shell.js card_ `crossed` or js/view.js taskCardOf_ not found'];
  const C = { pill_: (is, o) => '<' + is + '>' + [].concat((o || {}).html || (o || {}).text || '').join('') + '</' + is + '>', tickRep_: x => !!x.repeat, learnDone_: (x, t) => (x.done ? 1 : 0) };
  vm.runInNewContext('this.crossed = (x, asked) => (' + m[1] + ');\n' + card + '\nthis.card = taskCardOf_;', C);
  const cases = [[{ _t: 'k', done: 1 }, false, true], [{ _t: 'k', done: 0 }, false, false], [{ _t: 'k', done: 1, repeat: { every: 1 } }, false, false], [{ _t: 'k', done: 1 }, true, false]];
  cases.forEach(([x, asked, want]) => { if (C.crossed(x, asked) !== want) out.push('card_ says crossed ' + !want + ' for ' + JSON.stringify(x) + (asked ? ' (a question)' : '')); });
  if (!/<s>Buy milk<\/s>/.test(C.card({ title: 'Buy milk', crossed: true }))) out.push('taskCardOf_ does not strike a crossed card\'s name');
  if (/<s>/.test(C.card({ title: 'Buy milk' }))) out.push('taskCardOf_ strikes a card that is not crossed');
  return out;
}
module.exports = { run, fail: 'a ticked one-off is not crossed out', pass: 'a ticked one-off is crossed out until midnight',
  breaks: [{ what: 'the flag never set', p: 'flag' }, { what: 'the strike dropped', p: 'strike' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('crossed-done: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('crossed-done: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
