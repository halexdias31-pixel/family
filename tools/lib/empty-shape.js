/* @family. — tools/lib/empty-shape.js THE ONE RULE FOR AN EMPTY CARD SHAPE (owner, 5-6 Dec: never only empty shapes; the loading card says in
   words that the screen is coming). A card in the screen (#s-stuff article or .card) with no words, picture or field is an empty shape; the
   loading card (aria-busy, with its words) is not. Run inside the page (its source is passed to a page's evaluate), so it closes over nothing.
   tools/smoke.js and tools/live-check.js both count by it. */
'use strict';
function cardShapes(root) {
  root = root || document.getElementById('s-stuff');
  const cards = root ? [...root.querySelectorAll('article, .card')] : [];
  const empty = cards.filter(c => !String(c.textContent || '').replace(/ /g, ' ').trim() && !c.querySelector('img, svg, input, textarea')).length;
  return { cards: cards.length, empty, worded: cards.length - empty };
}
module.exports = { cardShapes };
