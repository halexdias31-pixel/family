/* @family. — tools/checks/instant.js THE SITE FEELS INSTANT (owner, 8 Dec: "the live site is unusable because it loads so slowly"; js/store.js):
   on made-up pages (tools/lib/site-browser.js, jsdom), three things a person meets:
   1. a guest's return visit is drawn from the kept payload (familyGuest) with the backend not answering at all: cached before network;
   2. a tick sent with no signal is kept in the outbox (familyOutbox), and the next open sends it, then empties it: it survives a reload;
   2b. two kept saves are sent in order, the second only once the first has answered;
   3. a save that never gets through, after its retries, is taken back and said: "Offline · retrying" (the tag tapped retries now).
   Planted: no guest copy kept; the outbox not written; a save that never gives up (never said). because: should.now */
'use strict';
const { spawnSync } = require('child_process');
const FAST_RE = /outboxTries: \d+, outboxWaitMs: \[[^\]]*\]/, FAST = t => t.replace(FAST_RE, 'outboxTries: 3, outboxWaitMs: [20, 20, 20, 20, 20, 20]');
const PLANTS = {
  undo: t => t.replace('.catch(e => { const said = e && e.said; if (o.undo) o.undo(said);', '.catch(e => { const said = e && e.said;'),
  guest: t => t.replace("const k = USER ? DATA_KEEP_ : GUEST_KEEP_;", "const k = USER ? DATA_KEEP_ : GUEST_KEEP_; if (!USER) return;"),
  outbox: t => t.replace('outboxWrite_(outboxRead_().concat(e));', ''),
  order: t => t.replace('return before.then(() => outboxSend_(Object.assign({}, x, { n: 0 })))', 'return (outboxSend_(Object.assign({}, x, { n: 0 })), before).then(() => {})'),
  said: t => t.replace('if (n >= OUTBOX_TRIES) { delete OUTBOX.live[e.id];', 'if (n >= 1e9) { delete OUTBOX.live[e.id];'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = [], P = PLANTS[plant] || (t => t), js = t => P(FAST(t));
  const text = pg => pg.evaluate(() => document.body.textContent.replace(/\s+/g, ' '));
  /* 1. a guest, then a guest again with the backend stalled */
  const g = await SB.open({ as: 'none', js, ready: () => window.PAYLOAD_IN === true, timeout: 60000 });
  const kept = await g.evaluate(() => localStorage.getItem('familyGuest')); await g.close();
  if (!kept) out.push('guest: no payload kept for the next visit');
  else {
    const s = await SB.open({ as: 'none', js, stall: true, seed: { familyGuest: kept }, ready: false, settle: 0 });
    await s.waitForFunction(() => !!window.PAYLOAD_KEPT && Object.keys(DATA || {}).length > 0, null, { timeout: 20000 }).catch(() => {});
    const got = await s.evaluate(() => ({ keys: Object.keys(DATA || {}).length, kept: !!window.PAYLOAD_KEPT }));
    if (!got.keys || !got.kept) out.push('guest: with the backend stalled, the kept payload was not drawn at once: ' + JSON.stringify(got));
    await s.close();
  }
  /* 2. a tick with no signal, then a new open with the signal back */
  const tick = pg => pg.evaluate(() => { asked_(() => done_('t:instant', 'Instant', '1', 'right', { again: () => {} })); });
  const a = await SB.open({ as: 'child', js, ready: () => window.PAYLOAD_IN === true, timeout: 60000, settle: 300,
    hold: q => ((q.action === 'task' && q.what + ':' + q.door === 'attempt:save') ? new Promise(() => {}) : null) });
  await tick(a); await a.waitForFunction(() => /t:instant/.test(localStorage.getItem('familyOutbox') || ''), null, { timeout: 20000 }).catch(() => {}); /* written, not slept for */
  const box = await a.evaluate(() => localStorage.getItem('familyOutbox')); await a.close();
  if (!box || box.indexOf('t:instant') === -1) out.push('outbox: a tick with no answer was not kept for the next open');
  else {
    const sent = [];
    const b = await SB.open({ as: 'child', js, seed: { familyOutbox: box }, ready: () => window.PAYLOAD_IN === true, timeout: 60000, settle: 800,
      answer: q => ((q.action === 'task' && q.what + ':' + q.door === 'attempt:save') ? (sent.push(q), { success: true, saved: 1 }) : null) });
    await b.waitForFunction(() => !localStorage.getItem('familyOutbox'), null, { timeout: 20000 }).catch(() => {}); /* emptied, waited for, not 0.8 s */
    const left = await b.evaluate(() => localStorage.getItem('familyOutbox')); await b.close();
    if (!sent.some(q => JSON.stringify(q).indexOf('t:instant') !== -1)) out.push('outbox: the next open did not send the kept tick');
    if (left) out.push('outbox: sent, yet still kept: ' + left.slice(0, 120));
    /* 2b. two kept saves go out in the order they were made: the second only once the first has answered (29 Dec) */
    const two = JSON.parse(box), e2 = JSON.parse(JSON.stringify(two[0]).split('t:instant').join('t:second')); e2.id = two[0].id + 'b'; two.push(e2);
    const order = []; let free = null; const first = new Promise(r => { free = r; });
    const o2 = await SB.open({ as: 'child', js, seed: { familyOutbox: JSON.stringify(two) }, ready: () => window.PAYLOAD_IN === true, timeout: 60000, settle: 300,
      answer: q => { const t = JSON.stringify(q); if (q.action === 'task' && q.what + ':' + q.door === 'attempt:save') { order.push(t.indexOf('t:second') !== -1 ? 'second' : 'first'); return { success: true, saved: 1 }; } return null; },
      hold: q => (q.action === 'task' && q.what + ':' + q.door === 'attempt:save' && JSON.stringify(q).indexOf('t:instant') !== -1 ? first : null) });
    await o2.waitForFunction(() => true, null, { timeout: 1000 }).catch(() => {}); await new Promise(r => setTimeout(r, 400));
    const early = order.slice(); free();
    await o2.waitForFunction(() => !localStorage.getItem('familyOutbox'), null, { timeout: 20000 }).catch(() => {}); await o2.close();
    if (early.indexOf('second') !== -1) out.push('outbox: the second kept save was sent before the first had answered (' + early.join(', ') + ')');
    if (order.join() !== 'first,second') out.push('outbox: two kept saves were sent as ' + JSON.stringify(order) + ', not first then second');
  }
  /* 3. a save that never gets through */
  const c = await SB.open({ as: 'child', js, ready: () => window.PAYLOAD_IN === true, timeout: 60000, settle: 300,
    fail: q => (q.action === 'task' && q.what + ':' + q.door === 'attempt:save') });
  await c.evaluate(() => { asked_(() => done_('t:instant', 'Instant', '1', 'right', { again: () => {}, undo: () => { window.__undone = 1; } })); }); /* the tick with its undo, as every tap's save has */ /* waited for, not slept: a loaded runner took longer than a fixed 1.2 s (CI, 9 Dec); the same pill is required */
  await c.waitForFunction(() => { const b = document.querySelector('[data-do="retry"]'); return !!b && /No connection/.test(b.textContent || b.getAttribute('aria-label') || ''); }, null, { timeout: 20000 }).catch(() => {});
  const said = await c.evaluate(() => { const b = document.querySelector('[data-do="retry"]'); return b ? b.textContent.trim() || b.getAttribute('aria-label') || '' : ''; });
  const stillDone = await c.evaluate(() => !window.__undone); await c.close(); /* A SAVE THAT FINALLY FAILS IS UNDONE ON SCREEN (owner, 13 Dec) */
  if (stillDone) out.push('failed save: the tick is still shown as done after the save failed (not undone)');
  if (said.indexOf('Offline') === -1) out.push('failed save: after its retries, not said with a pill to retry: ' + JSON.stringify(said));
  SB.closeAll && SB.closeAll(); return out;
}
function faults(plant) {
  { const m = require('./sign-states.js').swapMissing_(FAST_RE); if (m.length) return m; }
  const r = require('../lib/pages-at-once.js').page(__filename, { plant: plant ? plant.p : '' }, [{ plant: '' }].concat(module.exports.breaks.map(b => ({ plant: b.p })))); /* every page at once */
  try { return JSON.parse(r.stdout); } catch (e) { return ['the page did not open: ' + String(r.stderr || r.stdout).split('\n').filter(l => l.length < 400).join('\n').slice(-900)]; /* the stack, not the bundle's one long line */ }
}
module.exports = {
  fail: 'the site waits on the backend', pass: 'a kept payload drawn before the network; the outbox survives a reload; a failed save is undone and said',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'no guest copy kept', p: 'guest' }, { what: 'the outbox not written', p: 'outbox' }, { what: 'a save that never gives up', p: 'said' }, { what: 'a failed save left on screen', p: 'undo' }, { what: 'kept saves sent all at once', p: 'order' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('instant: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('instant: a planted break was not caught: ' + b.what));
  console.log('instant: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
