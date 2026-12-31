/* @family. — tools/checks/card-tap.js THE WALK TAPS A CARD'S OWN CONTROL (walk-signed, 30 Dec: every card read "dead tap" as the walk clicked the
   card's body). tools/lib/card-tap.js run on a made-up card: it picks the first control that is not Share, Send, Sign out or a link (its own tab); a card with none is
   no tap; and tools/walk-signed.js uses it, never a click on the card itself. */
'use strict';
const { JSDOM } = require('jsdom');
const CT = require('../lib/card-tap.js');
function faults(read, plant) { const out = [];
  const html = '<div id="s-stuff"><article class="card"><p>words</p><button data-do="card-tool" data-t="share"></button><a data-do="link" href="https://example.com/" target="_blank">Link</a><a data-do="open-card" data-k="t:1">Title</a></article><article class="card"><p>none</p></article></div>';
  const w = new JSDOM(html).window, fn = plant === 'body' ? '(i) => { const c = document.querySelectorAll("#s-stuff article.card")[i]; return c ? "card" : null; }' : CT.cardTap.toString();
  const pick = new w.Function('i', 'skip', 'return (' + fn + ')(i, skip)'); const doc = w.document;
  const a = (() => { const g = global.document; global.document = doc; try { return [pick(0, CT.SKIP), pick(1, CT.SKIP)]; } finally { global.document = g; } })();
  if (a[0] !== 'open-card') out.push('the walk taps "' + a[0] + '" on a card, not its own open control');
  if (a[1] !== null) out.push('a card with no control is tapped');
  const src = plant === 'walk' ? read('tools/walk-signed.js').replace("CT.cardTap.toString()", "'() => (document.querySelector(\"#s-stuff article\").click(), \"card\")'") : read('tools/walk-signed.js');
  if (!/CT\.cardTap\.toString\(\)/.test(src)) out.push('tools/walk-signed.js taps cards by other means than tools/lib/card-tap.js');
  return out; }
module.exports = { fail: 'the signed-in walk taps a card\'s body, not its own control', pass: 'the signed-in walk taps each card\'s own control',
  run: (read, t, plant) => faults(read, plant && plant.p), breaks: [{ what: 'the card body clicked', p: 'body' }, { what: 'the walk taps by hand', p: 'walk' }] };
