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
      const over = items.filter(g => cx(g) >= b.x0 && cx(g) <= b.x1 && g.y1 <= b.y + g.size / 4 && cy(g) < b.y), under = items.filter(g => cx(g) >= b.x0 && cx(g) <= b.x1 && g.y0 >= b.y - g.size / 4 && cy(g) > b.y);
      if (!over.length || !under.length) return;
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
    if (binary || (last && (last.binary || last.c === ',')) || (last && !sign && !last.sign && g.x0 - last.x1 > big / 4)) out.push(' ');
    out.push(g.c); last = Object.assign({}, g, { sign, binary });
  }
  if (flush() === false) return null;
  return out.join('').replace(/\s+/g, ' ').trim();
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
  for (const b of brackets(gs)) {
    const own = b.left.concat(b.right); if (own.some(g => gs.indexOf(g) < 0)) continue;
    const inside = gs.filter(g => own.indexOf(g) < 0 && cx(g) > b.x0 && cx(g) < b.x1 && cy(g) > b.y0 && cy(g) < b.y1);
    const inner = line(inside, bars.filter(x => x.x0 >= b.x0 - 1 && x.x1 <= b.x1 + 1 && x.y > b.y0 && x.y < b.y1)); if (!inner) continue;
    /* its power: smaller glyphs just right of its top right piece, raised to its top */
    const rt = b.right[0], powG = gs.filter(g => own.indexOf(g) < 0 && inside.indexOf(g) < 0 && g.x0 >= rt.x1 - 1 && g.x0 <= rt.x1 + b.size / 2 && cy(g) > b.y0 - b.size / 2 && cy(g) < b.y0 + (b.y1 - b.y0) / 3 && g.size < b.size);
    const pw = powG.length ? line(powG, []) : '';
    const said = b.O + inner + b.C + (pw ? mk('p', [pw]) : ''), all = own.concat(inside, powG), want = bag([].concat(...all.map(g => g.raw)));
    /* the rectangle of the layout text holding exactly its characters, near where the fit puts it */
    const X1 = Math.max(...all.map(g => g.x1)), r0 = Math.round(f.row(b.y0)), r1 = Math.round(f.row(b.y1)), c0 = Math.round(f.col(b.left[0].x0)), c1 = Math.round(f.col(X1));
    let hit = null;
    /* (the layout may set its rows out of order and apart: the smallest such rectangle, rows from a few above to several below) */
    for (let span = r1 - r0; span <= r1 - r0 + 8 && !hit; span++) for (let a = r0 - 4; a <= r0 + 2 && !hit; a++) for (let dc = -4; dc <= 4 && !hit; dc++) for (let pad = 0; pad <= 3 && !hit; pad++) {
      const z = a + span, from = Math.max(0, c0 + dc - pad), to = c1 + dc + pad + 1; if (a < 0 || z >= rows.length) continue;
      if (bag([...rows.slice(a, z + 1).map(s => s.slice(from, to)).join('')]) === want) hit = { a, z, from, to }; }
    if (!hit) continue;
    /* written on the row that holds the glyph printed just after it on its line (or just before it), else the row with most words beside it */
    const mid = (b.y0 + b.y1) / 2, level = g => Math.abs(cy(g) - mid) < b.size / 2 && all.indexOf(g) < 0 && !g.whole;
    const nextG = gs.filter(g => level(g) && g.x0 >= X1 - 1).sort((p, q) => p.x0 - q.x0)[0], prevG = gs.filter(g => level(g) && g.x1 <= b.left[0].x0 + 1).sort((p, q) => q.x1 - p.x1)[0];
    let host = -1;
    for (let r = hit.a; r <= hit.z && host < 0; r++) if (nextG && rows[r].slice(hit.to).trimStart()[0] === nextG.c) host = r;
    for (let r = hit.a; r <= hit.z && host < 0; r++) if (prevG && rows[r].slice(0, hit.from).trimEnd().slice(-1) === prevG.c) host = r;
    if (host < 0) { let most = 0; host = Math.round((hit.a + hit.z) / 2); for (let r = hit.a; r <= hit.z; r++) { const n = (rows[r].slice(0, hit.from) + rows[r].slice(hit.to)).replace(/\s+/g, '').length; if (n > most) { most = n; host = r; } } }
    for (let r = hit.a; r <= hit.z; r++) rows[r] = rows[r].slice(0, hit.from) + ' '.repeat(Math.max(0, Math.min(rows[r].length, hit.to) - hit.from)) + rows[r].slice(hit.to);
    const s = rows[host].padEnd(hit.from), room = (s.slice(hit.from).match(/^ */) || [''])[0].length;
    /* (in the rectangle's width, so the columns of the rows around it still line up, or longer with the spaces after it kept) */
    const lead = hit.from > 0 && /\S/.test(s[hit.from - 1]) ? ' ' : '', w = hit.to - hit.from, put = lead + said;
    const after = (s.slice(hit.to).match(/^ */) || [''])[0].length, tail = s.slice(hit.to + after);
    rows[host] = (put.length <= w ? s.slice(0, hit.from) + put.padEnd(w) + s.slice(hit.to) : s.slice(0, hit.from) + put + ' '.repeat(tail ? Math.max(1, after) : 0) + tail).replace(/\s+$/, '');
    /* read: its glyphs one item now, for a bracket around it */
    gs = gs.filter(g => all.indexOf(g) < 0).concat([{ c: said, x0: b.left[0].x0, x1: X1, y0: b.y0, y1: b.y1, size: b.size, base: null, whole: true, raw: [].concat(...all.map(g => g.raw)) }]);
  }
  return rows;
}
module.exports = { PIECE_RE, linFit, glyphBrackets, line, brackets, fit, glyph };
