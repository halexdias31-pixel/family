/* @family. — tools/checks/chess-four.js CHESS FOR FOUR, PLAYABLE ROUND ONE DEVICE (owner, 25 Dec: build it; js/games.js chess4Board_).
   Run, not read. The rules alone (chess4's code from js/games.js with chess.js's board, in a sandbox): four armies of 16, white first; a
   pawn's first move one or two; a move that leaves one's own king attacked is refused; a rook's checkmate puts black out and the turn skips to
   light grey; a king taken puts its side out; the whole game in tools/fixtures/chess-four-game.json is played tap by tap to its end: light grey
   and black checkmated, then dark grey, and white wins; a tap on the finished board starts a new game. On a guest's page at Task › Game: the
   card drawn by the one card_, 160 squares; e2-e4 for white tapped on the board moves it and says black is to move; a black piece tapped on
   white's turn is not picked. Planted: the check test skipped; a side never put out; the turn never passed. because: persons+should.once */
'use strict';
const vm = require('vm'), fs = require('fs'), path = require('path');
const PLANTS = {
  nocheck: t => t.replace('const c4Legal_ = (G, i) => (G.b[i] ? c4Reach_(G, i).filter(j => !c4Checked_(c4Play_(G, i, j), G.b[i].s)) : []);', 'const c4Legal_ = (G, i) => (G.b[i] ? c4Reach_(G, i) : []);'),
  noout: t => t.replace('const c4Out_ = (G, s, why) => { G.out[s] = true;', 'const c4Out_ = (G, s, why) => { return;'),
  noturn: t => t.replace('let s = G.turn; do { s = (s + 1) % 4; } while (G.out[s]); G.turn = s;', 'let s = G.turn;'),
};
const N = 14, at = (r, f) => r * N + f;
/* THE RULES ALONE: chess4's code in a sandbox, words said as their keys */
function rules(read, plant) {
  let gm = read('js/games.js'); const ch = read('js/chess.js'); if (plant) gm = PLANTS[plant](gm);
  const box = { DO_: {}, paint() {}, text_: (k, v) => k + (v ? ' ' + Object.values(v).join(' ') : ''), chOf_: (sd, p) => sd + ' ' + p, CH_NAME: { k: 'king', q: 'queen', r: 'rook', b: 'bishop', n: 'knight', p: 'pawn' } };
  const a = gm.indexOf('const C4_BOARD_'), b = gm.indexOf("Object.assign(DO_, { 'chess4-sq'");
  if (a < 0 || b < 0) return { error: 'js/games.js has no chess for four' };
  vm.runInNewContext(ch.match(/const CH_GLYPH = [^\n]*/)[0] + '\n' + ch.match(/function boardDraw_\([\s\S]*?\n\}/)[0] + '\n' + gm.slice(a, b) + '\nthis.A = { c4New_, c4Tap_, c4Legal_, chess4Board_, c4Say_ };', box);
  const A = box.A, o = {};
  const empty = turn => { const G = A.c4New_(); G.b = G.b.map(() => null); G.turn = turn; return G; }, put = (G, r, f, p, s) => { G.b[at(r, f)] = { p, s }; };
  let G = A.c4New_(); o.sides = [0, 1, 2, 3].map(s => G.b.filter(c => c && c.s === s).length); o.first = G.turn;
  o.double = A.c4Legal_(G, at(12, 5)).sort((x, y) => x - y).join() === [at(10, 5), at(11, 5)].join();
  /* the white rook pinned to its king by black's rook: sideways is refused, along the file is played */
  G = empty(0); put(G, 13, 6, 'k', 0); put(G, 10, 6, 'r', 0); put(G, 4, 6, 'r', 1); put(G, 6, 0, 'k', 1); put(G, 0, 6, 'k', 2); put(G, 6, 13, 'k', 3);
  A.c4Tap_(G, at(10, 6)); A.c4Tap_(G, at(10, 7)); o.pinRefused = !!G.b[at(10, 6)] && !G.b[at(10, 7)] && G.turn === 0;
  A.c4Tap_(G, at(10, 6)); A.c4Tap_(G, at(9, 6)); o.pinAlong = !!G.b[at(9, 6)] && G.turn === 1;
  /* black's king on the left edge, its file held by a white rook: the other rook's check is mate, black is out and light grey moves */
  G = empty(0); put(G, 13, 6, 'k', 0); put(G, 3, 1, 'r', 0); put(G, 10, 5, 'r', 0); put(G, 6, 0, 'k', 1); put(G, 0, 6, 'k', 2); put(G, 6, 13, 'k', 3);
  A.c4Tap_(G, at(10, 5)); A.c4Tap_(G, at(10, 0)); o.mate = { out: G.out.slice(), turn: G.turn, said: A.c4Say_(G), left: G.b.filter(c => c && c.s === 1).length };
  /* a king taken: its side out */
  G = empty(0); put(G, 13, 6, 'k', 0); put(G, 6, 9, 'r', 0); put(G, 6, 4, 'k', 1); put(G, 0, 6, 'k', 2); put(G, 6, 13, 'k', 3);
  A.c4Tap_(G, at(6, 9)); A.c4Tap_(G, at(6, 4)); o.king = { out: G.out.slice(), turn: G.turn };
  /* the whole game, tap by tap */
  const moves = JSON.parse(read('tools/fixtures/chess-four-game.json')).moves, outAt = [];
  G = A.c4New_(); let bad = -1;
  moves.forEach(([f, t], n) => { if (G.win >= 0) return; const was = G.out.filter(Boolean).length; if (A.c4Legal_(G, f).indexOf(t) === -1 && bad < 0) bad = n + 1; A.c4Tap_(G, f); A.c4Tap_(G, t); if (G.out.filter(Boolean).length > was) outAt.push(n + 1); });
  o.game = { win: G.win, outAt, bad, said: A.c4Say_(G) };
  G = A.c4Tap_(G, at(12, 5)); o.again = G.win === -1 && G.b.filter(Boolean).length === 64 && G.turn === 0;
  return o;
}
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Games', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function' && typeof chess4Board_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const xs = stuffTasksBuild_(), x = xs.find(y => y.activity === 'chess4'), html = x ? card_(x, null, false, xs, xs) : '';
    const tap = i => { const b = document.querySelector('#s-stuff [data-do="chess4-sq"][data-sq="' + i + '"]'); if (b) b.click(); return !!b; };
    const say = () => { const b = document.querySelector('#s-stuff [data-do="chess4-sq"]'), c = b && b.closest('.chess'); return ((c && c.parentNode.querySelector('.chess-say')) || {}).textContent || ''; };
    const squares = document.querySelectorAll('#s-stuff [data-do="chess4-sq"]').length;
    const first = say(); tap(12 * 14 + 5); tap(10 * 14 + 5); const moved = !!(C4_.b[10 * 14 + 5] && C4_.b[10 * 14 + 5].s === 0) && !C4_.b[12 * 14 + 5];
    const then = say(); tap(12 * 14 + 6); const notPicked = C4_.pick === -1;
    return { html, squares, first, moved, then, notPicked, black: text_('chess4-turn', { side: text_('side-black') }), white: text_('chess4-turn', { side: text_('side-white') }) };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'noturn'];
function faults(read, plant) {
  const out = []; let o;
  try { o = rules(read, plant); } catch (e) { return ['chess for four does not run: ' + e.message]; }
  if (o.error) return [o.error];
  if (o.sides.join() !== '16,16,16,16' || o.first !== 0) out.push('chess for four does not start with four armies of 16, white first: ' + o.sides.join());
  if (!o.double) out.push('a pawn\'s first move is not one or two squares forward');
  if (!o.pinRefused) out.push('a move that leaves one\'s own king attacked is played, not refused');
  if (!o.pinAlong) out.push('a pinned rook cannot move along its pin');
  if (!o.mate.out[1] || o.mate.turn !== 2 || o.mate.left || !/chess4-out side-black chess4-mate/.test(o.mate.said)) out.push('a checkmated side is not put out with its pieces taken off, the turn passing on: ' + JSON.stringify(o.mate));
  if (!o.king.out[1] || o.king.turn !== 2) out.push('a side whose king is taken is not out: ' + JSON.stringify(o.king));
  if (o.game.bad > 0) out.push('move ' + o.game.bad + ' of the fixed game is refused');
  if (o.game.win !== 0 || o.game.outAt.join() !== '102,104,228' || !/chess4-win side-white/.test(o.game.said)) out.push('the fixed game does not end with white the winner after three checkmates: ' + JSON.stringify(o.game));
  if (!o.again) out.push('a tap on the finished board does not start a new game');
  const i = PAGE_PLANTS.indexOf(plant || '');
  if (i >= 0) { const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[i];
    if (!g || g.error) return out.concat('the page did not open: ' + ((g && g.error) || ''));
    if (!require('../lib/patterns.js').CARD_START.test(g.html) || (g.html.match(/data-do="chess4-sq"/g) || []).length !== 160) out.push('chess for four is not drawn through the one card_ with its 160 squares');
    if (g.squares !== 160) out.push('the page at Games shows ' + g.squares + ' squares of chess for four, not 160');
    if (g.first !== g.white.replace(/\.$/, '') && g.first !== g.white) out.push('the board does not say white is to move first: "' + g.first + '"');
    if (!g.moved || (g.then !== g.black.replace(/\.$/, '') && g.then !== g.black)) out.push('white\'s pawn tapped two forward on the page does not move and pass the turn to black: "' + g.then + '"');
    if (!g.notPicked) out.push('a piece of a side not to move is picked'); }
  return out;
}
module.exports = {
  fail: 'chess for four is not playable by the rules on one device',
  pass: 'chess for four: four armies, legal moves only, checkmate and a king taken put a side out, a whole game played to white\'s win, on the one card',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the check test skipped', p: 'nocheck' }, { what: 'a side never put out', p: 'noout' }, { what: 'the turn never passed', p: 'noturn' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(r => { process.stdout.write(JSON.stringify(r), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('chess-four: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('chess-four: a planted break was not caught');
  console.log('chess-four: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
