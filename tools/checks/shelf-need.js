/* @family. — tools/checks/shelf-need.js A SHELF IS FETCHED WHEN THE ADDRESS CAN KEEP ONE OF ITS RECORDS (audit walk, 29 Dec: a deep Answer link
   waited for 148 KB of textbooks, all Read). tools/learn-paths.js writes counts.json `shelves`; js/learn.js learnShelfOut_ leaves out a shelf
   the address rules out, and learnShelfAsk_ fetches it once an address needs it (the screen waits meanwhile: learnComing_). On the guest's
   page: an Answer address asks the textbooks only after its first screen can be drawn; Read, then the same visit's Read address, asks them and shows a book; a tap from Answer
   to Read asks them too. Planted: every shelf ruled out, with no fetch after the first screen (Read shows no book); none ruled out (Answer asks them). because: should.now */
'use strict';
const OUT = 'const learnShelfOut_ = n => { const S = ((LEARN.counts || {}).shelves || {})[n]; return ';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const MARK = '.then(() => { LEARN.index = ix;', SEEN = MARK + ' window.__tb = [...LEARN_GOT_.keys()].some(u => /\\/textbooks\\.json/.test(u));'; /* what was asked by the time the first screen can be drawn */
  const js = t => { t = t.replace(MARK, SEEN); if (plant === 'leak') t = t.replace(/askDone_\('shelf:' \+ n\); (?=if \(!LEARN\.shelvesLeft\[n\]\))/, ''); return plant === 'all' ? t.replace(OUT, OUT + 'true || ').replace('setTimeout(() => learnShelfAsk_(true), STORE_.waitMs);', '') : plant === 'none' ? t.replace(OUT, OUT + 'false && ') : t; };
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Answer&subject=Maths', ready: () => typeof LEARN === 'object' && !!LEARN.index, timeout: 90000, js });
  try {
    await SB.settled(pg);
    const tb = () => pg.evaluate(() => [...LEARN_GOT_.keys()].some(u => /\/textbooks\.json/.test(u)));
    const answer = await pg.evaluate(() => !!window.__tb);
    await pg.evaluate(() => { location.hash = '#type=Task&category=Read&subject=Psychology&book=GCSE+Psychology'; }); await new Promise(r => setTimeout(r, 300)); await SB.settled(pg, { timeout: 30000 }).catch(() => {});
    for (let i = 0; i < 50 && !(await pg.evaluate(() => LEARN.books.some(b => LEARN_SHELF_.get(b) === 'textbooks'))); i++) await new Promise(r => setTimeout(r, 200));
    for (let i = 0; i < 50 && await pg.evaluate(() => Object.keys(LEARN.shelvesLeft || {}).length); i++) await new Promise(r => setTimeout(r, 200));
    const open = await pg.evaluate(() => [...ASKS_.on].filter(k => /^shelf:/.test(k) && !(LEARN.shelvesLeft || {})[k.slice(6)]));
    const read = await tb(), held = await pg.evaluate(() => LEARN.books.some(b => LEARN_SHELF_.get(b) === 'textbooks')), hash = await pg.evaluate(() => location.hash);
    return { answer, read, held, hash, open };
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const p = plant && plant.p, g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'all' }, { plant: 'none' }, { plant: 'leak' }])[p === 'all' ? 1 : p === 'none' ? 2 : p === 'leak' ? 3 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (g.answer) out.push('an Answer address waited for the textbooks, none of which it can keep, before its first screen');
  if (!g.read || !g.held) out.push('a Read address, after Answer, never got the textbooks (' + JSON.stringify(g) + ')');
  if (!/category=Read/.test(g.hash)) out.push('the Read address stepped back while its shelf came (' + g.hash + ')');
  /* A SHELF THAT CAME IS NO LONGER ASKED (audit, 30 Dec: every shelf stayed in ASKS_ for the visit once it had come) */
  if (g.open && g.open.length) out.push('shelves that came are still asked: ' + g.open.join(', '));
  return out;
}
module.exports = { run, fail: 'a shelf is fetched where nothing of it is kept, or not where it is', pass: 'a shelf is fetched once the address can keep one of its records',
  breaks: [{ what: 'every shelf ruled out', p: 'all' }, { what: 'none ruled out', p: 'none' }, { what: 'a shelf that came left asked', p: 'leak' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('shelf-need: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('shelf-need: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
