#!/usr/bin/env node
/* @family. — tools/pad-hold.js THE LOOK-OR-DRAW CHECK (rule 1.75, owner 28 Nov: one rule for a finger and a pencil). On a drawn
   question's pad, opened as a child sees it with the Pen picked, for pointerType touch AND pen:
   (a) a STILL touch, held and lifted, shows the loupe and stores no stroke and leaves no ink on the screen;
   (b) a touch that MOVES AT ONCE draws (one stroke stored);
   (c) a QUICK still tap (lifted inside the hold time) stores one dot, as the dot mode placed it (357);
   (d) a touch held STILL past the hold time, then moved, never draws (the loupe follows; nothing stored).
   Each run (and --prove) also breaks the rule in the page -- every contact inks at once -- and fails unless (a) and (c) catch it.
   Fails the build. Run by tools/build.js after `one-canvas`. */
'use strict';
const { main } = require('./lib/gen.js');
const SB = require('./lib/site-browser.js');
const SD = require('./lib/site-data.js');
const DK = require('./lib/draw-key.js');

/* ONE DRAWN QUESTION: the first active one with a key in the one form. */
function pick() {
  const W = SD.privateQuestions(), st = (SD.json('data/question-status.json') || {}).status || {};
  return Object.keys(W).filter(id => W[id].draw_answer && st[id] === 'ok' && DK.isOne(W[id].draw_answer)).sort()[0];
}

async function openPad(pg, id) {
  const o = await pg.evaluate(id => {
    const x = stuffItemsAll_().filter(isQ_).find(x => String((x.row && x.row.row_id) || '') === id);
    if (!x) return { none: 'not in the page' };
    let host = document.getElementById('pad-hold');
    if (!host) { host = document.createElement('div'); host.id = 'pad-hold'; (document.querySelector('#s-' + AT + ' .page.on') || document.body).prepend(host); }
    host.innerHTML = findCard(x);
    return {};
  }, id);
  if (o.none) return o;
  await pg.locator('#pad-hold [data-do="qt-pen"][data-tool="pen"]').first().click({ timeout: 5000 });
  await pg.waitForTimeout(150);
  await pg.locator('#pad-hold .qpad-ink').first().scrollIntoViewIfNeeded();
  return {};
}

/* ONE CONTACT, as the platform sends it: down, `hold` ms still, then `moves` 4px steps 16ms apart, then up -- real time, so the
   page's own timeStamps are what a finger gives. Returns strokes stored, ink left on screen, and whether the loupe was seen. */
async function contact(pg, type, id, hold, moves) {
  return pg.evaluate(async a => {
    const ink = document.querySelector('#pad-hold .qpad-ink'), pad = ink.closest('.qpad'), k = pad.getAttribute('data-k');
    const r = ink.getBoundingClientRect(), x0 = r.left + r.width * 0.3, y0 = r.top + r.height * 0.5;
    const before = padRead_(k).length;
    const ev = (t, x, y) => ink.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true, pointerId: a.id, pointerType: a.type,
      isPrimary: true, clientX: x, clientY: y, width: a.type === 'touch' ? 20 : 1, height: a.type === 'touch' ? 20 : 1, pressure: 0.5 }));
    const wait = ms => new Promise(f => setTimeout(f, ms));
    const frame = () => new Promise(f => requestAnimationFrame(() => f()));
    let loupe = false;
    const look = () => { const l = document.querySelector('body > .pad-loupe.on'); if (l) loupe = true; };
    ev('pointerdown', x0, y0);
    await frame(); await frame(); look();
    if (a.hold) { await wait(a.hold); look(); }
    let x = x0;
    for (let i = 0; i < a.moves; i++) { x += 4; ev('pointermove', x, y0 + (i % 2)); await wait(16); }
    await frame(); look();
    const live = ink.querySelectorAll('[data-live]').length;
    ev('pointerup', x, y0);
    await frame();
    const after = padRead_(k).length;
    return { stored: after - before, live, loupe };
  }, { type, id, hold, moves });
}

async function trials(pg) {
  const bad = [];
  let n = 100;
  for (const type of ['touch', 'pen']) {
    const still = await contact(pg, type, ++n, 400, 0);
    if (still.stored) bad.push(type + ': a still touch stored a stroke');
    if (still.live) bad.push(type + ': a still touch left ink on the screen');
    if (!still.loupe) bad.push(type + ': a still touch did not show the loupe');
    const tap = await contact(pg, type, ++n, 0, 0);
    if (tap.stored !== 1) bad.push(type + ': a quick still tap stored ' + tap.stored + ' strokes, not 1 dot');
    const go = await contact(pg, type, ++n, 0, 12);
    if (go.stored !== 1) bad.push(type + ': a touch that moved at once stored ' + go.stored + ' strokes, not 1');
    const later = await contact(pg, type, ++n, 400, 12);
    if (later.stored) bad.push(type + ': a still-then-moved touch stored a stroke');
    if (later.live) bad.push(type + ': a still-then-moved touch drew ink while it moved');
    if (!later.loupe) bad.push(type + ': a still-then-moved touch did not show the loupe');
  }
  return bad;
}

async function run() {
  const id = pick();
  if (!id) throw new Error('pad-hold: no drawn question to open');
  const bad = [];
  const pg = await SB.open({ as: 'child', show: 'all', ready: () => typeof stuffItemsAll_ === 'function' && stuffItemsAll_().some(isQ_) });
  try {
    await pg.setViewportSize({ width: 820, height: 1180 });
    await pg.addStyleTag({ content: '#banner{display:none!important}' });
    const o = await openPad(pg, id);
    if (o.none) throw new Error('pad-hold: ' + id + ' ' + o.none);
    (await trials(pg)).forEach(b => bad.push(b));
    /* THE BREAK: every contact inks at once, as before the rule. */
    await pg.evaluate(() => { padGate_ = () => 'ink'; });
    const broke = await trials(pg);
    const caught = broke.some(b => /still touch stored/.test(b)) && broke.some(b => /still-then-moved touch stored/.test(b));
    console.log('  --prove ' + (caught ? 'caught' : 'MISSED') + ': every contact inking at once');
    if (!caught) bad.push('--prove: a pad that inks every contact at once was not caught');
  } finally { await pg.close(); }
  console.log('pad-hold: on ' + id + ', touch and pen: a quick tap one dot, a held still touch the loupe and no ink, a touch moved at once a stroke, a still-then-moved touch no ink');
  bad.forEach(b => console.log('  ' + b));
  await SB.done();
  if (bad.length) throw new Error('pad-hold: ' + bad.length + ' problem(s)');
}
module.exports = { run };
main(module, run);
