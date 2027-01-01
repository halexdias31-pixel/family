/* @family. tools/lib/glyph-brackets.js A TALL BRACKET BUILT FROM WHERE ITS GLYPHS ARE (1 Jan: AQA 7367 June 2025 2 Q9c's
   "Re(e^(2πi/3) / (1 − e^(2πi/3)))", 8300 Nov 2018 2H Q20's "(3/n + n)²": the layout text sets a tall bracket's rows out of order, or
   squeezes them apart, so no rule of rows reads every shape of them). A bracket the rows left as pieces is read again from its glyphs
   (tools/glyph-dump.py, MuPDF's own boxes, in the points the page's drawn bars are in): its left and right columns of pieces, what lies
   between them as one line (a drawn bar's words over and under it a fraction, a smaller glyph raised off the line its power), innermost
   first. Then the layout text gives up exactly the rectangle holding exactly its characters, or the bracket is left as it was. Nothing
   here is typed for one paper: each measure is a share of the glyphs' own size. tools/checks/glyph-brackets.js */
'use strict';
/* the pieces as the layout text holds them once read (paper-maths leftovers): left top, left middle, left bottom; right likewise */
const FAMILIES = [['\u239b\u239c\u239d', '\u239e\u239f\u23a0', '(', ')'], ['\u23a1\u23a2\u23a3', '\u23a4\u23a5\u23a6', '[', ']'], ['\u23a7\u23a8\u23a9\u23aa', '\u23ab\u23ac\u23ad\u23aa', '{', '}']];
const PRIVATE = { '\uf8eb': '\u239b', '\uf8ec': '\u239c', '\uf8ed': '\u239d', '\uf8ee': '\u23a1', '\uf8ef': '\u23a2', '\uf8f0': '\u23a3', '\uf8f1': '\u23a7', '\uf8f2': '\u23a8', '\uf8f3': '\u23a9', '\uf8f4': '\u23aa',
  '\uf8f6': '\u239e', '\uf8f7': '\u239f', '\uf8f8': '\u23a0', '\uf8f9': '\u23a4', '\uf8fa': '\u23a5', '\uf8fb': '\u23a6', '\uf8fc': '\u23ab', '\uf8fd': '\u23ac', '\uf8fe': '\u23ad' };
const PIECE_RE = /[\u239b-\u23ad\uf8eb-\uf8fe]/;
const mk = (k, parts) => '\u27e6' + k + ':' + parts.join('\u241f') + '\u27e7';
const glyph = a => ({ c: PRIVATE[a[0]] || a[0], x0: a[1], y0: a[2], x1: a[3], y1: a[4], size: a[5], base: a[6], raw: [PRIVATE[a[0]] || a[0]] });
const cx = g => (g.x0 + g.x1) / 2, cy = g => (g.y0 + g.y1) / 2;

/* a column of pieces: the top, the pieces under it at its left edge, touching, to its bottom piece */
function column(gs, top, fam) {
  const out = [top]; let at = top;
  for (;;) { const next = gs.filter(g => fam.indexOf(g.c) > 0 && Math.abs(g.x0 - top.x0) <= top.size / 4 && g.y0 > at.y0 && g.y0 <= at.y1 + top.size / 4).sort((a, b) => a.y0 - b.y0)[0];
    if (!next) return null; out.push(next); at = next; if (next.c === fam[2]) return out; }
}
/* the brackets of a page's glyphs, each its two columns, innermost (narrowest) first */
function brackets(gs) {
  const out = [];
  FAMILIES.forEach(([L, R, O, C]) => gs.filter(g => g.c === L[0]).forEach(lt => {
    const left = column(gs, lt, L); if (!left) return;
    const lb = left[left.length - 1];
    const rights = gs.filter(g => g.c === R[0] && g.x0 > lt.x1 && Math.abs(g.y0 - lt.y0) <= lt.size / 4).sort((a, b) => a.x0 - b.x0);
    for (const rt of rights) { const right = column(gs, rt, R); if (right && Math.abs(right[right.length - 1].y1 - lb.y1) <= lt.size / 4) { out.push({ left, right, O, C, x0: lt.x1, x1: rt.x0, y0: lt.y0, y1: lb.y1, size: lt.size }); return; } }
  }));
  return out.sort((a, b) => (a.x1 - a.x0) - (b.x1 - b.x0));
}
/* one line of items: a drawn bar's items over and under it first (the longest bar outermost), then powers, then the words in order */
function line(items, bars) {
  if (!items.length) return null;
  items = items.slice();
  bars.filter(b => items.some(g => cx(g) >= b.x0 && cx(g) <= b.x1 && cy(g) < b.y) && items.some(g => cx(g) >= b.x0 && cx(g) <= b.x1 && cy(g) > b.y))
    .sort((a, b) => (b.x1 - b.x0) - (a.x1 - a.x0)).forEach(b => {
      /* (over it, a glyph whose baseline is above it; under it, one whose top, half its size above its baseline, is below it; one set on
         the bar's own line, a column's middle entry "−1", means the bar is no fraction's: 7367's line through (2, −1, 3)) */
      const span = g => cx(g) >= b.x0 && cx(g) <= b.x1, baseOf = g => (g.whole ? g.y1 : g.base);
      const over = items.filter(g => span(g) && baseOf(g) <= b.y + g.size / 8), under = items.filter(g => span(g) && (g.whole ? g.y0 >= b.y - g.size / 4 : g.base - g.size / 2 >= b.y - g.size / 8));
      if (!over.length || !under.length || items.some(g => span(g) && over.indexOf(g) < 0 && under.indexOf(g) < 0)) return;
      const n = line(over, bars.filter(x => x !== b && x.y < b.y)), d = line(under, bars.filter(x => x !== b && x.y > b.y)); if (n == null || d == null) return;
      const all = over.concat(under), size = Math.max(...all.map(g => g.size));
      items = items.filter(g => all.indexOf(g) < 0).concat([{ c: mk('f', [n, d]), x0: b.x0, x1: b.x1, y0: Math.min(...all.map(g => g.y0)), y1: Math.max(...all.map(g => g.y1)), size, base: b.y + size / 3, whole: true, frac: true, raw: [].concat(...all.map(g => g.raw)) }]);
    });
  /* the line: the baseline of its largest glyphs; a smaller glyph whose baseline is raised off it by a quarter of the line's size is a power */
  const plain = items.filter(g => !g.whole), big = plain.length ? Math.max(...plain.map(g => g.size)) : Math.max(...items.map(g => g.size));
  const bases = plain.filter(g => g.size > big - big / 8).map(g => g.base).sort((a, b) => a - b), base = bases.length ? bases[Math.floor(bases.length / 2)] : null;
  items.sort((a, b) => a.x0 - b.x0);
  const out = []; let last = null, pow = [];
  /* (a power that is one fraction is the site's raised fraction, ⟦q:⟧) */
  const flush = () => { if (!pow.length) return; if (pow.length === 1 && pow[0].frac) { out.push(pow[0].c.replace(/^\u27e6f:/, '\u27e6q:')); pow = []; return true; }
    const t = line(pow, []); if (t == null) return false; out.push(mk('p', [t])); pow = []; return true; };
  for (const g of items) {
    const raised = (!g.whole || g.frac) && base != null && g.size <= big - big / 8 && g.base < base - big / 4;
    if (!g.whole && base != null && !raised && Math.abs(g.base - base) > big / 4) return null; /* (a second line: not one line, so not read here) */
    if (raised) { pow.push(g); continue; }
    if (flush() === false) return null;
    /* (a sign between two terms is spaced, one that starts a term is not, whatever gap the typesetter left) */
    const sign = /^[+\u2212\-\u2013=<>\u2264\u2265:]$/.test(g.c), binary = sign && last && !/[(\[{,=+\u2212<>\u2264\u2265]$/.test(last.c);
    /* (a gap of more than one and a half of the line's size is a tab, as the layout sets one: three spaces, so a label stays apart) */
    if (last && g.x0 - last.x1 > big + big / 2) out.push('   ');
    else if (binary || (last && (last.binary || last.c === ',')) || (last && !sign && !last.sign && g.x0 - last.x1 > big / 8)) out.push(' ');
    out.push(g.c); last = Object.assign({}, g, { sign, binary });
  }
  if (flush() === false) return null;
  return out.join('').replace(/ {4,}/g, '   ').trim();
}
/* the lines of a bracket's glyphs by their baselines, top to bottom, each its entries (a gap of the line's size apart), or null */
function gridOf(items, bars) {
  if (!items.length) return null;
  const big = Math.max(...items.map(g => g.size)), lines = [];
  items.slice().sort((a, b) => a.base - b.base).forEach(g => { const L = lines.find(l => Math.abs(l.base - g.base) <= big / 2); L ? L.items.push(g) : lines.push({ base: g.base, items: [g] }); });
  if (lines.length < 2) return null;
  const rows = lines.map(l => { const gs = l.items.sort((a, b) => a.x0 - b.x0), cells = [[]]; gs.forEach((g, i) => { if (i && g.x0 - gs[i - 1].x1 > big) cells.push([]); cells[cells.length - 1].push(g); });
    return cells.map(c => line(c, bars)); });
  return rows.every(r => r.length === rows[0].length && r.every(e => e)) ? rows.map(r => r.map(e => e.split(/ ?\u2212 ?/).join('\u2212'))) : null;
}
/* the fit of a page's points to its layout text's rows and columns: words that occur once on the page and once in its text */
function fit(rows, words) {
  const n = {}; (words || []).forEach(w => { if (w.t.length >= 4) n[w.t] = (n[w.t] || 0) + 1; });
  const pts = []; (words || []).filter(w => n[w.t] === 1).forEach(w => { const hits = rows.map((r, i) => [i, r.indexOf(w.t)]).filter(h => h[1] >= 0 && rows[h[0]].indexOf(w.t, h[1] + 1) < 0); if (hits.length === 1) pts.push([w.y0, hits[0][0], w.x0, hits[0][1]]); });
  if (pts.length < 4) return null;
  const lin = (a, b) => linFit(pts, a, b);
  const row = lin(0, 1), col = lin(2, 3); return row && col ? { row, col } : null;
}
/* the straight line through points (least squares): column b of each point from its column a */
function linFit(pts, a, b) { const k = pts.length, mx = pts.reduce((q, p) => q + p[a], 0) / k, my = pts.reduce((q, p) => q + p[b], 0) / k, sxx = pts.reduce((q, p) => q + (p[a] - mx) ** 2, 0); if (!sxx) return null;
  const s = pts.reduce((q, p) => q + (p[a] - mx) * (p[b] - my), 0) / sxx; return v => my + s * (v - mx); }
const bag = a => a.map(c => PRIVATE[c] || c).filter(c => c.trim()).sort().join('');
/* a page's rows with each bracket they left as pieces read from its glyphs */
function glyphBrackets(rows, dump, segs, words) {
  if (!dump || !rows.some(r => PIECE_RE.test(r))) return rows;
  const f = fit(rows, words); if (!f) return rows;
  rows = rows.slice();
  let gs = dump.map(glyph);
  const bars = (segs || []).filter(s => !s.wall && Math.abs(s.y1 - s.y0) < 1 && Math.abs(s.x1 - s.x0) >= 3).map(s => ({ x0: Math.min(s.x0, s.x1), x1: Math.max(s.x0, s.x1), y: (s.y0 + s.y1) / 2 }));
  /* (a stroke drawn at a slant or upright: a radical's, whose root the glyphs do not hold) */
  const strokes = (segs || []).filter(s => !s.wall && Math.abs(s.y1 - s.y0) >= 1);
  /* FIRST EACH BRACKET READ, innermost first, as one item: what it says and the glyphs it is */
  const read = [];
  for (const b of brackets(gs)) {
    const own = b.left.concat(b.right); if (own.some(g => gs.indexOf(g) < 0)) continue;
    const inside = gs.filter(g => own.indexOf(g) < 0 && cx(g) > b.x0 && cx(g) < b.x1 && cy(g) > b.y0 && cy(g) < b.y1);
    /* (a drawn root inside: its sign is no glyph, so its figures alone would say −3 for −√3; left to the rows' rules) */
    if (strokes.some(s => Math.max(s.x0, s.x1) > b.x0 && Math.min(s.x0, s.x1) < b.x1 && Math.max(s.y0, s.y1) > b.y0 && Math.min(s.y0, s.y1) < b.y1)) continue;
    const inBars = bars.filter(x => x.x0 >= b.x0 - 1 && x.x1 <= b.x1 + 1 && x.y > b.y0 && x.y < b.y1), inner0 = line(inside, inBars);
    /* A COLUMN OR A MATRIX (two lines or more, no bar between them): its lines by their baselines, each line's entries apart by a gap of a
       size, every line as many; one a line a column (⟦v⟧ round, ⟦m⟧ square, ⟦b⟧ braces), more a matrix ⟦x⟧, as the rows' rules write them */
    const grid = inner0 ? null : gridOf(inside, inBars), kindOf = { '(': 'v', '[': 'm', '{': 'b' };
    const inner = inner0 || (grid && (grid[0].length === 1 ? mk(kindOf[b.O], grid.map(r => r[0])) : mk('x', grid.map(r => r.join('\u241e'))))); if (!inner) continue;
    /* its power: smaller glyphs just right of its top right piece, raised to its top */
    const rt = b.right[0], powG = gs.filter(g => own.indexOf(g) < 0 && inside.indexOf(g) < 0 && !g.whole && g.x0 >= rt.x1 - 1 && g.x0 <= rt.x1 + b.size / 2 && cy(g) > b.y0 - b.size / 2 && cy(g) < b.y0 + (b.y1 - b.y0) / 3 && g.size < b.size);
    const pw = powG.length ? line(powG, []) : '';
    const all = own.concat(inside, powG), W = { c: (inner0 ? b.O + inner + b.C : inner) + (pw ? mk('p', [pw]) : ''), x0: b.left[0].x0, x1: Math.max(...all.map(g => g.x1)), y0: b.y0, y1: b.y1, size: b.size, base: null, whole: true, b, raw: [].concat(...all.map(g => g.raw)) };
    gs = gs.filter(g => all.indexOf(g) < 0).concat([W]); read.push(W);
  }
  /* THEN EACH READ BRACKET'S PLACE IN THE TEXT: its whole line where it reads as one (8300 Nov 2018 2H Q20's "2n²(3/n + n) + 6n(n² − 1)", the
     powers and brackets beside it set by the layout a row apart; 7367's "r = (5, 2, 11) + λ(2, −1, 3)", two brackets on one line): the glyphs and
     read brackets on the baseline of the words beside it, and those raised just off it, running on from it without a gap of two of its sizes,
     with nothing else printed in their box; else the bracket alone */
  for (const W of read.filter(x => gs.indexOf(x) >= 0).sort((p, q) => p.x0 - q.x0)) {
    if (gs.indexOf(W) < 0) continue;
    const b = W.b, mid = (b.y0 + b.y1) / 2, tries = [];
    const near = gs.filter(g => g !== W && !g.whole && g.size > b.size - b.size / 4 && Math.abs(cy(g) - mid) < b.size / 2 && (g.x0 >= W.x1 - 1 || g.x1 <= W.x0 + 1)).sort((p, q) => Math.min(Math.abs(p.x0 - W.x1), Math.abs(W.x0 - p.x1)) - Math.min(Math.abs(q.x0 - W.x1), Math.abs(W.x0 - q.x1)))[0];
    if (near) { const B = near.base, sz = near.size, onLine = g => g !== W && (g.whole ? Math.abs(cy(g) - mid) < b.size / 2 : Math.abs(g.base - B) <= sz / 4 || (g.size <= sz - sz / 8 && g.base < B - sz / 4 && g.base > B - sz));
      const cand = gs.filter(onLine), run = []; let lo = W.x0, hi = W.x1, grew = true, top = b.y0, bot = b.y1;
      while (grew) { grew = false; cand.forEach(g => { if (run.indexOf(g) < 0 && g.x1 >= lo - 2 * sz && g.x0 <= hi + 2 * sz) { run.push(g); lo = Math.min(lo, g.x0); hi = Math.max(hi, g.x1); if (g.whole) { top = Math.min(top, g.y0); bot = Math.max(bot, g.y1); } grew = true; } }); }
      const me = Object.assign({}, W, { base: B });
      const text = run.length ? line(run.map(g => (g.whole && !g.frac ? Object.assign({}, g, { base: B }) : g)).concat([me]), bars.filter(x => x.x0 >= lo - 1 && x.x1 <= hi + 1 && x.y > top && x.y < bot)) : null;
      /* (only a line that is all of what is printed in its box: a glyph above or below it in its span, a denominator or a limit, means it is
         not one line, and the bracket is read alone) */
      const stray = gs.some(g => g !== W && run.indexOf(g) < 0 && cx(g) > lo && cx(g) < hi && cy(g) > top - sz && cy(g) < bot + sz);
      if (text && !stray) tries.push({ said: text, items: run.concat([W]), X0: lo, X1: hi, y0: top, y1: bot }); }
    tries.push({ said: W.c, items: [W], X0: W.x0, X1: W.x1, y0: b.y0, y1: b.y1 });
    let T0 = null, hit = null;
    for (const T of tries) { if (hit) break;
      const want = bag([].concat(...T.items.map(g => g.raw))), r0 = Math.round(f.row(T.y0)), r1 = Math.round(f.row(T.y1)), c0 = Math.round(f.col(T.X0)), c1 = Math.round(f.col(T.X1));
      /* (the layout may set its rows out of order and apart: the smallest such rectangle, rows from a few above to several below) */
      for (let span = r1 - r0; span <= r1 - r0 + 8 && !hit; span++) for (let a = r0 - 4; a <= r0 + 2 && !hit; a++) for (const dc of [0, -1, 1, -2, 2, -3, 3, -4, 4]) for (let pad = 0; pad <= 3 && !hit; pad++) for (let more = 0; more <= 12 && !hit; more += 4) { if (hit) break;
        /* (and further right, where the layout pushed a power it sets on a row of its own: 7367 June 2025 2 Q9b's cube, fourteen columns off) */
        const z = a + span, from = Math.max(0, c0 + dc - pad), to = c1 + dc + pad + more + 1; if (a < 0 || z >= rows.length) continue;
        /* (never one that cuts a word: "x2" is the 2 of x², not the bracket's power printed above it) */
        const cuts = rows.slice(a, z + 1).some(s => (from > 0 && /\S/.test(s[from - 1] || '') && /\S/.test(s[from] || '')) || (/\S/.test(s[to - 1] || '') && /\S/.test(s[to] || '')));
        if (!cuts && bag([...rows.slice(a, z + 1).map(s => s.slice(from, to)).join('')]) === want) hit = { a, z, from, to }; }
      if (hit) T0 = T; }
    if (!hit) continue;
    const said = T0.said, X0 = T0.X0, X1 = T0.X1;
    /* written on the row that holds the glyph printed just after it on its line (or just before it), else the row with most words beside it */
    const level = g => Math.abs(cy(g) - mid) < b.size / 2 && T0.items.indexOf(g) < 0 && !g.whole;
    const nextG = gs.filter(g => level(g) && g.x0 >= X1 - 1 && g.x0 <= X1 + 4 * b.size).sort((p, q) => p.x0 - q.x0)[0], prevG = gs.filter(g => level(g) && g.x1 <= X0 + 1 && g.x1 >= X0 - 4 * b.size).sort((p, q) => q.x1 - p.x1)[0];
    let host = -1;
    for (let r = hit.a; r <= hit.z && host < 0; r++) if (nextG && rows[r].slice(hit.to).trimStart()[0] === nextG.c) host = r;
    for (let r = hit.a; r <= hit.z && host < 0; r++) if (prevG && rows[r].slice(0, hit.from).trimEnd().slice(-1) === prevG.c) host = r;
    if (host < 0) { let most = 0; host = Math.round((hit.a + hit.z) / 2); for (let r = hit.a; r <= hit.z; r++) { const n = (rows[r].slice(0, hit.from) + rows[r].slice(hit.to)).replace(/\s+/g, '').length * 2 + rows[r].slice(hit.from, hit.to).replace(/\s+/g, '').length; if (n > most) { most = n; host = r; } } }
    /* (begun where the host row's own text began inside it: the spaces the layout set before it kept) */
    const lsp0 = ((rows[host] || '').slice(hit.from, hit.to).match(/^ */) || [''])[0].length, lsp = lsp0 < hit.to - hit.from ? lsp0 : 0;
    for (let r = hit.a; r <= hit.z; r++) rows[r] = rows[r].slice(0, hit.from) + ' '.repeat(Math.max(0, Math.min(rows[r].length, hit.to) - hit.from)) + rows[r].slice(hit.to);
    const F = hit.from + lsp;
    const s = rows[host].padEnd(F), room = (s.slice(F).match(/^ */) || [''])[0].length;
    /* (in the rectangle's width, so the columns of the rows around it still line up, or longer with the spaces after it kept) */
    const lead = F > 0 && /\S/.test(s[F - 1]) ? ' ' : '', w = hit.to - F, put = lead + said;
    const after = (s.slice(hit.to).match(/^ */) || [''])[0].length, tail = s.slice(hit.to + after);
    rows[host] = (put.length <= w ? s.slice(0, F) + put.padEnd(w) + s.slice(hit.to) : s.slice(0, F) + put + ' '.repeat(tail ? Math.max(1, after) : 0) + tail).replace(/\s+$/, '');
    gs = gs.filter(g => T0.items.indexOf(g) < 0);
  }
  return rows;
}
module.exports = { PIECE_RE, linFit, glyphBrackets, line, brackets, fit, glyph };
