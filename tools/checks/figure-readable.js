/* @family. — tools/checks/figure-readable.js A QUESTION'S PICTURE IS READ, NOT GLANCED AT (owner, 1 Jan: "check that all the GCSE maths
   papers look fine … working them out is good"; maths audit, 1 Jan: every paper figure kept as a picture, AQA 8300 Nov 2024 3F Q25's 499 × 587
   grid among them, was shown 70 px tall under the one picture cap meant for faces and photos, so its lines and labels could not be read).
   Through the site's own stylesheets (css/*.css, cascaded by jsdom): a picture in a card's words (js/view.js `reading`, class words) has no
   height cap and is held to the card's width; a picture elsewhere keeps the cap. Planted: the figure rule taken out; the figure capped again.
   because: owner */
'use strict';
const RULE = '.card .words img { max-height: none; height: auto; max-width: 100%; }';
function run(read, tracked, b) {
  const p = b && b.p, out = [];
  let base = read('css/020-base.css');
  if (p === 'gone') base = base.replace(RULE, '');
  if (p === 'capped') base = base.replace(RULE, '.card .words img { max-height: var(--pic-h); height: auto; max-width: 100%; }');
  if (!/reading: \['div', \{ class: 'words' \}\]/.test(read('js/view.js'))) out.push('js/view.js no longer sets a card\'s words in class "words", so the figure rule reaches no question');
  const { JSDOM } = require('jsdom');
  const css = [read('css/010-tokens.css'), base, read('css/030-card.css')].join('\n');
  const w = new JSDOM('<style>' + css.replace(/<\/style/gi, '') + '</style><article class="card"><div><div class="words"><p><img id="fig" src="x"></p></div></div></article><p><img id="face" src="x"></p>').window;
  const fig = w.getComputedStyle(w.document.getElementById('fig')), face = w.getComputedStyle(w.document.getElementById('face'));
  if (fig.maxHeight !== 'none') out.push('a figure in a question\'s words is capped at ' + fig.maxHeight + ' tall, so a grid or a graph shows too small to read');
  if (fig.maxWidth !== '100%') out.push('a figure in a question\'s words may be wider than its card (max-width ' + fig.maxWidth + ')');
  if (face.maxHeight === 'none') out.push('a picture outside a card\'s words lost the picture cap');
  return out;
}
module.exports = { fail: 'a question\'s figure is shown under the picture cap', pass: 'a figure in a card\'s words is as tall as the card\'s width makes it; other pictures keep the cap',
  run, breaks: [{ what: 'the figure rule taken out', p: 'gone' }, { what: 'the figure capped again', p: 'capped' }] };
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = run(R); [null, ...module.exports.breaks].forEach(b => { const r = run(R, null, b); console.log((b ? 'planted ' + b.what + ': ' + (r.length ? 'caught' : 'MISSED') : 'figure-readable: ' + (f.length ? f.join('; ') : module.exports.pass))); }); process.exit(f.length ? 1 : 0); }
