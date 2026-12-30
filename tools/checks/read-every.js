/* @family. — tools/checks/read-every.js ◁ READ ALOUD ON EVERY CARD HAS SOMETHING TO SAY (owner.json Symbols, settled 26 Dec; CI sweep, 30 Dec: Use ›
   Calculator's card had no words of its own, so its Read aloud tag did nothing). js/view.js cardSayAll_ run on a made-up card with only tags and
   controls: it says the tags, never a control's or a box's words; the read tool falls back to it. Planted: it says nothing; the fallback taken out. */
'use strict';
const { JSDOM } = require('jsdom');
function run(read, tracked, plant) { const p = plant && plant.p, out = []; let V = read('js/view.js');
  if (p === 'none') V = V.replace("return (d.textContent || '')", "return ('' || '')");
  if (p === 'out') V = V.replace(".join('. ') || cardSayAll_(c) : '';", ".join('. ') : '';");
  const m = /const cardSayAll_ = c => [^\n]*\n/.exec(V); if (!m) return ['js/view.js: cardSayAll_ not found'];
  if (V.indexOf("|| cardSayAll_(c) : ''; if (words.trim())") < 0) out.push('the read tool does not fall back to the card\'s tags');
  const w = new JSDOM('<article class="card"><div><span class="chips"><span data-f="name">Calculator</span><span>Use</span></span><form><input value="12"></form><button data-do="card-tool">Read aloud</button></div></article>').window;
  const f = new w.Function(m[0] + 'return cardSayAll_;')(), said = f(w.document.querySelector('article'));
  if (!/Calculator/.test(said) || !/Use/.test(said)) out.push('a card with only tags says nothing when read aloud (' + JSON.stringify(said) + ')');
  if (/Read aloud|12/.test(said)) out.push('reading a card aloud says its controls or its box');
  return out; }
module.exports = { run, fail: 'Read aloud says nothing on a card with no words of its own', pass: 'Read aloud on a card with only tags says its tags',
  breaks: [{ what: 'it says nothing', p: 'none' }, { what: 'the fallback taken out', p: 'out' }] };
