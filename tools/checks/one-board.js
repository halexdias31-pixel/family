/* @family. — tools/checks/one-board.js ONE BOARD FOR EVERY CHESS (owner, 14 Dec: chess for four drew its board as pill tags, rotated pieces,
   off the card's right edge at 390 px): two-player chess (js/chess.js chessBoard_) and chess for four (js/games.js chess4Board_) are both drawn
   by the one renderer, boardDraw_, with the same glyphs (CH_GLYPH); no game draws a board of its own (a table, its own glyph set). The board
   fits the card at any width: css .chess is a grid of --n equal columns no wider than the card (width min(100%, …)), its cells shrinking
   (min-width 0) with their glyphs (font-size over --n). Run: the four-player board is n = 14, its 36 corner cells empty squares, 160 buttons.
   Planted: chess for four's own table back; fixed-width columns; a second glyph set. because: owner */
'use strict';
const vm = require('vm');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let ch = read('js/chess.js'), gm = read('js/games.js'), css = read('css/030-card.css');
  if (p === 'table') gm = gm.replace("return boardDraw_(C4_N, cells, 'chess for four')", "return '<table class=\"chess4\">' + cells.length + '</table>' + ''");
  if (p === 'fixed') css = css.replace('grid-template-columns: repeat(var(--n, 8), 1fr);', 'grid-template-columns: repeat(var(--n, 8), 2.5rem);');
  if (p === 'glyphs') gm = gm.replace("glyph: c ? CH_GLYPH[c.p] : ''", "glyph: c ? '\\u2654' : ''");
  if (!/return boardDraw_\(8, /.test(ch)) out.push('two-player chess is not drawn by boardDraw_');
  if (!/return boardDraw_\(C4_N, /.test(gm)) out.push('chess for four is not drawn by boardDraw_');
  if (/<table|C4_GLYPH|\\u265[4-9]|\\u2654/.test(gm.slice(gm.indexOf('CHESS FOR FOUR')))) out.push('chess for four draws or names pieces of its own');
  if (!/\.card \.chess, \.card \.chess-promo \{[^}]*grid-template-columns: repeat\(var\(--n, 8\), 1fr\);[^}]*width: min\(100%,/.test(css)) out.push('the board is not --n equal columns no wider than the card');
  if (!/\.card \.chess > \*, \.card \.chess-promo > \* \{[^}]*min-width: 0;[^}]*font-size: calc\(var\(--board-fs\) \* 8 \/ var\(--n, 8\)\)/.test(css)) out.push('the board\'s cells do not shrink with the board');
  /* run the four-player board */
  try { const box = { DO_: {}, paint() {}, CH_NAME: { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' } };
    const src = ch.match(/const CH_GLYPH = [^\n]*/)[0] + '\n' + ch.match(/function boardDraw_\([\s\S]*?\n\}/)[0] + '\n' + gm.slice(gm.indexOf('const C4_BOARD_'), gm.indexOf("Object.assign(DO_, { 'chess4-sq'")) + '\nthis.h = chess4Board_();';
    vm.runInNewContext(src, box); const h = box.h;
    if (!/style="--n: 14"/.test(h)) out.push('chess for four is not a 14 × 14 board');
    if ((h.match(/<span class="off">/g) || []).length !== 36 || (h.match(/<button /g) || []).length !== 160) out.push('chess for four\'s corners are not 36 empty squares beside 160 squares');
  } catch (e) { out.push('chess for four does not draw: ' + e.message); }
  return out;
}
module.exports = { run, fail: 'the chess boards are not one renderer that fits the card', pass: 'one board renderer for two- and four-player chess, fitting the card at any width',
  breaks: [{ what: 'chess for four\'s own table back', p: 'table' }, { what: 'fixed-width columns', p: 'fixed' }, { what: 'a second glyph set', p: 'glyphs' }] };
