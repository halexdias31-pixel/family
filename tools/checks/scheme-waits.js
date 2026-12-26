/* @family. — tools/checks/scheme-waits.js A MARK SCHEME BEING ASKED SHOWS A WAIT AT ONCE (26 Dec: a generated question's scheme took 25-44 s
   from the backend with nothing on screen): js/view.js schemePart_, run with its words still asked (store.js asking_), draws the one waiting
   atom (cards-render `wait`); with its words come, the words; neither asked nor come, nothing. Planted: the wait left out. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
function faults(plant) {
  let src = fs.readFileSync(path.join(__dirname, '..', '..', 'js', 'view.js'), 'utf8'); const out = [];
  const i = src.indexOf('const schemePart_ = '), j = src.indexOf('\n', src.indexOf("asking_('words:' + learnWire_(m))", i));
  if (i < 0 || j < 0) return ['js/view.js has no schemePart_ that reads whether its words are asked'];
  let fn = src.slice(i, j + 1); if (plant === 'nowait') fn = fn.replace("pill_('pending', { text: '\\u00a0'.repeat(9), data: { scheme: 'waiting' } })", "''");
  const run = (asked, words) => { const box = { learnSchemeOf_: () => ({ id: 'q:A|Mark scheme' }), learnSchemeAsk_: () => {}, learnWire_: m => m.id, cardPics_: () => [],
    cardParts_: () => ({ words: words ? ['w'] : [] }), asking_: () => asked, pill_: (k, o) => k + (o && o.data && o.data.scheme ? ':' + o.data.scheme : '') };
    vm.runInNewContext(fn + '\nthis.r = schemePart_({});', box); return box.r; };
  if (run(true, false) !== 'pending:waiting') out.push('a scheme whose words are asked shows nothing, not the wait');
  if (run(false, true) !== 'reading') out.push('a scheme whose words came does not show them');
  if (run(false, false) !== '') out.push('a scheme neither asked nor come shows something');
  return out;
}
module.exports = { fail: 'a Mark scheme being asked shows nothing until it comes', pass: 'a Mark scheme being asked shows the wait at once, its words once come',
  run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'the wait left out', p: 'nowait' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('scheme-waits: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b.p).length); miss.forEach(b => console.error('scheme-waits: planted break not caught: ' + b.what));
  console.log('scheme-waits: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
