/* @family. — tools/checks/words-paint.js ONE PAINT WHEN THE LAST WORDS ARE IN (audit walk, 29 Dec: Read › Religious Studies › Aquinas, Summa
   Theologiae I part 1, hundreds of word files each painting the whole screen, 94 paints in 6 s, and the phone's page froze and crashed).
   js/learn.js learnWords_ hands each file's words to learnWordsPaint_, which paints only once no words are still asked (a straggler at most
   its wait later). Run on a made-up queue. Planted: a paint for every file again; the straggler's paint never set. because: should.still */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let L = read('js/learn.js');
  if (p === 'each') L = L.replace('else LEARN.again.add(t); }); learnWordsPaint_(); };', 'else LEARN.again.add(t); }); paint(); };');
  if (p === 'stuck') L = L.replace('learnWordsPaint_.t = setTimeout(paint, learnWordsPaint_.wait); return;', 'return;');
  if (!/else LEARN\.again\.add\(t\); \}\); learnWordsPaint_\(\); \};/.test(L)) out.push('js/learn.js: words coming in paint the screen once a file (learnWords_ `got` does not go through learnWordsPaint_)');
  const i = L.indexOf('function learnWordsPaint_('), j = L.indexOf('learnWordsPaint_.wait = ', i); if (i < 0 || j < 0) return out.concat('js/learn.js: learnWordsPaint_ not found');
  const box = { n: 0, timers: [], ASKS_: { on: new Set() } };
  vm.runInNewContext('var paint = () => { n++; }; var setTimeout = (f, ms) => { timers.push(f); return timers.length; }; var clearTimeout = k => { if (k) timers[k - 1] = null; };\n' + L.slice(i, L.indexOf('\n', j) + 1) + 'this.f = learnWordsPaint_;', box);
  box.ASKS_.on.add('words:a'); box.ASKS_.on.add('words:b'); box.ASKS_.on.add('slice:3');
  for (let k = 0; k < 50; k++) box.f();
  if (box.n) out.push('words still being asked painted the screen ' + box.n + ' times');
  if (!box.timers.some(Boolean)) out.push('words still being asked leave no paint for a straggler: the screen could wait for ever');
  box.ASKS_.on.delete('words:a'); box.ASKS_.on.delete('words:b'); box.f();
  if (box.n !== 1) out.push('the last words in did not paint the screen once (' + box.n + ')');
  return out;
}
module.exports = { run, fail: 'words coming in paint the screen once a file', pass: 'words coming in paint the screen once, when the last is in',
  breaks: [{ what: 'a paint for every file', p: 'each' }, { what: 'no paint for a straggler', p: 'stuck' }] };
if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('words-paint: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('words-paint: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
