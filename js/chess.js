/* @family. — js/chess.js @lazy (loaded when a game card is first drawn: tools/files-order.js, js/shell.js lazyJs_) CHESS, TWO PLAYERS ROUND ONE DEVICE (owner, 8 Dec: back, fitted to the one core). The kind `chess` (data/settings/kinds.json)
   is one task in the Finder, drawn by the one card (js/shell.js card_, its `card.draw`); a task that is never done, so no answer pill and no
   Submit (taskAct_ reads it as read). No computer opponent: two people take turns on the same board. The rules engine stands alone (from
   boardgames.js before 1cbc137f): every legal move, en passant, castling, promotion (asked, never assumed), check, mate, stalemate and the
   draws. Tap a piece, then its square; a tap anywhere on a finished board starts a new game. Proven by tools/checks/chess.js. because: persons */
const CH_START = 'rnbqkbnrpppppppp________________________________PPPPPPPPRNBQKBNR'.split('');
const CH_WHITE = 'w', CH_BLACK = 'b';
/* THE BOARD'S SQUARES, BY THEIR OWN NAMES (one table for the module, nothing typed by number): CH_START's length is the board; a square's
   index is its rank from the top and its file (a-h); the castling squares are named as players name them. */
const CH_SQUARES = CH_START.length, CH_SIDE = Math.sqrt(CH_SQUARES), CH_FILES = 'abcdefgh';
const chAt_ = n => (CH_SIDE - +n[1]) * CH_SIDE + CH_FILES.indexOf(n[0]); /* a square's index by its name (chSq_ says the other way) */
const chIsWhite_ = p => p !== '_' && p === p.toUpperCase();
const chColourOf_ = p => p === '_' ? null : (chIsWhite_(p) ? CH_WHITE : CH_BLACK);
/* A position is the board plus the four tasks you cannot see on it: § */
function chNewGame_() {
  return {
    board: CH_START.slice(),
    turn: CH_WHITE,
    castle: { K: true, Q: true, k: true, q: true },   // K/Q = white king/queen side
    ep: -1,                                            // square a pawn may be captured on, or -1
    halfmove: 0,                                       // for the fifty-move rule
  };
}

const chFile_ = i => i % CH_SIDE;
const chRank_ = i => Math.floor(i / CH_SIDE);
const chOnBoard_ = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8;
const chIdx_ = (f, r) => r * 8 + f;

/* ---------- MOVES A PIECE COULD MAKE, ignoring whether the king is left in check § */
function chPseudoMoves_(pos, from) {
  const b = pos.board, p = b[from];
  if (p === '_') return [];
  const me = chColourOf_(p);
  const f = chFile_(from), r = chRank_(from);
  const out = [];
  const add = (tf, tr, opts) => {
    if (!chOnBoard_(tf, tr)) return false;
    const to = chIdx_(tf, tr);
    const t = b[to];
    if (t !== '_' && chColourOf_(t) === me) return false;      // own piece blocks
    out.push({ from, to, ...(opts || {}) });
    return t === '_';                                        // may continue if empty
  };
  const ray = (df, dr) => {
    for (let k = 1; k < 8; k++) if (!add(f + df * k, r + dr * k)) break;
  };

  const up = me === CH_WHITE ? -1 : 1;                          // white moves toward rank 0
  switch (p.toLowerCase()) {
    case 'p': {
      const one = chIdx_(f, r + up);
      if (chOnBoard_(f, r + up) && b[one] === '_') {
        // Promotion: a pawn reaching the last rank must become something.
        const last = (me === CH_WHITE && r + up === 0) || (me === CH_BLACK && r + up === 7);
        if (last) 'QRBN'.split('').forEach(q => out.push({ from, to: one, promote: q }));
        else out.push({ from, to: one });

        const startRank = me === CH_WHITE ? 6 : 1;
        const two = chIdx_(f, r + up * 2);
        if (r === startRank && b[two] === '_') out.push({ from, to: two, double: true });
      }
      // Captures, including en passant — the one capture that lands on an empty square.
      [-1, 1].forEach(df => {
        const tf = f + df, tr = r + up;
        if (!chOnBoard_(tf, tr)) return;
        const to = chIdx_(tf, tr);
        const t = b[to];
        if (t !== '_' && chColourOf_(t) !== me) {
          const last = tr === 0 || tr === 7;
          if (last) 'QRBN'.split('').forEach(q => out.push({ from, to, promote: q }));
          else out.push({ from, to });
        } else if (to === pos.ep) {
          out.push({ from, to, enpassant: true });
        }
      });
      break;
    }
    case 'n':
      [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]]
        .forEach(([df, dr]) => add(f + df, r + dr));
      break;
    case 'b': [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([a,c]) => ray(a,c)); break;
    case 'r': [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,c]) => ray(a,c)); break;
    case 'q': [[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,c]) => ray(a,c)); break;
    case 'k':
      [[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]].forEach(([df,dr]) => add(f+df, r+dr));
      break;
  }
  return out;
}

/** Is `sq` attacked by `by`? Asked of the king's square to find check. */
function chAttacked_(pos, sq, by) {
  for (let i = 0; i < CH_SQUARES; i++) {
    const p = pos.board[i];
    if (p === '_' || chColourOf_(p) !== by) continue;
    /* Pawns are the exception: § */
    if (p.toLowerCase() === 'p') {
      const up = by === CH_WHITE ? -1 : 1;
      const f = chFile_(i), r = chRank_(i);
      if ((chOnBoard_(f-1, r+up) && chIdx_(f-1, r+up) === sq) ||
          (chOnBoard_(f+1, r+up) && chIdx_(f+1, r+up) === sq)) return true;
      continue;
    }
    if (chPseudoMoves_(pos, i).some(m => m.to === sq)) return true;
  }
  return false;
}

const chKingSquare_ = (pos, side) =>
  pos.board.indexOf(side === CH_WHITE ? 'K' : 'k');

const chInCheck_ = (pos, side) =>
  chAttacked_(pos, chKingSquare_(pos, side), side === CH_WHITE ? CH_BLACK : CH_WHITE);

/** Play a move and hand back a NEW position. Nothing mutates, so undo is free and search is safe. */
function chPlay_(pos, m) {
  const n = {
    board: pos.board.slice(),
    turn: pos.turn === CH_WHITE ? CH_BLACK : CH_WHITE,
    castle: { ...pos.castle },
    ep: -1,
    halfmove: pos.halfmove + 1,
  };
  const p = n.board[m.from];
  const isPawn = p.toLowerCase() === 'p';
  if (isPawn || n.board[m.to] !== '_') n.halfmove = 0;

  n.board[m.to] = m.promote ? (chIsWhite_(p) ? m.promote : m.promote.toLowerCase()) : p;
  n.board[m.from] = '_';

  // En passant: the captured pawn is not on the square you landed on.
  if (m.enpassant) n.board[chIdx_(chFile_(m.to), chRank_(m.from))] = '_';
  if (m.double) n.ep = chIdx_(chFile_(m.from), (chRank_(m.from) + chRank_(m.to)) / 2);

  // Castling moves the rook too.
  if (m.castle === 'K') { n.board[chAt_('h1')] = '_'; n.board[chAt_('f1')] = 'R'; }
  if (m.castle === 'Q') { n.board[chAt_('a1')] = '_'; n.board[chAt_('d1')] = 'R'; }
  if (m.castle === 'k') { n.board[7]  = '_'; n.board[5]  = 'r'; }
  if (m.castle === 'q') { n.board[0]  = '_'; n.board[3]  = 'r'; }

  /* Rights are lost by the king or rook MOVING, and also by a rook being captured on its home
     square — the second is the one implementations forget. */
  if (p === 'K') { n.castle.K = n.castle.Q = false; }
  if (p === 'k') { n.castle.k = n.castle.q = false; }
  if (m.from === chAt_('h1') || m.to === chAt_('h1')) n.castle.K = false;
  if (m.from === chAt_('a1') || m.to === chAt_('a1')) n.castle.Q = false;
  if (m.from === 7  || m.to === 7)  n.castle.k = false;
  if (m.from === 0  || m.to === 0)  n.castle.q = false;

  return n;
}

/** Every LEGAL move for the side to play — pseudo-moves, minus those that leave the king in check. */
function chLegalMoves_(pos) {
  const side = pos.turn;
  const out = [];
  for (let i = 0; i < CH_SQUARES; i++) {
    if (pos.board[i] === '_' || chColourOf_(pos.board[i]) !== side) continue;
    for (const m of chPseudoMoves_(pos, i)) {
      if (!chInCheck_(chPlay_(pos, m), side)) out.push(m);
    }
  }

  /* Castling, which has four conditions and is where most implementations leak:
     the right survives, the squares between are empty, the king is not in check now, and it does
     not PASS THROUGH or land on an chAttacked_ square. */
  const them = side === CH_WHITE ? CH_BLACK : CH_WHITE;
  const k = chKingSquare_(pos, side);
  const safe = sq => !chAttacked_(pos, sq, them);
  if (!chInCheck_(pos, side)) {
    if (side === CH_WHITE && k === chAt_('e1')) {
      if (pos.castle.K && pos.board[chAt_('f1')] === '_' && pos.board[chAt_('g1')] === '_'
          && pos.board[chAt_('h1')] === 'R' && safe(chAt_('f1')) && safe(chAt_('g1')))
        out.push({ from: chAt_('e1'), to: chAt_('g1'), castle: 'K' });
      if (pos.castle.Q && pos.board[chAt_('d1')] === '_' && pos.board[chAt_('c1')] === '_' && pos.board[chAt_('b1')] === '_'
          && pos.board[chAt_('a1')] === 'R' && safe(chAt_('d1')) && safe(chAt_('c1')))
        out.push({ from: chAt_('e1'), to: chAt_('c1'), castle: 'Q' });
    }
    if (side === CH_BLACK && k === 4) {
      if (pos.castle.k && pos.board[5] === '_' && pos.board[6] === '_'
          && pos.board[7] === 'r' && safe(5) && safe(6))
        out.push({ from: 4, to: 6, castle: 'k' });
      if (pos.castle.q && pos.board[3] === '_' && pos.board[2] === '_' && pos.board[1] === '_'
          && pos.board[0] === 'r' && safe(3) && safe(2))
        out.push({ from: 4, to: 2, castle: 'q' });
    }
  }
  return out;
}

/** Checkmate, stalemate, or neither. No legal moves plus check is mate; without check it's a draw. */
function chOutcome_(pos) {
  if (chLegalMoves_(pos).length) return null;
  return chInCheck_(pos, pos.turn) ? 'mate' : 'stalemate';
}


/* THE GAME IN PLAY, one per device and visit (never stored: two people at one board need nothing kept). */
const CHESS = { pos: chNewGame_(), pick: -1, promo: null, last: null };
const CH_GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
/* each piece's words key, chess-<name> (words.json, every language) */
const CH_NAME = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
/* each side's words key, side-<name> */
const CH_SIDE_ = { w: 'white', b: 'black' };
const chPiece_ = c => text_('chess-' + CH_NAME[c.toLowerCase()]);
const chOf_ = (side, c) => text_('chess-piece-of', { side: text_('side-' + side).toLowerCase(), piece: chPiece_(c) });
const chSide_ = s => text_('side-' + CH_SIDE_[s]);
const chSq_ = i => CH_FILES[chFile_(i)] + (CH_SIDE - chRank_(i));
/* THE GAME IS OVER, and why: mate, stalemate, fifty moves, or too little left to mate. */
function chessEnd_(pos) {
  const end = chOutcome_(pos); if (end) return end;
  if (pos.halfmove >= 100) return 'fifty';
  const rest = pos.board.filter(p => p !== '_' && p.toLowerCase() !== 'k');
  return !rest.length || (rest.length === 1 && /[bn]/i.test(rest[0])) ? 'material' : null;
}
function chessSay_() {
  const p = CHESS.pos, end = chessEnd_(p), side = chSide_(p.turn), other = chSide_(p.turn === CH_WHITE ? CH_BLACK : CH_WHITE);
  if (end === 'mate') return text_('chess-mate', { side: other });
  if (end === 'stalemate') return text_('chess-stalemate');
  if (end) return text_('chess-draw');
  if (CHESS.promo) return text_('chess-promote', { side });
  return text_(chInCheck_(p, p.turn) ? 'chess-check' : 'chess-to-move', { side });
}
/* ONE MOVE TRIED: played if it is legal (a promotion needs its piece), else refused and the position unchanged. */
function chessTry_(from, to, promote) {
  const m = chLegalMoves_(CHESS.pos).find(m => m.from === from && m.to === to && (!m.promote || m.promote === promote));
  if (!m) return false; CHESS.pos = chPlay_(CHESS.pos, m); CHESS.last = { from, to }; CHESS.pick = -1; CHESS.promo = null; return true;
}
const chessNew_ = () => { CHESS.pos = chNewGame_(); CHESS.pick = -1; CHESS.promo = null; CHESS.last = null; };
/* THE BOARD, THE CARD'S BODY (kinds.json details.activity chess draw): its squares, the moves of the piece picked, the last move, a king in check; the
   promotion's four pieces only while one is asked; then what the position says. */
/* ONE BOARD RULE FOR EVERY CHESS (owner, 14 Dec: chess for four drew pill tags off the card's edge): an n × n grid of square cells scaled to
   the card's width (css .chess, --n), the same square colours and the same glyphs (CH_GLYPH) for every game; a cell off the board (chess for
   four's corners) is an empty square, no button. Each cell { i, cls, act, label, glyph, ink? } or { off: true }; `ink` its piece's colours as root tokens (--pc, --rim). tools/checks/one-board.js */
function boardDraw_(n, cells, label, more) {
  return '<div class="chess' + (more || '') + '" role="grid" aria-label="' + label + '" style="--n: ' + n + '">' + cells.map(c => (c.off ? '<span class="off"></span>'
    : '<button type="button" class="' + c.cls.join(' ') + '"' + (c.ink ? ' style="' + c.ink + '"' : '') + ' data-do="' + c.act + '" data-sq="' + c.i + '" aria-label="' + c.label + '">' + (c.glyph || '') + '</button>')).join('') + '</div>';
}
function chessBoard_() {
  const p = CHESS.pos, end = chessEnd_(p), mine = CHESS.pick >= 0 ? chLegalMoves_(p).filter(m => m.from === CHESS.pick) : [],
    chk = chInCheck_(p, p.turn) ? chKingSquare_(p, p.turn) : -1;
  const sq = p.board.map((c, i) => { const cls = ['sq', (chFile_(i) + chRank_(i)) % 2 ? 'dk' : 'lt'], hit = mine.find(m => m.to === i);
    if (i === CHESS.pick) cls.push('pick'); if (hit) cls.push(c !== '_' || hit.enpassant ? 'take' : 'can');
    if (CHESS.last && (i === CHESS.last.from || i === CHESS.last.to)) cls.push('last'); if (i === chk) cls.push('chk');
    if (c !== '_') cls.push(chIsWhite_(c) ? 'wp' : 'bp');
    const who = c === '_' ? '' : ', ' + chOf_(CH_SIDE_[chIsWhite_(c) ? CH_WHITE : CH_BLACK], c);
    return { i, cls, act: 'chess-sq', label: chSq_(i) + who, glyph: c === '_' ? '' : CH_GLYPH[c.toLowerCase()] }; });
  const promo = CHESS.promo ? '<p class="chess-promo">' + 'QRBN'.split('').map(q => '<button type="button" class="pc ' + (p.turn === CH_WHITE ? 'wp' : 'bp') + '" data-do="chess-promo" data-p="' + q + '" aria-label="' + chPiece_(q) + '">' + CH_GLYPH[q.toLowerCase()] + '</button>').join('') + '</p>' : '';
  return boardDraw_(8, sq, text_('chess-board'), end ? ' is-over' : '') + promo + '<p class="chess-say" aria-live="polite">' + chessSay_() + '</p>';
}
/* A TAP ON THE BOARD: a finished game starts again; a piece of the side to move is picked; a picked piece goes to a square it may reach;
   anything else is refused and only the pick is let go. */
Object.assign(DO_, {
  'chess-sq': el => { const i = Number(el.dataset.sq), p = CHESS.pos;
    if (chessEnd_(p)) chessNew_();
    else if (CHESS.promo) return;
    else if (CHESS.pick >= 0 && chLegalMoves_(p).some(m => m.from === CHESS.pick && m.to === i)) {
      if (chLegalMoves_(p).some(m => m.from === CHESS.pick && m.to === i && m.promote)) CHESS.promo = { from: CHESS.pick, to: i }; else chessTry_(CHESS.pick, i); }
    else CHESS.pick = p.board[i] !== '_' && chColourOf_(p.board[i]) === p.turn && i !== CHESS.pick ? i : -1;
    paint(); },
  'chess-promo': el => { if (CHESS.promo) chessTry_(CHESS.promo.from, CHESS.promo.to, el.dataset.p); paint(); },
});
