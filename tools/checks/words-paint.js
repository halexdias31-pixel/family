/* @family. — tools/checks/words-paint.js ONE PAINT WHEN THE LAST WORDS ARE IN (audit walk, 29 Dec: Read › Religious Studies › Aquinas, Summa
   Theologiae I part 1, hundreds of word files each painting the whole screen, 94 paints in 6 s, and the phone's page froze and crashed).
   js/learn.js learnWords_ hands each file's words to learnWordsPaint_, which paints only once no words are still asked (a straggler at most
   its wait later). Run on a made-up queue. Planted: a paint for every file again; the straggler's paint never set; words not on screen (a mark scheme) holding it again (1 Jan). because: should.still */
'use strict';
const vm = require('vm');
/* WORDS COMING IN GO THROUGH IT: the guest's home, then a question's leaf (its words asked and coming in), counts learnWordsPaint_'s calls.
   Planted (each): the words painting at once again. */
async function page(plant) {
  const SB = require('../lib/site-browser.js'), F = require('../fixtures/rich-cards.js');
  const pg = await SB.open({ as: 'none', at: '', js: plant === 'each' ? (t => t.replace('else LEARN.again.add(t); }); learnWordsPaint_(); };', 'else LEARN.again.add(t); }); paint(); };')) : undefined });
  try { await pg.evaluate(at => { window.__wp = 0; const f = window.learnWordsPaint_; window.learnWordsPaint_ = () => { window.__wp++; return f(); }; location.hash = at; addrRead_(); paint(); }, F.QUESTION_LEAF);
    await pg.waitForFunction(() => !!document.querySelector('#s-stuff .card .ans-box'), null, { timeout: 90000 }).catch(() => {});
    return await pg.evaluate(() => ({ n: window.__wp })); } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let L = read('js/learn.js');
  if (p !== 'stuck') { const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'each' }])[p === 'each' ? 1 : 0];
    if (!g || g.error) out.push('the page did not open: ' + ((g && g.error) || '')); else if (!g.n) out.push('words coming in on a question\'s page never go through learnWordsPaint_ (a paint once a file)'); }
  if (p === 'stuck') L = L.replace('learnWordsPaint_.t = setTimeout(paint, STORE_.waitMs); return;', 'return;');
  const i = L.indexOf('function learnWordsPaint_('), j = L.indexOf('\n  paint(); }', i); if (i < 0 || j < 0) return out.concat('js/learn.js: learnWordsPaint_ not found');
  if (p === 'held') L = L.replace(" && seen.has(String(k).slice(6))", '');
  const box = { n: 0, timers: [], ASKS_: { on: new Set() }, STORE_: { waitMs: 1 }, STUFF: { sel: [{ w: 'a' }, { w: 'b' }] }, learnWire_: x => x.w };
  vm.runInNewContext('var paint = () => { n++; }; var setTimeout = (f, ms) => { timers.push(f); return timers.length; }; var clearTimeout = k => { if (k) timers[k - 1] = null; };\n' + L.slice(i, L.indexOf('\n', j + 1) + 1) + 'this.f = learnWordsPaint_;', box);
  box.ASKS_.on.add('words:a'); box.ASKS_.on.add('words:b'); box.ASKS_.on.add('slice:3');
  for (let k = 0; k < 50; k++) box.f();
  if (box.n) out.push('words still being asked painted the screen ' + box.n + ' times');
  if (!box.timers.some(Boolean)) out.push('words still being asked leave no paint for a straggler: the screen could wait for ever');
  box.ASKS_.on.delete('words:a'); box.ASKS_.on.delete('words:b'); box.f();
  if (box.n !== 1) out.push('the last words in did not paint the screen once (' + box.n + ')');
  /* WORDS NOT ON SCREEN HOLD NOTHING (1 Jan, rig: a question's mark scheme words, asked with it, held every question tap ~0.5 s): the card's own
     words in and only its scheme's still asked, the screen paints at once. Planted: any words asked hold it again. */
  box.n = 0; box.timers.length = 0; box.ASKS_.on.add('words:scheme'); box.f();
  if (box.n !== 1 || box.timers.some(Boolean)) out.push('words asked for a card not on screen (its mark scheme) held the screen\'s paint');
  if (!L.includes('seen.has(')) out.push('js/learn.js learnWordsPaint_ no longer asks whether the words still coming are on screen');
  return out;
}
module.exports = { run, fail: 'words coming in paint the screen once a file', pass: 'words coming in paint the screen once, when the last is in',
  breaks: [{ what: 'a paint for every file', p: 'each' }, { what: 'no paint for a straggler', p: 'stuck' }, { what: 'words not on screen hold it', p: 'held' }] };
if (require.main === module && !process.argv.includes('--page')) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('words-paint: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('words-paint: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
}
