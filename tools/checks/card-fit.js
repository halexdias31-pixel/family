/* @family. — tools/checks/card-fit.js NOTHING ON A CARD WIDER THAN THE PHONE, AND A CLEAN SCROLL-UNDER (owner, 25 Dec: Edexcel GCSE 2025 Paper 2
   Q12's two-way table ran past the card's right edge, "Total", "(viii)", "(xii)" cut; a card's top cut in a hard line under the path). For every
   card of every kind (css/020-base.css): a table never pushes its card wider, it wraps its cells and, still too wide, scrolls inside its own box;
   a picture, figure or formula is never wider than the card; what scrolls under the sticky path fades out. Planted: the table let spill; a
   picture let spill; the fade taken off. because: owner (never the same fault twice) */
'use strict';
const rule = (css, sel) => { const at = css.indexOf(sel + ' {'); return at < 0 ? '' : css.slice(at, css.indexOf('}', at)); };
function run(read, tracked, b) {
  let css = read('css/020-base.css'); const p = b && b.p, out = [];
  if (p === 'table') css = css.replace('.card table { display: block; max-width: 100%; overflow-x: auto;', '.card table {');
  if (p === 'pic') css = css.replace('.card :is(img, svg, math, figure, pre) { max-width: 100%; overflow-x: auto; }', '');
  if (p === 'fade') css = css.replace("#s-stuff > p.chips:first-child::after { content: '';", '#s-stuff > p.chips:first-child::after {');
  const t = rule(css, '.card table');
  if (!/display:\s*block/.test(t) || !/max-width:\s*100%/.test(t) || !/overflow-x:\s*auto/.test(t)) out.push('a table on a card can run past its edge (needs .card table { display: block; max-width: 100%; overflow-x: auto })');
  if (!/overflow-wrap:\s*anywhere/.test(t)) out.push("a table's cells do not wrap (needs overflow-wrap: anywhere on .card table)");
  if (!/max-width:\s*100%/.test(rule(css, '.card :is(img, svg, math, figure, pre)'))) out.push('a picture, figure or formula can be wider than its card');
  const f = rule(css, '#s-stuff > p.chips:first-child::after');
  if (!/content:\s*''/.test(f) || !/linear-gradient\(var\(--bg\), transparent\)/.test(f)) out.push('what scrolls under the path is cut in a hard line, not faded');
  return out;
}
module.exports = { run, fail: 'something on a card can be wider than the phone, or a card is cut hard under the path',
  pass: 'tables wrap or scroll in their own box, pictures and formulas fit the card, what scrolls under the path fades',
  breaks: [{ what: 'the table let spill', p: 'table' }, { what: 'a picture let spill', p: 'pic' }, { what: 'the fade taken off', p: 'fade' }] };
