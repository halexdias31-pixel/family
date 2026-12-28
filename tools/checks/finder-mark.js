/* @family. — tools/checks/finder-mark.js YOUR MARK, A FILTER THAT APPLIES AT ONCE (owner, 22 Dec; owner.json "Your mark"): every question
   that can be answered has a value of the `yourMark` detail, Unanswered before any try; with Unanswered chosen in the Finder, a question the
   viewer answers leaves the view at the very next paint, and a question answered with no mark chosen puts no Your mark step over the cards. On the guest's page.
   Planted: an untried card has no value (the Unanswered choice holds nothing); what the cards answer kept past an answer (stale); the step
   asked afresh after an answer.
   because: should.now+should.true */
'use strict';
const AT = '#type=Task&category=Answer&subject=Maths&madeBy=%40family&keyStage=KS2&_guest=1'; /* then a set of several questions, drawn whole */
/* THE PAGE IS TIME-BOXED (a broken mark can leave it busy for ever): an unplanted run takes ~10 s; a page not done in PAGE_MS is a fault. */
const PAGE_MS = 40000;
const PLANTS = { none: t => t.replace("w: !tr ? 'mark-unanswered' :", "w: !tr ? 'mark-none' :"), /* an untried card says another value: Unanswered holds none */
  stale: t => t.replace('tr = t && LEARN.tried[t];', 'tr = t && (window.TR0_ = window.TR0_ || Object.assign({}, LEARN.tried))[t];'), /* the mark read from the answers as first seen, never again */
  asked: t => t.replace('&& (!f.attempt || attemptAsked_(f, v.length))', '') }; /* the Your mark step put over the cards the moment one is answered */
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: AT, ready: () => typeof DATA !== 'undefined' && !!document.querySelector('#s-stuff [data-do]'), timeout: 60000, js: plant ? PLANTS[plant] : undefined });
  await SB.settled(pg);
  await pg.evaluate(() => learnLoad_()); await pg.waitForFunction(() => !!LEARN.index && STORE.flying === 0, null, { timeout: 60000 });
  /* a set of at least three questions that can be answered (one answered, others still Unanswered keep the step's value in view) */
  await pg.evaluate(() => { const S = detailDef_('set'), n = {}; kept_(stuffTasksBuild_()).forEach(x => { if (cardScore_(x).of) detailOwn_(S, x).forEach(v => { n[v] = (n[v] || 0) + 1; }); });
    const v = Object.keys(n).find(k => n[k] >= 3); if (v) pathGo_({ t: 'add', detail: 'set', value: v }); });
  await SB.settled(pg);
  /* every step left answered Does not matter, so the cards are drawn; one answered there: the cards stay (no Your mark step put over them) */
  const drawn = async () => { for (let i = 0; i < 8 && await pg.evaluate(() => !document.querySelector('#s-stuff textarea[data-k]') && !!document.querySelector('#s-stuff [data-do="filter"][data-any]')); i++) {
    await pg.evaluate(() => document.querySelector('#s-stuff [data-do="filter"][data-any]').click()); await SB.settled(pg); } };
  await drawn();
  const stay = await pg.evaluate(() => { const ks = [...document.querySelectorAll('#s-stuff textarea[data-k]')].map(b => b.dataset.k), k = ks[ks.length - 1]; if (!k) return false;
    LEARN.tried[k] = { typed: 'x', ink: '', given: 'x', ok: false, at: 1 }; paint(); return !!document.querySelector('#s-stuff textarea[data-k]'); });
  const un = await pg.evaluate(() => { const v = sayRaw_({ w: 'mark-unanswered' }); pathGo_({ t: 'add', detail: 'yourMark', value: v }); return v; });
  await SB.settled(pg);
  await drawn();
  const shown = () => [...new Set([...document.querySelectorAll('#s-stuff textarea[data-k], #s-stuff [data-do="answer"][data-k]')].map(b => b.dataset.k))]; /* a card's answer place */
  const before = await pg.evaluate(shown);
  const k = before[0];
  if (!k) { SB.closeAll && SB.closeAll(); return { un, stay, before: 0 }; }
  /* answered as the answer tap answers (shell.js DO_.answer): the try kept, then one paint */
  const mark = await pg.evaluate(k => { LEARN.tried[k] = { typed: 'x', ink: '', given: 'x', ok: false, at: 1 }; paint();
    const x = stuffTasksBuild_().find(r => learnKeyOf_(r) === k); return x ? cardScore_(x).mark : ''; }, k);
  const after = await pg.evaluate(shown);
  SB.closeAll && SB.closeAll();
  return { un, stay, before: before.length, gone: after.indexOf(k) === -1, mark };
}
/* EVERY PAGE AT ONCE (CI, 28 Dec: one page after another ran shards out of their 6 minutes): the clean page and each planted one asked for
   together on the first call (SB.pages, side by side, each kept, each still time-boxed at PAGE_MS). */
function faults(plant) {
  const K = [''].concat(module.exports.breaks.map(b => b.kind)), s = require('../lib/site-browser.js').pages(__filename, K.map(p => ({ plant: p })), 3, PAGE_MS)[K.indexOf(plant && plant.kind || '')];
  if (!s || s.error) return ['the page did not open or finish: ' + String(s && s.error).slice(0, 300)];
  const out = [];
  if (!s.stay) out.push('a question answered among the cards put a step over them (Your mark is asked only where it split the view when the path was reached)');
  if (!s.before) out.push('with Your mark › ' + s.un + ' chosen, no question that can be answered is in view (an untried question has no Unanswered value)');
  else { if (!s.gone) out.push('a question answered with Your mark › ' + s.un + ' chosen stays in view (the filter does not apply at once)');
    if (!s.mark || s.mark === s.un) out.push('the answered question\'s mark still reads "' + s.mark + '"'); }
  return out;
}
module.exports = { fail: 'Your mark has no Unanswered value, or an answered question stays under it', pass: 'Your mark: Unanswered on every untried question; an answered one leaves that view at once',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'an untried question has no Unanswered value', kind: 'none' }, { what: 'what the cards answer kept past an answer', kind: 'stale' }, { what: 'the Your mark step put over the cards after an answer', kind: 'asked' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('finder-mark: ' + x)); console.log('finder-mark: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
