/* @family. — tools/checks/rec-words.js A RECORD IS MADE AGAIN ONLY WHEN ITS OWN WORDS CAME (1 Jan, local rig on a real paper: a question's
   words coming made every one of the library's records afresh, and each asked every detail again, ~0.35 s of each question tap).
   js/shell.js recOf_ keeps a record by the data and viewer (REC_V_) and by the words its own row holds (recWords_), not by every word that came.
   Proved by what is drawn: a guest opens a paper's step (its records made before any words), then taps to its question, then the next, then that question's words come again (other); the
   screen (and the record) after each is the same whether records are kept (the site) or made afresh every build (no keeping at all). Planted: a kept record
   that ignores its own words coming (the card never gets them, so the screen differs). because: should.now */
'use strict';
const F = require('../fixtures/rich-cards.js');
const LEAF_Q = /&question=1$/, PAPER = F.QUESTION_LEAF.replace(LEAF_Q, '');
const KEEP = 'if (o && o.v === v && o.w === w) return o.x;';
/* each plant's change to js/shell.js: none (the site), no keeping (the reference), keeping blind to words (the break) */
const JS = { '': null, fresh: t => t.replace(KEEP, ''), stale: t => t.replace(KEEP, 'if (o && o.v === v) return o.x;') };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), js = JS[plant];
  const pg = await SB.open({ as: 'none', at: PAPER, js: js || undefined, ready: () => document.querySelectorAll('#s-stuff [data-do="filter"]').length > 0, timeout: 90000 });
  const shots = [];
  try { await SB.settled(pg, { timeout: 60000 });
    for (const at of [F.QUESTION_LEAF, F.QUESTION_LEAF.replace(LEAF_Q, '&question=2')]) {
      await pg.evaluate(a => { location.hash = a; addrRead_(); paint(); }, at);
      await pg.waitForFunction(() => !!document.querySelector('#s-stuff .card'), null, { timeout: 30000 }).catch(() => {});
      await SB.settled(pg, { timeout: 30000 }).catch(() => {});
      shots.push(await pg.evaluate(() => { const s = document.getElementById('s-stuff'); return s ? s.innerHTML : ''; })); }
    /* AND ITS WORDS CHANGING WHILE IT IS KEPT (a data change: the words a record's row holds come again, other): the record made again with them */
    await pg.evaluate(() => { const x = (STUFF.sel || [])[0], r = x && recSrc_(x), t = r && learnWire_(r); if (t) LEARN.words[t] = Object.assign({}, LEARN.words[t], { html: '<p>Made-up words, come again</p>' }); paint(); });
    await SB.settled(pg, { timeout: 30000 }).catch(() => {});
    shots.push(await pg.evaluate(() => { const s = document.getElementById('s-stuff'), x = (STUFF.sel || [])[0], r = x && recSrc_(x), k = r && screenAll_().find(y => recSrc_(y) === r);
      return (s ? s.innerHTML : '') + '\n#record: ' + (k ? String(k.html) : 'none'); }));
    return { shots };
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const out = []; /* a plant that finds no line to change fails its page (site-browser: PLANT NOT APPLIED) */
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: 'fresh' }, { plant: plant && plant.p === 'stale' ? 'stale' : '' }], 2, 150000);
  const ref = g[0], got = g[1];
  if (!ref || ref.error) return ['the reference page (no record kept) did not open: ' + ((ref && ref.error) || '')];
  if (!got || got.error) return ['the page did not open: ' + ((got && got.error) || '')];
  if (!ref.shots.length || !/class="card/.test(ref.shots[0])) out.push('the reference page never drew the question\'s card');
  ref.shots.forEach((s, i) => { if (got.shots[i] !== s) out.push((i < 2 ? 'after tap ' + (i + 1) : 'after its words came again') + ' the screen or record differs from records made afresh (a kept record is stale)'); });
  return out;
}
module.exports = { run, fail: 'a kept record shows other than a fresh one', pass: 'kept records draw the same screen as fresh ones, tap after tap',
  breaks: [{ what: 'a kept record blind to its own words coming', p: 'stale' }] };
if (require.main === module && !process.argv.includes('--page')) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('rec-words: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('rec-words: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
}
