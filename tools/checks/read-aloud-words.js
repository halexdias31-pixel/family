/* @family. — tools/checks/read-aloud-words.js READ ALOUD SAYS THE WORDS, NEVER A DRAWING (feature audit, 26 Dec: "ABC19 cm10 cm. ABC is…").
   Runs js/view.js cardSaid_ in jsdom on a card part holding a figure (svg labels), a picture and the stem: only the stem is spoken.
   Planted: the skip list emptied. because: should.word */
'use strict';
function run(read, tracked, plant) {
  let v = read('js/view.js');
  if (plant && plant.plant === 'empty') v = v.replace("const CARD_SAID_SKIP_ = 'figure, svg,", "const CARD_SAID_SKIP_ = 'x-none, x-no,");
  const a = v.indexOf('const CARD_SAID_SKIP_'), b = v.indexOf('\nconst cardTool_ = ');
  if (a < 0 || b < a) return ['js/view.js: cardSaid_ not found'];
  const { JSDOM } = require('jsdom'), w = new JSDOM('<div id="p"><figure><svg><text>ABC</text><text>19 cm</text></svg></figure><img alt="x"><span class="katex-mathml">x</span>ABC is a triangle. <b data-say="spelt">s</b></div>').window;
  const box = { window: w, document: w.document }; require('vm').runInNewContext(v.slice(a, b) + '\nthis.f = cardSaid_;', box);
  const got = box.f(w.document.getElementById('p')).replace(/\s+/g, ' ').trim();
  return got === 'ABC is a triangle. spelt' ? [] : ['Read aloud would speak "' + got + '", not only the words'];
}
module.exports = { run, fail: 'Read aloud speaks a figure\'s labels or a picture', pass: 'Read aloud speaks the card\'s words only, never a drawing',
  breaks: [{ what: 'the figure skip list emptied', plant: 'empty' }] };
