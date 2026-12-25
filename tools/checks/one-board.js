/* @family. — tools/checks/one-board.js ONE BOARD FOR EVERY CHESS (owner, 14 Dec: chess for four drew its board as pill tags, rotated pieces,
   off the card's right edge at 390 px): two-player chess (js/chess.js chessBoard_) and chess for four (js/games.js chess4Board_) are both drawn
   by the one renderer, boardDraw_, with the same glyphs (CH_GLYPH); no game draws a board of its own (a table, its own glyph set). The board
   fits the card at any width: css .chess is a grid of --n equal columns no wider than the card (width min(100%, …)), its cells shrinking
   (min-width 0) with their glyphs (font-size over --n). Run: the four-player board is n = 14, its 36 corner cells empty squares, 160 buttons.
   Planted: chess for four's own table back; fixed-width columns; a second glyph set. because: owner */
'use strict';
const vm = require('vm');
/* TWO-PLAYER CHESS, RUN (15 Dec): on the guest's page, chessBoard_ draws the one board (boardDraw_: --n 8, 64 squares). Planted: a table of its own. */
const PAGE_LIST = ['', 'own2'];
async function page(plant) {
  const SB = require('../lib/site-browser.js'), js = plant === 'own2' ? (t => t.replace('return boardDraw_(8, ', "return ((n, s) => '<table class=\"chess2\">' + s.length + '</table>')(8, ")) : undefined;
  const pg = await SB.open({ as: 'none', js, ready: () => typeof chessBoard_ === 'function', timeout: 90000 });
  const r = await pg.evaluate(() => { try { return { h: String(chessBoard_()) }; } catch (e) { return { error: e.message }; } });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_LIST.map(q => ({ plant: q })))[Math.max(0, PAGE_LIST.indexOf(plant || ''))];
function run(read, tracked, plant) {
  const p = plant && plant.p, out = []; let ch = read('js/chess.js'), gm = read('js/games.js'), css = read('css/030-card.css');
  if (p === 'table') gm = gm.replace("return boardDraw_(C4_N, cells, text_('chess-four-board'), G.win >= 0 ? ' is-over' : '')", "return '<table class=\"chess4\">' + cells.length + '</table>' + ''");
  if (p === 'fixed') css = css.replace('grid-template-columns: repeat(var(--n, 8), 1fr);', 'grid-template-columns: repeat(var(--n, 8), 2.5rem);');
  if (p === 'glyphs') gm = gm.replace("glyph: c ? CH_GLYPH[c.p] : ''", "glyph: c ? '\\u2654' : ''");
  { const g = got(p === 'own2' ? 'own2' : ''); if (!g || g.error) out.push('the page did not open: ' + ((g && g.error) || ''));
    else if (!/^<div class="chess"[^>]*style="--n: 8"/.test(g.h) || (g.h.match(/<button /g) || []).length !== 64) out.push('two-player chess is not drawn by boardDraw_ (an 8 \u00d7 8 board of 64 squares): ' + String(g.h).slice(0, 120)); }
  if (/<table|C4_GLYPH|\\u265[4-9]|\\u2654/.test(gm.slice(gm.indexOf('CHESS FOR FOUR')))) out.push('chess for four draws or names pieces of its own');
  if (!/\.card \.chess, \.card \.chess-promo \{[^}]*grid-template-columns: repeat\(var\(--n, 8\), 1fr\);[^}]*width: min\(100%,/.test(css)) out.push('the board is not --n equal columns no wider than the card');
  if (!/\.card \.chess > \*, \.card \.chess-promo > \* \{[^}]*min-width: 0;[^}]*font-size: calc\(var\(--board-fs\) \* 8 \/ var\(--n, 8\)\)/.test(css)) out.push('the board\'s cells do not shrink with the board');
  /* run the four-player board */
  try { const box = { DO_: {}, paint() {}, text_: k => k, chOf_: (s, p) => s + ' ' + p };
    const src = ch.match(/const CH_GLYPH = [^\n]*/)[0] + '\n' + ch.match(/function boardDraw_\([\s\S]*?\n\}/)[0] + '\n' + gm.slice(gm.indexOf('const C4_BOARD_'), gm.indexOf("Object.assign(DO_, { 'chess4-sq'")) + '\nthis.h = chess4Board_();';
    vm.runInNewContext(src, box); const h = box.h;
    if (!/style="--n: 14"/.test(h)) out.push('chess for four is not a 14 × 14 board');
    if ((h.match(/<span class="off">/g) || []).length !== 36 || (h.match(/<button /g) || []).length !== 160) out.push('chess for four\'s corners are not 36 empty squares beside 160 squares');
  } catch (e) { out.push('chess for four does not draw: ' + e.message); }
  return out;
}
module.exports = { run, fail: 'the chess boards are not one renderer that fits the card', pass: 'one board renderer for two- and four-player chess, fitting the card at any width',
  breaks: [{ what: 'chess for four\'s own table back', p: 'table' }, { what: 'fixed-width columns', p: 'fixed' }, { what: 'a second glyph set', p: 'glyphs' }, { what: 'two-player chess a table of its own', p: 'own2' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
}
