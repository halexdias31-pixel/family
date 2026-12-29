/* @family. — tools/checks/read-aloud-stops.js READ ALOUD SPEAKS ONLY WHILE ITS TAG IS PRESSED (Finder sweep, 26 Dec: "Read aloud never stops").
   On a question card, the browser's voice stood in for (an utterance's end comes late after a cancel, as a phone's does): Read aloud, then
   another tool of the same card, then Read aloud again and tapped off, must leave nothing speaking; Read aloud, then the card left (home),
   the same. Before, a reading outlived its tag (another tool took it), a late end let go of the next reading's tag, and a tap meant to stop it
   started it again (js/view.js cardSayHeld_). Planted: the hold after each paint emptied. because: should.now */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=Edexcel&exam=GCSE&examYear=2025&month=June&set=Paper+2+(Calculator)&paperSide=Question&question=1';
/* the other tool tapped is Draw, which takes the tag; Draw is offered only where there is something to draw on (tools/checks/draw-where.js), so here on every card */
const DRAW = 'function learnDrawable_(x) { return !!(x && (', DRAW_ON = 'function learnDrawable_(x) { return !!(x || (';
const HOLD = 'const cardSayHeld_ = () => { const s = CARD_SAYING_; if (!s) return;';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 3000,
    js: t => { t = t.replace(DRAW, DRAW_ON); return plant ? t.replace(HOLD, 'const cardSayHeld_ = () => { const s = null; if (!s) return;') : t; } });
  try {
    for (let k = 0; k < 40 && !(await pg.evaluate(() => !!document.querySelector('#s-stuff [data-do="card-tool"][data-t="read"]'))); k++) await new Promise(r => setTimeout(r, 500));
    /* the phone's voice: speaking until cancelled or read through; a cancelled utterance's end comes a moment later */
    await pg.evaluate(() => { const V = { speaking: false, cur: null, said: 0 };
      V.speak = u => { V.cur = u; V.speaking = true; V.said++; }; V.cancel = () => { const u = V.cur; V.cur = null; V.speaking = false; if (u) setTimeout(() => u.onend && u.onend(), 30); };
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: V }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
    const wait = ms => new Promise(r => setTimeout(r, ms));
    const tap = async sel => { const ok = await pg.evaluate(s => { const b = document.querySelector(s); if (!b) return false; b.click(); return true; }, sel); await wait(400); return ok; };
    const k = await pg.evaluate(() => document.querySelector('#s-stuff [data-do="card-tool"][data-t="read"]').dataset.k);
    const sel = t => '#s-stuff [data-do="card-tool"][data-t="' + t + '"][data-k="' + k + '"]';
    const other = await pg.evaluate(k => { const all = [...document.querySelectorAll('#s-stuff [data-do="card-tool"]')].filter(x => x.dataset.k === k), b = all.find(x => x.dataset.t === 'draw') || all.find(x => !/^(read|speak|share|signout|scheme)$/.test(x.dataset.t)); return b ? b.dataset.t : ''; }, k);
    const out = { k, other };
    await tap(sel('read')); out.first = await pg.evaluate(() => speechSynthesis.speaking);
    if (other) { await tap(sel(other)); out.afterOther = await pg.evaluate(() => speechSynthesis.speaking); await tap(sel('read')); await tap(sel('read')); await wait(200); out.afterOff = await pg.evaluate(() => speechSynthesis.speaking); }
    await tap(sel('read')); await tap('#s-stuff [data-do="home"]'); await wait(600); out.afterHome = await pg.evaluate(() => speechSynthesis.speaking);
    return out;
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'hold' }])[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const f = [];
  if (!g.first) f.push('Read aloud on ' + g.k + ' did not start speaking');
  if (g.other && g.afterOther) f.push('Read aloud kept speaking after ' + g.other + ' took its tag');
  if (g.other && g.afterOff) f.push('Read aloud tapped off still spoke (a late end let go of its tag)');
  if (g.afterHome) f.push('Read aloud kept speaking after its card left the screen');
  return f;
}
module.exports = { fail: 'Read aloud speaks on after its tag lets go', pass: 'Read aloud speaks only while its tag is pressed',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'the hold after each paint emptied', p: 'hold' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
}
