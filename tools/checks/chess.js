/* @family. — tools/checks/chess.js CHESS, TWO PLAYERS ROUND ONE DEVICE (owner, 8 Dec; kinds.json `chess`, js/chess.js). On a made-up child's
   page (jsdom, tools/lib/site-browser.js) at Chess: the one item draws through the one card_ with its board (64 squares) and no Submit (a task
   never done); tapping e2 then e4 plays the move; a black pawn tapped to e7-e4 is refused and the position stays; scholar's mate
   (e4 e5 Bc4 Nc6 Qh5 Nf6 Qxf7) ends in checkmate, said on the card. Planted: the board dropped from card_, an illegal move let through, the
   check test skipped (so Qxf7 is no mate). because: persons+should.once */
'use strict';
const PLANTS = {
  noboard: t => t.replace("const drawn = C.draw && typeof globalThis[C.draw]", "const drawn = false && typeof globalThis[C.draw]"),
  loose: t => t.replace("if (!m) return false; CHESS.pos = chPlay_(CHESS.pos, m);", "if (!m) { CHESS.pos = chPlay_(CHESS.pos, { from, to }); return true; } CHESS.pos = chPlay_(CHESS.pos, m);")
    .replace("else if (CHESS.pick >= 0 && chLegalMoves_(p).some(m => m.from === CHESS.pick && m.to === i)) {", "else if (CHESS.pick >= 0) {"),
  nocheck: t => t.replace('if (!chInCheck_(chPlay_(pos, m), side)) out.push(m);', 'out.push(m);'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'child', at: '#kindLabel=Chess', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function' && typeof chessBoard_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const xs = stuffItemsBuild_().filter(x => x.kind === 'chess'), x = xs[0];
    const html = x ? card_(x, null, false, xs, xs) : '';
    const tap = i => { const b = document.querySelector('#s-stuff [data-do="chess-sq"][data-sq="' + i + '"]'); if (b) b.click(); return !!b; };
    const say = () => (document.querySelector('#s-stuff .chess-say') || {}).textContent || '';
    const squares = document.querySelectorAll('#s-stuff [data-do="chess-sq"]').length;
    const moves = [[52, 36], [12, 28], [61, 34], [1, 18], [59, 31], [6, 21], [31, 13]];
    tap(52); tap(36); const e4 = CHESS.pos.board[36] === 'P' && CHESS.pos.turn === 'b';
    const before = CHESS.pos.board.join(''); tap(12); tap(36); tap(12); const refused = CHESS.pos.board.join('') === before && CHESS.pos.turn === 'b' && !chessTry_(12, 36) && CHESS.pos.board.join('') === before;
    chessNew_(); paint(); moves.forEach(([a, b]) => { tap(a); tap(b); });
    return { n: xs.length, html, squares, e4, refused, end: chessEnd_(CHESS.pos), say: say() };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'noboard', 'loose', 'nocheck'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (g.n !== 1) out.push('the Finder holds ' + g.n + ' chess items, not 1');
  if (!/^<article class="card"/.test(g.html) || (g.html.match(/data-do="chess-sq"/g) || []).length !== 64) out.push('chess does not draw its board through the one card_: ' + g.html.slice(0, 200));
  if (/data-t="submit"/.test(g.html) || /data-task=/.test(g.html)) out.push('chess has an answer pill or Submit: it is a task never done');
  if (g.squares !== 64) out.push('the page at Chess shows ' + g.squares + ' squares, not 64');
  if (!g.e4) out.push('tapping e2 then e4 does not play the move');
  if (!g.refused) out.push('an illegal move (e7 to e4) is played, not refused');
  if (g.end !== 'mate' || !/Checkmate/.test(g.say)) out.push('scholar\'s mate does not end in checkmate (' + g.end + ', "' + g.say + '")');
  return out;
}
module.exports = {
  fail: 'two-player chess does not play by the rules on the one card',
  pass: 'chess draws its board through card_ with no Submit, a legal move plays, an illegal one is refused, and scholar\'s mate is checkmate',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the board dropped from the card', p: 'noboard' }, { what: 'an illegal move let through', p: 'loose' }, { what: 'the check test skipped', p: 'nocheck' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('chess: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('chess: a planted break was not caught');
  console.log('chess: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
