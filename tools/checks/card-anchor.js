/* @family. — tools/checks/card-anchor.js THE CARD UNDER THE FINGER STAYS PUT (live-check, 30 Dec: on Safari a card drawn late above the screen
   moved the rest, and a tap hit another card). js/view.js cardAnchor_ run on a made-up page: a card above grows while the page is not scrolled,
   and the page scrolls by as much so the card a third of the way down stays where it was; a scroll of the person's own is never undone.
   Measured live on WebKit at iPhone 13 width (30 Dec): taps on the wrong card 5 of 5 on Sahih al-Bukhari, 3 of 3 on a GCSE paper; with it, 0.
   Planted: no correction; the person's own scroll undone. */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) { const p = plant && plant.p, out = []; let V = read('js/view.js');
  if (p === 'none') V = V.replace('if (Math.abs(d) > 0.5) { W.scrollBy(0, d); pick(); }', 'if (false) { W.scrollBy(0, d); pick(); }');
  if (p === 'undo') V = V.replace('if (Y !== W.scrollY || (A && !A.el.isConnected)) pick(); else if (A) {', 'if (A && !A.el.isConnected) pick(); else if (A) {');
  const m = /const cardAnchor_ = [\s\S]*?\n  return tick; };\n/.exec(V); if (!m) return ['js/view.js: cardAnchor_ not found'];
  /* three cards of 300 px; the screen 900 px tall, scrolled to 600: the second card holds the third of the way down */
  const H = [300, 300, 300], W = { innerHeight: 900, scrollY: 600, scrollBy: (x, y) => { W.scrollY += y; }, requestAnimationFrame: () => {} };
  const cards = H.map((h, i) => ({ isConnected: true, getBoundingClientRect: () => { const top = H.slice(0, i).reduce((a, b) => a + b, 0) - W.scrollY + 400; return { top, bottom: top + H[i] }; } }));
  const D = { querySelectorAll: () => cards }, b = {}; vm.runInNewContext(m[0] + 'this.f = cardAnchor_;', b);
  const tick = b.f(W, D), at = i => cards[i].getBoundingClientRect().top;
  tick(); W.scrollY += 1; tick(); const t1 = at(1); /* a scroll of the person's own picks the card under the finger */ H[0] = 700; tick();
  if (Math.abs(at(1) - t1) > 1) out.push('a card above grew by 400 px and the card under the finger moved ' + Math.round(at(1) - t1) + ' px');
  const t2 = at(1); W.scrollY += 250; tick(); tick();
  if (Math.abs(at(1) - (t2 - 250)) > 1) out.push('the person scrolled 250 px and the page undid it');
  return out; }
module.exports = { run, fail: 'a card drawn late moves the card under the finger', pass: 'the card under the finger stays put as cards above are drawn',
  breaks: [{ what: 'no correction', p: 'none' }, { what: 'the person\'s own scroll undone', p: 'undo' }] };
