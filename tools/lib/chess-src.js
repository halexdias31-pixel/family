/* @family. — tools/lib/chess-src.js THE ONE BOARD'S SOURCE, FOR A SANDBOX (tools/checks/one-board.js, chess-four.js): js/chess.js's glyphs and its
   boardDraw_, cut from its text, so chess for four's code (js/games.js) can be run beside them without the page. */
'use strict';
const boardSrc = ch => ch.match(/const CH_GLYPH = [^\n]*/)[0] + '\n' + ch.match(/function boardDraw_\([\s\S]*?\n\}/)[0] + '\n';
module.exports = { boardSrc };
