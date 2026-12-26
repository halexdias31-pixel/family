/* @family. — tools/checks/card-fit.js NOTHING ON A CARD WIDER THAN THE PHONE, AND A CLEAN SCROLL-UNDER (owner, 25 Dec: Edexcel GCSE 2025 Paper 2
   Q12's two-way table ran past the card's right edge, "Total", "(viii)", "(xii)" cut; a card's top cut in a hard line under the path). For every
   card of every kind (css/020-base.css): a table never pushes its card wider, it wraps its cells and, still too wide, scrolls inside its own box
   (a card's other parts are held to its width by the one tag rule); what scrolls under the sticky path fades out. Planted: the table let spill;
   its cells kept from wrapping; the fade taken off. because: owner (never the same fault twice) */
'use strict';
const TABLE = '.card table { display: block; max-width: 100%; overflow-x: auto; overflow-wrap: anywhere;', FADE = ', 0 var(--space) var(--space) var(--bg); }';
function run(read, tracked, b) {
  let css = read('css/020-base.css'); const p = b && b.p, out = [];
  if (p === 'table') css = css.replace(TABLE, '.card table { overflow-wrap: anywhere;');
  if (p === 'wrap') css = css.replace(TABLE, '.card table { display: block; max-width: 100%; overflow-x: auto;');
  if (p === 'fade') css = css.replace(FADE, '; }');
  const at = css.indexOf('.card table {'), t = at < 0 ? '' : css.slice(at, css.indexOf('}', at));
  if (!/display:\s*block/.test(t) || !/max-width:\s*100%/.test(t) || !/overflow-x:\s*auto/.test(t)) out.push('a table on a card can run past its edge (needs .card table { display: block; max-width: 100%; overflow-x: auto })');
  if (!/overflow-wrap:\s*anywhere/.test(t)) out.push("a table's cells do not wrap (needs overflow-wrap: anywhere on .card table)");
  const s = css.indexOf('#s-stuff > p.chips:first-child {'), st = s < 0 ? '' : css.slice(s, css.indexOf('}', s) + 1);
  if (st.indexOf(FADE) < 0) out.push('what scrolls under the path is cut in a hard line, not faded (the path\'s shadow in the page colour)');
  return out;
}
module.exports = { run, fail: 'a table on a card can be wider than the phone, or a card is cut hard under the path',
  pass: 'tables wrap or scroll in their own box, what scrolls under the path fades',
  breaks: [{ what: 'the table let spill', p: 'table' }, { what: 'its cells kept from wrapping', p: 'wrap' }, { what: 'the fade taken off', p: 'fade' }] };
