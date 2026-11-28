#!/usr/bin/env node
/* @family. — tools/static-keypad.js THE STILL-PAGE CHECK (rule 1.75, owner 28 Nov, static-1: "least dynamic wins"). On a real question card with a
   typed answer, drawn by the site's own maker (findCard) on a phone (390px) and an iPad (820px), each thing a child would notice:
   (a) A TOUCH ON THE ANSWER BOX DOES NOT TYPE OR DRAW: a tap on the box brings no keypad, leaves the answer as it was, and stores no ink;
   (b) THE TYPE BUTTON OPENS TYPING: a tap on it brings the keypad up on that box, and a key typed lands in it;
   (c) THE PAGE NEVER MOVES FOR THE KEYPAD: with the box low on the screen (where the pad would cover it), the page's scroll position is
       identical before and after the pad opens, a key is typed, and the pad closes (done); and the pad does not cover the box.
   --prove (each run): the page broken twice -- a tap on the box opening typing, and the pad scrolling the box into view as it opens --
   and fails unless (a) and (c) catch each. Fails the build. Run by tools/build.js after keypad-taps. */
'use strict';
const { main } = require('./lib/gen.js');
const SB = require('./lib/site-browser.js');

/* THE CARD: the first question in the page whose card has a typed answer box, put low on the screen */
async function setup(pg) {
  return pg.evaluate(() => {
    let host = document.getElementById('static-kp');
    if (host) host.remove();
    const x = stuffItemsAll_().filter(isQ_).find(x => { try { return /\bkp-in\b/.test(findCard(x)); } catch (e) { return false; } });
    if (!x) return { none: 'no question card with a typed box in the page' };
    host = document.createElement('div'); host.id = 'static-kp';
    (document.querySelector('#s-' + AT + ' .page.on') || document.body).prepend(host);
    /* A SCREEN OF ROOM ABOVE THE CARD, so the page can put it at the screen's foot */
    host.innerHTML = '<div style="height:' + innerHeight + 'px"></div>' + findCard(x);
    const f = host.querySelector('.kp-field');
    if (!f) return { none: 'the card drew no answer box' };
    if (!f.querySelector('.kp-type')) return { bad: 'the answer box has no Type button' };
    /* THE BOX LOW ON THE SCREEN: its foot 40px over the screen's foot, where the pad would sit */
    const r = f.getBoundingClientRect();
    window.scrollBy(0, Math.round(r.bottom - (innerHeight - 40)));
    if (Math.abs(f.getBoundingClientRect().bottom - (innerHeight - 40)) > 2) return { none: 'the card could not be put at the screen\'s foot' };
    return { id: String((x.row && x.row.row_id) || ''), y: scrollY };
  });
}
const state = pg => pg.evaluate(() => {
  const f = document.querySelector('#static-kp .kp-field'), inp = f.querySelector('.kp-in'), pad = document.getElementById('kp');
  const ink = document.querySelectorAll('#static-kp [data-live], #static-kp .qpad-ink path').length;
  const up = !!(pad && !pad.hidden), b = f.getBoundingClientRect(), p = up ? pad.getBoundingClientRect() : null;
  return { y: scrollY, up, on: KP_AT === inp, v: inp.value, ink, covered: !!(p && b.bottom > p.top && b.top < p.bottom) };
});
const centre = (pg, sel) => pg.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
async function tapAt(pg, sel) { const c = await centre(pg, sel); await pg.touchscreen.tap(c.x, c.y); await pg.waitForTimeout(250); }

async function trial(pg, name) {
  const bad = [];
  const o = await setup(pg);
  if (o.none) throw new Error('static-keypad: ' + o.none);
  if (o.bad) return [name + ': ' + o.bad];
  await pg.waitForTimeout(200);
  /* (a) the box touched: on its drawing, away from the Type button */
  const s0 = await state(pg);
  const c = await pg.evaluate(() => { const r = document.querySelector('#static-kp .kp-show').getBoundingClientRect(); return { x: r.left + 12, y: r.top + r.height / 2 }; });
  await pg.touchscreen.tap(c.x, c.y); await pg.waitForTimeout(250);
  const s1 = await state(pg);
  if (s1.up || s1.on) bad.push(name + ': a touch on the answer box opened typing');
  if (s1.v !== s0.v) bad.push(name + ': a touch on the answer box changed the answer');
  if (s1.ink !== s0.ink) bad.push(name + ': a touch on the answer box drew ink');
  if (s1.up) { await pg.evaluate(() => { const i = document.querySelector('#static-kp .kp-in'); i.blur(); kpClose_(); }); await pg.waitForTimeout(150); }
  /* (b), (c) Type: the pad up on the box, the page where it was */
  const y0 = (await state(pg)).y;
  await tapAt(pg, '#static-kp .kp-type');
  const s2 = await state(pg);
  if (!s2.up || !s2.on) bad.push(name + ': Type did not open typing on the box');
  if (s2.y !== y0) bad.push(name + ': the page moved ' + (s2.y - y0) + 'px as the keypad opened');
  if (s2.covered) bad.push(name + ': the keypad covers the box it types into');
  if (s2.up) {
    const key = await pg.evaluate(() => { const k = [...document.querySelectorAll('#kp .kp-key:not(.kp-off)')].find(k => /^[0-9a-z]$/.test(k.getAttribute('data-v') || '')); if (!k) return null; k.setAttribute('data-static-kp', ''); return k.getAttribute('data-v'); });
    if (key) {
      await tapAt(pg, '[data-static-kp]');
      const s3 = await state(pg);
      if (s3.v.indexOf(key) < 0) bad.push(name + ': the key typed (' + key + ') did not land in the box');
      if (s3.y !== y0) bad.push(name + ': the page moved ' + (s3.y - y0) + 'px as a key was typed');
    } else bad.push(name + ': no letter or number key on the pad');
    await tapAt(pg, '#kp .kp-key[data-v="!done"]');
    const s4 = await state(pg);
    if (s4.up) bad.push(name + ': done did not close the keypad');
    if (s4.y !== y0) bad.push(name + ': the page moved ' + (s4.y - y0) + 'px as the keypad closed');
  }
  return bad;
}

async function run() {
  const bad = [], sizes = [['390px phone', { width: 390, height: 664 }], ['iPad', { width: 820, height: 1180 }]];
  let id = '';
  const pg = await SB.open({ as: 'child', show: 'all', ready: () => typeof stuffItemsAll_ === 'function' && stuffItemsAll_().some(isQ_) });
  try {
    await pg.addStyleTag({ content: '#banner{display:none!important}' });
    for (const [name, vp] of sizes) {
      await pg.setViewportSize(vp);
      await pg.waitForTimeout(300);
      (await trial(pg, name)).forEach(b => bad.push(b));
      id = (await pg.evaluate(() => { const c = document.querySelector('#static-kp [data-k]'); return c ? c.getAttribute('data-k') : ''; })) || id;
    }
    /* THE BREAKS: a tap on the box types again; the pad scrolls a low box into view again. Each must be caught. */
    await pg.setViewportSize(sizes[0][1]);
    /* the scroll first, alone: the old lift, a low box scrolled up over the pad as it opens */
    await pg.evaluate(() => {
      kpInView_ = (inp, pad) => { const r = inp.closest('.kp-field').getBoundingClientRect(), room = pad.getBoundingClientRect().top; if (r.bottom > room - 8) window.scrollBy(0, Math.round(r.bottom - room + 40)); };
    });
    const broke = await trial(pg, 'broken');
    /* then the tap: a touch on the box (the sheet under it) opening typing, as the sheet's tap did */
    await pg.evaluate(() => {
      document.addEventListener('click', e => { const h = e.target.closest && e.target.closest('#static-kp'); if (h && !e.target.closest('.kp-type')) kpTake_(h.querySelector('.kp-in')); }, true);
    });
    (await trial(pg, 'broken')).forEach(b => broke.push(b));
    const tapCaught = broke.some(b => /touch on the answer box opened typing/.test(b));
    const scrollCaught = broke.some(b => /page moved .* opened/.test(b));
    console.log('  --prove ' + (tapCaught ? 'caught' : 'MISSED') + ': a tap on the box opening typing');
    console.log('  --prove ' + (scrollCaught ? 'caught' : 'MISSED') + ': the keypad scrolling the box into view');
    if (!tapCaught) bad.push('--prove: a box that types when touched was not caught');
    if (!scrollCaught) bad.push('--prove: a keypad that scrolls the page was not caught');
  } finally { await pg.close(); }
  console.log('static-keypad: on a phone and an iPad, a question card (' + id + '): a touch on the box neither types nor draws, Type opens typing, and the page does not move as the keypad opens, types or closes');
  bad.forEach(b => console.log('  ' + b));
  await SB.done();
  if (bad.length) throw new Error('static-keypad: ' + bad.length + ' problem(s)');
}
module.exports = { run };
main(module, run);
