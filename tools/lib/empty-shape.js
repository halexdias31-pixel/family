/* @family. — tools/lib/empty-shape.js THE ONE RULE FOR AN EMPTY CARD SHAPE (owner, 5-6 Dec: never only empty shapes; the loading card says in
   6 Dec: while it loads, the path alone, nothing under it). A card in the screen (#s-stuff article or .card) with no words, picture or field
   is an empty shape and always fails. `drawn`: the screen shows something, its path (the first row of pills, with words) or a card in words;
   a blank screen with no path is not drawn. Run inside the page (its source is passed to a page's evaluate), so it closes over nothing.
   tools/smoke.js and tools/live-check.js both count by it. */
'use strict';
function cardShapes(root) {
  root = root || document.getElementById('s-stuff');
  const cards = root ? [...root.querySelectorAll('article, .card')] : [];
  const empty = cards.filter(c => !String(c.textContent || '').replace(/ /g, ' ').trim() && !c.querySelector('img, svg, input, textarea')).length;
  const path = !!(root && [...root.querySelectorAll('.chips')].some(p => String(p.textContent || '').trim()));
  return { cards: cards.length, empty, worded: cards.length - empty, path, drawn: !empty && (path || cards.length - empty > 0) };
}
module.exports = { cardShapes };
