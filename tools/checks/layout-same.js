/* @family. — tools/checks/layout-same.js ONE LAYOUT ON EVERY SCREEN (owner, 14 Dec: "the layout must be the same on phone and PC"): one column
   of cards, a phone's width (--measure), centred, the path above. Read from css/*.css: the body is held to --measure and centred (margin auto);
   no rule asks the screen's size (no @media or @container on a width, height, aspect or orientation; no vw or vh in a width); and nothing lays the
   cards side by side (no grid or columns on #s-stuff or .card's parent). Planted: a wide-screen rule; cards in a grid; the body wider. because: owner */
'use strict';
const SIZE_Q = /@(?:media|container)[^{]*\b(?:min-|max-)?(?:width|height|aspect-ratio|orientation|device-width)\b/i;
function run(read, tracked, plant) {
  const p = plant && plant.p, files = (tracked || []).filter(f => /^css\/[^/]+\.css$/.test(f)); let css = files.map(f => read(f)).join('\n');
  if (p === 'media') css += '\n@media (min-width: 900px) { .card { max-width: 40rem; } }';
  if (p === 'grid') css += '\n#s-stuff { display: grid; grid-template-columns: repeat(auto-fill, minmax(20rem, 1fr)); }';
  if (p === 'wide') css = css.replace('max-width: var(--measure);', 'max-width: 80rem;');
  const t = css.replace(require('../lib/gen.js').COMMENT_RE, ''), out = [];
  if (SIZE_Q.test(t)) out.push('a rule asks the screen\'s size: ' + (SIZE_Q.exec(t) || [''])[0].slice(0, 80));
  const body = (/(?:^|\})\s*body\s*\{([^}]*)\}/.exec(t) || [])[1] || '';
  if (!/max-width:\s*var\(--measure\)/.test(body) || !/margin:\s*0 auto/.test(body)) out.push('the body is not one phone-wide column, centred');
  if (/#s-stuff[^{,]*\{[^}]*display:\s*grid|#s-stuff[^{,]*\{[^}]*columns:/.test(t)) out.push('#s-stuff lays the cards side by side');
  if (/(?:^|;|\{)\s*(?:max-|min-)?width:\s*[^;}]*\b\d+(?:\.\d+)?v[wh]\b/.test(t)) out.push('a width follows the screen (vw/vh)');
  return out;
}
module.exports = { run, fail: 'the layout changes with the screen\'s size', pass: 'one phone-wide column of cards, centred, on every screen',
  breaks: [{ what: 'a wide-screen rule', p: 'media' }, { what: 'cards in a grid', p: 'grid' }, { what: 'the body wider', p: 'wide' }] };
