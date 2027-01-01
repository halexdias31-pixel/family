/* @family. — tools/lib/paper-maths.js A PAPER'S MATHS, READ FROM WHERE IT IS PRINTED (owner, 6 Dec: past-paper maths broke at import -- a column
   vector's brackets showed as boxes, a cube root read "3 64"). pdftotext -layout keeps each character where the page prints it, so what a
   page stacks is still stacked in its text: these rules read that layout back into maths, the same for every board and paper, never per paper.
   - BRACKET PIECES: Symbol and MT Extra draw a tall bracket from private-use pieces (U+F8EB top, F8EC middle, F8ED bottom ...). A top and
     bottom piece in the same columns, a few rows apart, with their right-hand pieces, are a column vector (or a stacked bracket): its rows
     are its entries, written on the row its middle sits on. Any piece left over becomes the Unicode bracket piece it draws (⎛ ⎜ ⎝ ...), and
     Symbol's other private-use letters (U+F020-F0FF) their Unicode characters, so no private-use glyph reaches a page.
   - FRACTIONS: a numerator printed on the row above a row of words and its denominator on the row below, centred on each other, with the
     words' row blank between them, is one fraction on that row.
   - POWERS: a row of nothing but short raised tokens, each just right of a term on the row below, is that row's powers.
   - ROOTS (with the page's positions, pdftotext -bbox): a small figure set just left of a number and level with its top is a root's index
     ("3 64" printed as the cube root of 64); the radical itself is a drawn line the text never holds.
   Each is written as a marker (⟦f:3␟64⟧) that words keep as text; html() makes it the site's markup (inline-styled spans, <sup>), so it
   survives the safe-HTML pass and needs no stylesheet. Checked by tools/checks/paper-maths.js. because: owner (nothing hand-typed: a rule) */
'use strict';
const PATH_PT_SRC = /[ML]\s*([-\d.e]+)\s+([-\d.e]+)/; /* one M or L point of an SVG path */
const NOT_LINE_PATH = /[^MLZ\s\d.eE+-]/; /* anything but straight lines in a path */
const MARK_ANY_RE = /\u27e6[a-z]:([^\u27e6\u27e7]*)\u27e7/g;
const MARK_KIND_RE = /⟦([fvmbpqrsdax]):([^⟦⟧]*)⟧/g;
const NON_ALNUM = /[^0-9A-Za-z]/;
const SHORT_LABEL_RE = /^[\u2212\-]?(?:\d{1,3}|[a-z])$/; /* said once (tools/ssot-audit.js) */
const SEP = '␟', OPEN = '⟦', SHUT = '⟧';
const mark = (k, parts) => OPEN + k + ':' + parts.join(SEP) + SHUT;

/* nothing but a bracket's middle pieces (and spaces) */
const MIDS_ONLY_RE = /^[\s\uf8ec\uf8ef\uf8f2\uf8f4\uf8f7\uf8fa\uf8fd]*$/;
/* THE PIECES: left/right x top/middle/bottom, and the Unicode piece each draws */
const PIECE = { '\uf8eb': '⎛', '\uf8ec': '⎜', '\uf8ed': '⎝', '\uf8f6': '⎞', '\uf8f7': '⎟', '\uf8f8': '⎠',
  '\uf8ee': '⎡', '\uf8ef': '⎢', '\uf8f0': '⎣', '\uf8f9': '⎤', '\uf8fa': '⎥', '\uf8fb': '⎦',
  '\uf8f1': '⎧', '\uf8f2': '⎨', '\uf8f3': '⎩', '\uf8fc': '⎫', '\uf8fd': '⎬', '\uf8fe': '⎭', '\uf8f4': '⎪',
  '\uf8e5': '⎷', '\uf8e6': '⏐', '\uf8e7': '⎯', '\uf8e8': '®', '\uf8e9': '©', '\uf8ea': '™', '\uf8f5': '⎮' };
/* a left piece's family: [top, middle, bottom] and its right-hand partner's */
/* (the same pieces as Symbol's own codes, U+F0E6..F0FE, where a PDF's font keeps them there) */
const FAMILY = [['\uf8eb\uf8ec\uf8ed', '\uf8f6\uf8f7\uf8f8'], ['\uf8ee\uf8ef\uf8f0', '\uf8f9\uf8fa\uf8fb'], ['\uf8f1\uf8f2\uf8f3', '\uf8fc\uf8fd\uf8fe'],
  ['\uf0e6\uf0e7\uf0e8', '\uf0f6\uf0f7\uf0f8'], ['\uf0e9\uf0ea\uf0eb', '\uf0f9\uf0fa\uf0fb'], ['\uf0ec\uf0ed\uf0ee', '\uf0fc\uf0fd\uf0fe']];
/* Symbol font's private-use letters (U+F0xx = Symbol code xx): the ones a maths paper prints */
const SYMBOL = { 0x20: ' ', 0x22: '∀', 0x24: '∃', 0x27: '∋', 0x2a: '∗', 0x2b: '+', 0x2d: '−', 0x3c: '<', 0x3d: '=', 0x3e: '>',
  0x40: '≅', 0x44: 'Δ', 0x46: 'Φ', 0x47: 'Γ', 0x4c: 'Λ', 0x50: 'Π', 0x51: 'Θ', 0x53: 'Σ', 0x57: 'Ω', 0x5e: '⊥',
  0x61: 'α', 0x62: 'β', 0x63: 'χ', 0x64: 'δ', 0x65: 'ε', 0x66: 'φ', 0x67: 'γ', 0x68: 'η', 0x69: 'ι', 0x6a: 'ϕ',
  0x6b: 'κ', 0x6c: 'λ', 0x6d: 'μ', 0x6e: 'ν', 0x70: 'π', 0x71: 'θ', 0x72: 'ρ', 0x73: 'σ', 0x74: 'τ', 0x75: 'υ',
  0x77: 'ω', 0x78: 'ξ', 0x79: 'ψ', 0x7a: 'ζ', 0x7c: '|', 0x7e: '∼', 0xa2: '′', 0xa3: '≤', 0xa5: '∞',
  0xab: '↔', 0xac: '←', 0xad: '↑', 0xae: '→', 0xaf: '↓', 0xb0: '°', 0xb1: '±', 0xb2: '″', 0xb3: '≥', 0xb4: '×',
  0xb5: '∝', 0xb6: '∂', 0xb7: '•', 0xb8: '÷', 0xb9: '≠', 0xba: '≡', 0xbb: '≈', 0xbc: '…', 0xc6: '∅', 0xc7: '∩',
  0xc8: '∪', 0xc9: '⊃', 0xca: '⊇', 0xcc: '⊂', 0xcd: '⊆', 0xce: '∈', 0xcf: '∉', 0xd0: '∠', 0xd6: '√', 0xd7: '⋅',
  0xd8: '¬', 0xd9: '∧', 0xda: '∨', 0xdb: '⇔', 0xde: '⇒', 0xe1: '\u2329', 0xe5: '\u2211', 0xf1: '\u232a', 0xf2: '\u222b',
  0x21: '!', 0x23: '#', 0x25: '%', 0x2c: ',', 0x2e: '.', 0x2f: '/', 0x3a: ':', 0x3b: ';', 0x3f: '?', 0x5f: '_',
  0x30: '0', 0x31: '1', 0x32: '2', 0x33: '3', 0x34: '4', 0x35: '5', 0x36: '6', 0x37: '7', 0x38: '8', 0x39: '9',
  0x28: '(', 0x29: ')', 0x5b: '[', 0x5d: ']', 0x7b: '{', 0x7d: '}', /* (Symbol's braces, 30 Dec: Edexcel 9MA0 June 2024's critical regions, "{X = 0} ∪ {X ≥ 9}", withheld in their keys for a lost glyph) */ 0x5c: '\u2234', 0x4b: '\u039a', 0x55: '\u03a5', 0xa1: '\u03d2', 0xc4: '\u2297', 0xc5: '\u2295', 0xdf: '\u21d3', 0xe0: '\u25ca',
  /* THE REST OF SYMBOL'S OWN ENCODING (Adobe's Symbol encoding, the font's standard table; 30 Dec, live keys "x = 3x \uf0dc x = 3" withheld):
     its other Greek capitals, arrows and signs. (0x26, its ampersand, is left: a paper that names Symbol where MT Extra was meant prints
     "&" for a recurring dot, so its key stays withheld rather than read wrong) */
  0x41: '\u0391', 0x42: '\u0392', 0x43: '\u03a7', 0x45: '\u0395', 0x48: '\u0397', 0x49: '\u0399', 0x4a: '\u03d1', 0x4d: '\u039c', 0x4e: '\u039d',
  0x4f: '\u039f', 0x52: '\u03a1', 0x54: '\u03a4', 0x56: '\u03c2', 0x58: '\u039e', 0x59: '\u03a8', 0x5a: '\u0396', 0x76: '\u03d6',
  0xa4: '\u2044', 0xa6: '\u0192', 0xa7: '\u2663', 0xa8: '\u2666', 0xa9: '\u2665', 0xaa: '\u2660', 0xbf: '\u21b5',
  0xc0: '\u2135', 0xc1: '\u2111', 0xc2: '\u211c', 0xc3: '\u2118', 0xcb: '\u2284', 0xd1: '\u2207', 0xd2: '\u00ae', 0xd3: '\u00a9', 0xd4: '\u2122', 0xd5: '\u220f',
  0xdc: '\u21d0', 0xdd: '\u21d1', 0xe2: '\u00ae', 0xe3: '\u00a9', 0xe4: '\u2122',
  /* Symbol's omicron, printed raised, is the degree sign the paper means */
  0x6f: '\u00b0',
  0xe6: '\u239b', 0xe7: '\u239c', 0xe8: '\u239d', 0xe9: '\u23a1', 0xea: '\u23a2', 0xeb: '\u23a3', 0xec: '\u23a7', 0xed: '\u23a8', 0xee: '\u23a9', 0xef: '\u23aa',
  0xf3: '\u2320', 0xf4: '\u23ae', 0xf5: '\u2321', 0xf6: '\u239e', 0xf7: '\u239f', 0xf8: '\u23a0', 0xf9: '\u23a4', 0xfa: '\u23a5', 0xfb: '\u23a6', 0xfc: '\u23ab', 0xfd: '\u23ac', 0xfe: '\u23ad' };
/* a left top piece's bottom piece and its right-hand partner's top and bottom */
const STACK_OF = { '\uf8eb': ['\uf8ed', '\uf8f6', '\uf8f8'], '\uf8ee': ['\uf8f0', '\uf8f9', '\uf8fb'], '\uf8f1': ['\uf8f3', '\uf8fc', '\uf8fe'] };
/* a matrix's cells within a row: a second separator (its rows apart by SEP) */
const COL = '\u241e';
const PUA = require('./site-re.js')('js/shared-lost.js', 'LOST_GLYPH_'), flatW = s => String(s).replace(/[\s\u2212-]+/g, '');

/* ---------- COLUMN VECTORS AND STACKED BRACKETS ---------- */
function vectors(rows, bars, d) {
  rows = rows.slice();
  for (const [L, R] of FAMILY) {
    for (let r = 0; r < rows.length; r++) {
      /* right to left, so a vector rewritten on its row never moves the columns of one still to read */
      let c = rows[r].length;
      while (c >= 0 && (c = rows[r].lastIndexOf(L[0], c)) !== -1) {
        const right = rows[r].indexOf(R[0], c + 1);
        /* its bottom piece: the next rows, near the same column (layout may set it up to five columns off where it squeezes a row) */
        let b = -1, bc = -1;
        /* (where a row of brackets is squeezed, each bottom piece drifts further right: the i-th top piece on its row is the i-th bottom
           piece on the first row below with as many, when it lies within a few columns) */
        { const at = (s0, ch) => [...s0].map((x, i) => (x === ch ? i : -1)).filter(i => i >= 0), tops = at(rows[r], L[0]), i = tops.indexOf(c);
          for (let k = r + 1; k <= r + 5 && k < rows.length && b < 0; k++) { const bots = at(rows[k], L[2]); if (bots.length && bots.length === tops.length && Math.abs(bots[i] - c) <= 8) { b = k; bc = bots[i]; } } }
        for (let k = r + 1; k <= r + 5 && k < rows.length && b < 0; k++) {
          for (let d = 0; d <= 3 && b < 0; d++) [c + d, c - d].forEach(x => { if (b < 0 && rows[k][x] === L[2]) { b = k; bc = x; } });
          /* a row with none of the bracket's pieces near the column ends the search */
          /* (a row the layout slipped in between, blank at the bracket, does not) */
          if (b < 0 && ![...rows[k].slice(Math.max(0, c - 5), c + 6)].some(ch => L.includes(ch)) && !blank(rows[k], Math.max(0, c - 1), c + 2)) break;
        }
        const bRight = b < 0 ? -1 : rows[b].indexOf(R[2], bc + 1);
        if (right < 0 || b < 0 || bRight < 0) { c--; continue; }
        /* the entries: what each row holds between its left and right pieces */
        /* (a middle row squeezed as its bottom row was: the i-th middle piece on a row with as many as the top row, near the column. 7367
           June 2025 2 Q1's second vector, its middle piece four columns left of its top. tools/checks/bracket-squeezed.js) */
        const nth = k => { const ms = [...rows[k]].map((x, j) => (x === L[1] ? j : -1)).filter(j => j >= 0), tops = [...rows[r]].map((x, j) => (x === L[0] ? j : -1)).filter(j => j >= 0), i = tops.indexOf(c);
          return ms.length === tops.length && Math.abs(ms[i] - c) <= 8 ? ms[i] : -1; };
        const seg = k => { const s = rows[k], near = [...s].findIndex((ch, i) => i >= c - 3 && i <= c + 3 && L.includes(ch)), from = k === r ? c : k === b ? bc : near >= 0 ? near : nth(k);
          /* (a row the layout squeezed, holding only pieces near the column, is an empty one: its lone pieces are cleared below) */
          if (from < 0) return blank(s, Math.max(0, c - 1), c + 2) || (k !== r && k !== b && MIDS_ONLY_RE.test(s.slice(Math.max(0, c - 6), c + 7))) ? { from: c, to: c, inner: '' } : null; let to = from + 1; while (to < s.length && !R.includes(s[to])) to++;
          if (to >= s.length) return null; let end = to; while (end + 1 < s.length && R.includes(s[end + 1])) end++;
          return { from, to: end + 1, inner: s.slice(from, to).replace(new RegExp('[' + L + ']', 'g'), '').trim() }; };
        const segs = []; for (let k = r; k <= b; k++) segs.push(seg(k));
        /* (a middle row whose right piece the layout set on the bottom row, beside the bottom's own, "⎟⎠": the middle runs to its row's end.
           AQA 8300 Nov 2018 2H Q11. tools/checks/bracket-alternating.js) */
        if (b === r + 2 && !segs[1] && segs[0] && segs[2] && rows[b][bRight - 1] === R[1]) { const s1 = rows[r + 1], from = [...s1].findIndex((ch, i) => i >= c - 3 && i <= c + 3 && ch === L[1]);
          if (from >= 0) segs[1] = { from, to: s1.trimEnd().length, inner: s1.slice(from + 1).trim() }; }
        if (segs.some(s => !s)) { c--; continue; }
        /* AN ALTERNATING SUM OF FRACTIONS IN TALL BRACKETS ("4(1 − 22/57 + 22/85 − …)": 8300 Nov 2018 2H Q11): the middle a leading term
           then signs only, as many figures above and below as it has signs, each sign's fraction the next figure over the next figure */
        { const mid = /^([\u2212\-+]?[0-9A-Za-z.]{1,6})?((?:\s*[+\u2212\-\u2013])+)$/.exec(segs.length === 3 ? segs[1].inner : ''), tops = segs[0] && segs[0].inner.split(/\s+/).filter(Boolean), bots = segs[2] && segs[2].inner.split(/\s+/).filter(Boolean);
          const signs = mid ? mid[2].replace(/\s/g, '').split('') : [];
          if (L[0] === '\uf8eb' && signs.length >= 2 && tops.length === signs.length && bots.length === signs.length && tops.concat(bots).every(e => /^[0-9A-Za-z.]{1,6}$/.test(e))) {
            const said = '(' + (mid[1] ? mid[1] + ' ' : '') + signs.map((g, i) => (g === '+' ? '+' : '\u2212') + ' ' + mark('f', [tops[i], bots[i]])).join(' ') + ')';
            for (let k = r; k <= b; k++) { const g = segs[k - r]; rows[k] = rows[k].slice(0, g.from) + (k === r + 1 ? said : ' '.repeat(Math.max(0, g.to - g.from))) + rows[k].slice(g.to); }
            rows[b] = [...rows[b]].map((ch, i) => (i >= segs[2].from && i <= bRight && R.includes(ch) ? ' ' : ch)).join('');
            c--; continue; } }
        /* A DRAWN RADICAL INSIDE IS NEVER DROPPED (31 Dec: AQA 7367 June 2025 2 Q13's M = [[1, −√3], [√3, 1]], its roots drawn as strokes
           the rows do not hold: rebuilt, it would read −3 and 3): a bracket whose rows hold a drawn root not yet read is left as it is */
        /* (each such root is first written where it stands, over the figures it covers, on the row the page's positions put it: then the
           bracket is read with its roots; a root not found there leaves the bracket as it is) */
        if (d && d.rowAt) { const inRange = (d.roots || []).filter(x => !x.done && (z => z >= r && z <= b)(Math.round(d.rowAt(x.y))));
          if (inRange.length) { const keep = rows.slice(); let ok = true;
            inRange.forEach(x => { if (!ok) return; if (!x.under || !x.under.length) { ok = false; return; } const k = Math.min(b, Math.max(r, Math.round(d.rowAt(x.y)))), body = x.under.map(reEsc).join('\\s{0,3}');
              const re = new RegExp('(' + (x.before ? reEsc(x.before) + '\\s*' : '(?:^|\\s|[' + L + '])') + ')' + body + (x.after ? '(?=\\s*' + reEsc(x.after) + ')' : '(?=\\s*(?:[' + R + ']|$))'));
              const m = re.exec(rows[k]); if (!m || x.index) { ok = false; return; }
              const at = m.index + m[1].length, said = mark('s', [x.under.join(' ')]), end = m.index + m[0].length, rest = rows[k].slice(end), sp = /^ */.exec(rest)[0].length;
              rows[k] = rows[k].slice(0, at) + said + rest.slice(Math.max(0, Math.min(sp - 1, said.length - (end - at)))); });
            if (!ok) { rows.splice(0, rows.length, ...keep); c--; continue; }
            inRange.forEach(x => { x.done = true; });
            segs.length = 0; for (let k = r; k <= b; k++) segs.push(seg(k));
            if (segs.some(s => !s)) { c--; continue; } } }
        const entries = segs.map(s => s.inner.replace(/\s*−\s*/g, '−').replace(/\s+/g, ' ')).filter(Boolean);
        /* A POINT OF FRACTIONS IN TALL BRACKETS (22 Dec: AQA's "(−1/2, −1/8)" read as three rows of pieces): three rows, the middle holding only
           signs and commas (and a whole number's own figure), top and bottom as many figures as it has places for fractions, each place its signed fraction, numerator over denominator */
        /* (and one signed fraction alone, its middle a sign only: a scheme's exponent "i(−3π/4)", 22 Dec: AQA 7367) */
        if (segs.length === 3 && L[0] === '\uf8eb' && (/^[\s\u2212\-\u2013,\d]*,[\s\u2212\-\u2013,\d]*$/.test(segs[1].inner) || /^\s*[\u2212\-\u2013]\s*$/.test(segs[1].inner))) {
          const m = segs[1], cut = [m.from]; for (let i = m.from; i < m.to; i++) if (rows[r + 1][i] === ',') cut.push(i); cut.push(m.to);
          const nums = k => [...rows[k].slice(0, segs[k - r].to).matchAll(/\d{1,4}[\u03c0\u03b8]?|[\u03c0\u03b8]/g)].filter(x => x.index >= segs[k - r].from).map(x => ({ from: x.index, to: x.index + x[0].length, t: x[0] }));
          const T = nums(r), B = nums(b);
          /* (a place whose middle holds its own figure, "(−1, −1/3)", is a whole number: the fractions fill the others) */
          const place = i => rows[r + 1].slice(cut[i] + (i ? 1 : 0), cut[i + 1]), whole = i => /\d/.test(place(i)), fr = cut.slice(1).map((v, i) => i).filter(i => !whole(i));
          if (fr.length && T.length === fr.length && B.length === T.length) { /* (in order: the layout may set a row a column off, so place i takes the i-th figure above and below) */
            const said = '(' + cut.slice(1).map((v, i) => { const sg = /[\u2212\-\u2013]/.test(place(i)) ? '\u2212' : ''; if (whole(i)) return sg + place(i).replace(/[^\d.]/g, ''); const j = fr.indexOf(i); return sg + mark('f', [T[j].t, B[j].t]); }).join(', ') + ')';
            for (let k = r; k <= b; k++) { const g = segs[k - r]; rows[k] = rows[k].slice(0, g.from) + (k === r + 1 ? said : ' '.repeat(g.to - g.from)) + rows[k].slice(g.to); }
            c--; continue; } }
        /* each entry one term ("−4", "2a", "0.5"): a bracket holding a sum or an equation is not rebuilt (its pieces become Unicode pieces) */
        /* (or each a short sum of terms, "2 + 3λ", "1−μ": a line's or plane's column vector, 22 Dec: AQA 7367's scheme; never a row of several
           entries, which a matrix sets apart) */
        const term = e => /^[\u2212\-+]?(?:[0-9A-Za-z.\/\u03b8\u03c0\u03bb\u03bc]{1,8}|\d{0,2}\u27e6s:[0-9A-Za-z]{1,4}\u27e7)$/.test(e), sum = e => /^[\u2212\-+]?[0-9A-Za-z.\u03bb\u03bc]{1,6}(?: ?[+\u2212] ?[0-9A-Za-z.\u03bb\u03bc]{1,6}){1,2}$/.test(e);
        /* A MATRIX (22 Dec: AQA 7367's scheme, "⎡1 1 2⎤ ⎢0 1 0⎥ ⎣3 1 1⎦" left as pieces): every row as many entries, two or more, set apart by
           spaces; a sign spaced on both sides joins its neighbours into one entry ("8c − 6"), a sign against its figure starts one ("−6") */
        const cellsOf = t => [].concat(...String(t).trim().split(/\s{3,}/).map(g => cellsOf1_(g.replace(/^([+\u2212\-\u2013])\s+/, '$1')))); const cellsOf1_ = t => { const out = []; let join = false; String(t).replace(/[\-\u2013]/g, '\u2212').trim().split(/\s+/).filter(Boolean).forEach(w => {
          if (/^[+\u2212]$/.test(w) && out.length) { out[out.length - 1] += ' ' + w; join = true; } else if (join) { out[out.length - 1] += ' ' + w; join = false; } else out.push(w); }); return out; };
        const grid = segs.map(x => x.inner).filter(Boolean).map(cellsOf), cols = grid.length ? grid[0].length : 0;
        if (grid.length >= 2 && cols >= 2 && grid.every(g => g.length === cols && g.every(e => term(e) || sum(e)))) {
          const said = mark('x', grid.map(g => g.join(COL))), host = r + Math.floor((b - r) / 2) + ((b - r) % 2 ? 1 : 0);
          for (let k = r; k <= b; k++) { const g = segs[k - r]; rows[k] = rows[k].slice(0, g.from) + (k === host ? said : ' '.repeat(g.to - g.from)) + rows[k].slice(g.to);
            /* (a middle piece the layout set beside the bottom one on its row, "⎢⎣ 3 1 ⎦⎥": the bracket's too, cleared with it) */
            /* (and any piece of the bracket's family left on its rows between its columns, a piece or two either side: 31 Dec, 7367 Q13's
               middle row "M = ⎢ … ⎥" kept its pair, its top and bottom set three columns right of it) */
            const lo = Math.min(...segs.map(x => x.from)) - 4, hi = Math.max(...segs.map(x => x.to)) + 2 + (k === host ? Math.max(0, said.length - (g.to - g.from)) : 0);
            rows[k] = [...rows[k]].map((ch, i) => (i >= lo && i <= hi && (L + R).indexOf(ch) !== -1 ? ' ' : ch)).join(''); }
          c--; continue; }
        /* A SUM ENDING ON A FRACTION IN TALL BRACKETS (31 Dec: AQA 8300 June 2024 2H Q19a "2x²(6 − 5/x) – 6x(3 + 7/x)" left as bracket pieces,
           withheld as flattened maths): three rows, the middle a term and a sign, top and bottom one term each that a drawn bar or their
           places over and under each other make a fraction: one bracket, its sum then the fraction */
        /* (and a set in tall braces whose middle ends on a relation, "{k : k ≥ −8/5}": 7367 June 2025 2 Q10b. tools/checks/bracket-squeezed.js) */
        const REL_MID = /^(?:[A-Za-z] ?: ?)?[\u2212\-+]?[0-9A-Za-z.\u03c0]{1,6} ?[<>\u2264\u2265=] ?[\u2212\-\u2013]?$/;
        if (segs.length === 3 && (L[0] === '\uf8eb' || L[0] === '\uf8f1') && entries.length === 3 && term(entries[0]) && term(entries[2]) && (L[0] === '\uf8eb' && /^[\u2212\-+]?[0-9A-Za-z.\u03c0]{1,6} ?[+\u2212\-\u2013]$/.test(entries[1]) || REL_MID.test(entries[1]))
          && (!bars || !bars.length || bars.some(x => flatW(x.n) === flatW(entries[0]) && flatW(x.d) === flatW(entries[2])))) {
          const rel = REL_MID.test(entries[1]), said = (L[0] === '\uf8f1' ? '{' : '(') + (rel ? entries[1].replace(/ ?([<>\u2264\u2265=]) ?([\u2212\-\u2013]?)$/, (m0, q, sg) => ' ' + q + ' ' + (sg ? '\u2212' : '')) : entries[1].replace(/ ?([+\u2212\-\u2013])$/, ' $1 ')) + mark('f', [entries[0], entries[2]]) + (L[0] === '\uf8f1' ? '}' : ')');
          for (let k = r; k <= b; k++) { const g = segs[k - r]; rows[k] = rows[k].slice(0, g.from) + (k === r + 1 ? said : ' '.repeat(g.to - g.from)) + rows[k].slice(g.to); }
          c--; continue; }
        if (!entries.length || entries.some(e => !term(e) && !sum(e))) { c--; continue; }
        /* written where its middle sits; the other rows' pieces become blanks */
        const host = r + Math.floor((b - r) / 2) + ((b - r) % 2 ? 1 : 0), kind = /[\uf8eb\uf0e6]/.test(L[0]) ? 'v' : /[\uf8ee\uf0e9]/.test(L[0]) ? 'm' : 'b';
        /* a column is printed top to bottom: its first entry on the top piece's row and its last on the bottom's. A tall bracket whose words sit
           on its middle row is a bracket around one line, with what its top row holds raised: "(2⁹)" */
        /* two entries with a drawn bar between them are a fraction in brackets, not a vector: "(5/7)" */
        const fr = bars && entries.length === 2 && bars.find(x => flatW(x.n) === flatW(entries[0]) && flatW(x.d) === flatW(entries[1]));
        const one = !segs[0].inner || !segs[segs.length - 1].inner || fr, O = { v: '(', m: '[', b: '{' }[kind], C = { v: ')', m: ']', b: '}' }[kind];
        /* a bracket's power: a short raised word on one of the two rows above it, just right of its top-right piece: "(5/7)⁻²" */
        let pow = '';
        if (one) for (let k = r - 1; k >= Math.max(0, r - 2) && !pow; k--) { const w = runs(rows[k]).find(x => x.from >= right + 1 && x.from <= right + 6 && SHORT_LABEL_RE.test(x.t));
          if (w && blank(rows[k], Math.max(0, right - 2), w.from)) { pow = mark('p', [w.t]); rows[k] = put(rows[k], w.from, w.to, ' '.repeat(w.to - w.from)); } }
        const said = (fr ? '(' + mark('f', entries) + ')' : one ? O + segs.slice(1, -1).map(x => x.inner).filter(Boolean).join(' ') + (segs[0].inner ? mark('p', [segs[0].inner]) : '') + C : mark(kind, entries)) + pow;
        for (let k = r; k <= b; k++) { const s = segs[k - r], text = k === host ? said : ' '.repeat(s.to - s.from);
          rows[k] = rows[k].slice(0, s.from) + text + rows[k].slice(s.to); }
        c--;
      }
    }
  }
  /* a row of nothing but a bracket's middle pieces says nothing once its brackets are read: cleared */
  return rows.map(x => (/[\uf8ec\uf8ef\uf8f2\uf8f4\uf8f7\uf8fa\uf8fd]/.test(x) && MIDS_ONLY_RE.test(x) ? '' : x));
}

/* ---------- FRACTIONS AND POWERS, from rows above and below ---------- */
/* a row's runs of text: words set at most two spaces apart */
const runs = s => { const out = [], re = /\S+(?: {1,2}\S+)*/g; let m; while ((m = re.exec(s))) out.push({ from: m.index, to: m.index + m[0].length, t: m[0] }); return out; };
/* a run of maths: short, of figures, letters and signs; a marker already written in it counts as its content */
const mathy = t0 => { const t = String(t0).replace(MARK_ANY_RE, (m, b) => b.split(SEP).join('')); return t.length <= 14 && /^[0-9A-Za-z.,+\u2212\-()\u00d7\u00f7 \u03b8\u03c0\u221a]+$/.test(t) && !/[A-Za-z]{4,}/.test(t) && t.indexOf(OPEN) === -1; };
/* a run's centre as printed: a marker counts as its content's width (a root written over "3" is still one figure wide) */
const printedW = t => { let u = String(t); for (let k = 0; k < 4; k++) u = u.replace(/\u27e6([a-z]):([^\u27e6\u27e7]*)\u27e7/g, (m, kd, b) => (kd === 's' || kd === 'r' ? ' ' : '') + b.split(SEP).join(' ')); return u.length; };
const cen = x => x.from + printedW(x.t) / 2;
const blank = (s, a, b) => s.slice(a, b).trim() === '';
const put = (s, a, b, text) => { s = s.padEnd(b); return s.slice(0, a) + text + s.slice(b); };
function fractions(rows, bars) {
  rows = rows.slice();
  for (let r = 1; r + 1 < rows.length; r++) {
    if (!rows[r].trim()) continue;
    const up = runs(rows[r - 1]).filter(x => mathy(x.t)), down = runs(rows[r + 1]).filter(x => mathy(x.t));
    /* two denominators the layout set a space apart read as one run: where bars are drawn, a run is also its pieces between single spaces
       whose letters and figures are a bar's denominator */
    if (bars) runs(rows[r + 1]).forEach(R => { if (!/ /.test(R.t)) return; const toks = []; const re = /\S+/g; let m; while ((m = re.exec(R.t))) toks.push({ from: R.from + m.index, to: R.from + m.index + m[0].length });
      for (let i = 0; i < toks.length; i++) for (let j = i; j < toks.length; j++) { const t = rows[r + 1].slice(toks[i].from, toks[j].to);
        if (t.length < R.t.length && bars.some(b => alnum(b.d) && alnum(b.d) === alnum(flatM(t))) && mathy(t)) down.push({ from: toks[i].from, to: toks[j].to, t }); } });
    const done = [];
    up.sort((a, b) => b.from - a.from).forEach(n => {
      /* the nearest centred run below, one a drawn bar names first */
      const ok = d => !done.includes(d) && Math.abs(cen(d) - nc) <= Math.max(2, Math.max(printedW(n.t), printedW(d.t)) / 2), named = d => bars && bars.some(b => alnum(b.n) === alnum(flatM(n.t)) && alnum(b.d) === alnum(flatM(d.t)));
      const nc = cen(n), d = down.filter(ok).sort((x, y) => (named(y) - named(x)) || Math.abs(cen(x) - nc) - Math.abs(cen(y) - nc))[0];
      if (!d) return;
      /* (its extent as printed: a root written into the denominator is wider in the text than on the page) */
      const a = Math.min(n.from, d.from), b = Math.max(n.from + printedW(n.t), d.from + printedW(d.t));
      /* the row between is blank there, and holds words elsewhere: the fraction belongs to it */
      if (!blank(rows[r], a, b) || !rows[r].trim()) return;
      /* ... and near it: words twelve columns away or more are another line's (a page number over a power is not a fraction) */
      if (!/\S/.test(rows[r].slice(Math.max(0, a - 12), a)) && !/\S/.test(rows[r].slice(b, b + 12))) return;
      /* with the page's lines known, a fraction is drawn: a bar with these words over and under it */
      if (bars && !bars.some(x => alnum(x.n) === alnum(flatM(n.t)) && alnum(x.d) === alnum(flatM(d.t)))) return;
      /* a column of a table (the row above or below holds more than maths) is not a fraction */
      if (runs(rows[r - 1]).length > up.length + 1 || runs(rows[r + 1]).length > down.length + 1) return;
      done.push(d);
      rows[r] = put(rows[r], a, Math.max(b, a), mark('f', [n.t.replace(/\s+/g, ' '), d.t.replace(/\s+/g, ' ')]));
      rows[r - 1] = put(rows[r - 1], n.from, n.to, ' '.repeat(n.to - n.from));
      rows[r + 1] = put(rows[r + 1], d.from, d.to, ' '.repeat(d.to - d.from));
    });
  }
  /* a fraction set alone, its numerator right over its denominator with no row between ("c" over "∜b"): only where a bar is drawn */
  if (bars) for (let r = 0; r + 1 < rows.length; r++) {
    runs(rows[r]).filter(x => mathy(x.t)).sort((a, b) => b.from - a.from).forEach(n => {
      const k = rows[r + 1] !== undefined && !rows[r + 1].slice(Math.max(0, n.from - 2), n.to + 2).trim() && rows[r + 2] !== undefined ? r + 2 : r + 1;
      const nc = cen(n), d = runs(rows[k]).find(d => mathy(d.t) && (Math.abs(cen(d) - nc) <= Math.max(2, Math.max(printedW(n.t), printedW(d.t)) / 2) || (d.t.indexOf(OPEN) !== -1 && Math.abs(d.from - n.from) <= 3)));
      if (!d || !bars.some(x => alnum(x.n) === alnum(flatM(n.t)) && alnum(x.d) === alnum(flatM(d.t)))) return;
      const a = Math.min(n.from, d.from), b = Math.max(n.to, d.to);
      rows[r] = put(rows[r], n.from, n.to, ' '.repeat(n.to - n.from));
      rows[k] = put(rows[k], a, b, mark('f', [n.t.replace(/\s+/g, ' '), d.t.replace(/\s+/g, ' ')]));
    });
  }
  return rows;
}
/* (a word over or under a bar alone is its fraction's, never a power: `skip`) */
function powers(rows, words, skip) {
  rows = rows.slice();
  for (let r = 0; r + 1 < rows.length; r++) {
    /* a power: a number of up to three figures, or one letter, either signed */
    const ps = runs(rows[r]); if (!ps.length || ps.some(p => !SHORT_LABEL_RE.test(p.t))) continue;
    const below = rows[r + 1]; if (!below.trim() || runs(below).every(x => /^\d{1,3}$/.test(x.t))) continue;
    /* with the page's positions, each power's base is read from them (a layout row may set a power a few columns off) */
    let at = words && words.length ? powersAt(ps, below, words, skip) : null;
    /* with the page's positions, they alone decide */
    if (words && words.length && !at) continue;
    /* else: the term it raises ends just left of it on the row below */
    if (!at) at = ps.map(p => { for (let x = p.from - 1; x >= Math.max(0, p.from - 5); x--) if (/[0-9A-Za-z)\u03b8\u03c0]/.test(below[x] || '')) return /[0-9A-Za-z]/.test(below[x + 1] || '') ? -1 : x; return -1; });
    if (at.some(x => x < 0)) continue;
    let s = below; ps.map((p, i) => [at[i], p.t]).sort((a, b) => b[0] - a[0]).forEach(([x, t]) => { const mk = mark('p', [t]); let rest = s.slice(x + 1);
      /* the marker takes the place of the blanks after it, so the columns further on stay where the page set them */
      const sp = /^ */.exec(rest)[0].length, eat = Math.max(0, Math.min(sp - 1, mk.length)); rest = rest.slice(eat); s = s.slice(0, x + 1) + mk + rest; });
    rows[r + 1] = s; rows[r] = '';
  }
  return rows;
}
/* THE POWERS OF A ROW, FROM POSITIONS: the page's words on one baseline whose letters are the row's, and the raised words above them whose
   letters are the powers' row; each power follows the last word ending before it. The column after that word's last letter in the row. */
function powersAt(ps, below, words, barOnly) {
  /* the row's letters outside markers (what an earlier rule already wrote is not on this line's words), brackets and private-use pieces aside */
  const skip = ch => /[\s\ue000-\uf8ff]/.test(ch), lay = [];
  for (let x = 0; x < below.length; x++) { if (below[x] === OPEN) { x = below.indexOf(SHUT, x); if (x < 0) break; continue; } if (!skip(below[x])) lay.push({ ch: below[x], col: x }); }
  if (!lay.length) return null;
  const up = ps.map(p => p.t.replace(/\s+/g, ''));
  const lines = []; words.forEach(w => { const l = lines.find(l => Math.abs(l.y - w.y1) < 2); if (l) l.w.push(w); else lines.push({ y: w.y1, w: [w] }); });
  for (const l of lines) {
    const ws = l.w.slice().sort((a, b) => a.x0 - b.x0), h = Math.max(...ws.map(w => w.y1 - w.y0));
    const chars = []; ws.forEach((w, i) => [...w.t].forEach(ch => { if (!skip(ch)) chars.push({ ch, w: i }); }));
    if (!chars.length) continue;
    /* the line's letters set against the row's (the longest common run): the row is this line when most of its letters are */
    const n = chars.length, m = lay.length, D = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) D[i][j] = chars[i].ch === lay[j].ch ? D[i + 1][j + 1] + 1 : Math.max(D[i + 1][j], D[i][j + 1]);
    if (D[0][0] < 0.8 * m || D[0][0] < 0.6 * n) continue;
    const colOf = new Map(); for (let i = 0, j = 0; i < n && j < m;) { if (chars[i].ch === lay[j].ch && D[i][j] === D[i + 1][j + 1] + 1) { colOf.set(i, lay[j].col); i++; j++; } else if (D[i + 1][j] >= D[i][j + 1]) i++; else j++; }
    /* its powers: the raised words over it, the row's tokens matched to them in order */
    const raised = words.filter(w => !(barOnly && barOnly.has(w)) && w.y1 < l.y - h * 0.25 && w.y1 > l.y - h * 1.1 && w.y1 - w.y0 < h * 0.85 && w.x0 >= ws[0].x0 - 1 && w.x0 <= ws[ws.length - 1].x1 + 2).sort((a, b) => a.x0 - b.x0);
    const got = []; let k = 0; raised.forEach(w => { if (k < up.length && w.t.replace(/\s+/g, '') === up[k]) { got.push(w); k++; } });
    if (got.length !== up.length) continue;
    /* and each power's run on the row above sits by its base's column (a denominator over another line's power is not that power) */
    return got.map((p, i) => { let last = -1; ws.forEach((w, j) => { if (w.x1 <= p.x0 + 1.5) chars.forEach((c, ci) => { if (c.w === j) last = ci; }); });
      if (last < 0 || !colOf.has(last)) return -1; const col = colOf.get(last); return Math.abs(ps[i].from - (col + 1)) <= 6 ? col : -1; });
  }
  return null;
}

/* ---------- WHAT THE PAGE DRAWS: roots and fraction bars, from positions (pdftotext -bbox) and drawn lines (pdftocairo -svg) ---------- */
const flat = s => String(s).replace(/\s+/g, '');
/* a bar's words against a row's run, by their figures and Latin letters alone (a sign the text layer reads in another font may differ) */
const alnum = s => String(s).replace(new RegExp(NON_ALNUM.source, 'g'), '');
/* a marker read as its content (a power inside a numerator is still its words) */
const flatM = s => flat(String(s).replace(MARK_ANY_RE, (m, b) => b.split(SEP).join('')));
/* pdftotext -bbox's words, a list per page */
function bboxPages(xhtml) {
  return String(xhtml).split(/<page\b/).slice(1).map(p => { const out = [], wd = /^[^>]*\bwidth="([\d.]+)"/.exec(p), re = /<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g; let m;
    while ((m = re.exec(p))) out.push({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], t: m[5].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&') });
    out.width = wd ? +wd[1] : 0; return out; });
}
/* pdftocairo -svg's stroked straight lines, a list per page, in the same points as the words */
function svgPages(svg) {
  svg = String(svg);
  /* A RULE SET AS A GLYPH (a fraction's bar, a radical's bar in a 3B2 font): a glyph whose outline is one thin rectangle, wherever it is used */
  const bars = {}; svg.replace(/<g id="(glyph-[\d-]+)">\s*<path[^>]*?d="([^"]*)"/g, (m, id, d) => { if (NOT_LINE_PATH.test(d)) return m;
    const pts = [...d.matchAll(new RegExp(PATH_PT_SRC.source, 'g'))].map(x => [+x[1], +x[2]]); if (pts.length < 4 || pts.length > 6) return m;
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
    if (h <= 0.9 && w >= 1) bars[id] = { x0: Math.min(...xs), x1: Math.max(...xs), y: (Math.max(...ys) + Math.min(...ys)) / 2 }; return m; });
  return svg.split(/<page\b/).slice(1).map(p => { const out = [], re = /<path fill="none"[^>]*?d="([^"]*)"(?:[^>]*?transform="matrix\(([^)]*)\)")?/g; let m;
    while ((m = re.exec(p))) { if (/[^MLml\s\d.eE+-]/.test(m[1])) continue;
      const t = m[2] ? m[2].split(/[\s,]+/).map(Number) : [1, 0, 0, 1, 0, 0], pts = [], q = new RegExp(PATH_PT_SRC.source, 'g'); let k;
      while ((k = q.exec(m[1]))) { const x = +k[1], y = +k[2]; pts.push([t[0] * x + t[2] * y + t[4], t[1] * x + t[3] * y + t[5]]); }
      for (let i = 1; i < pts.length; i++) out.push({ x0: pts[i - 1][0], y0: pts[i - 1][1], x1: pts[i][0], y1: pts[i][1] }); }
    /* a rule filled as a thin rectangle (how Word and 3B2 draw a fraction's bar) */
    p.replace(/<path fill-rule="[^"]*" fill="[^"]*"[^>]*?d="([^"]*)"(?:[^>]*?transform="matrix\(([^)]*)\)")?/g, (mm, d, tr) => { if (NOT_LINE_PATH.test(d)) return mm;
      const t = tr ? tr.split(/[\s,]+/).map(Number) : [1, 0, 0, 1, 0, 0], pts = [...d.matchAll(new RegExp(PATH_PT_SRC.source, 'g'))].map(x => [t[0] * +x[1] + t[2] * +x[2] + t[4], t[1] * +x[1] + t[3] * +x[2] + t[5]]);
      if (pts.length < 4 || pts.length > 6) return mm; const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys);
      if (h <= 1.2 && w >= 3) out.push({ x0: Math.min(...xs), y0: (Math.max(...ys) + Math.min(...ys)) / 2, x1: Math.max(...xs), y1: (Math.max(...ys) + Math.min(...ys)) / 2 });
      /* (and an upright one: a table's cell wall, which tells its rules from a fraction's bar) */
      else if (w <= 1.2 && h >= 4) out.push({ x0: (Math.max(...xs) + Math.min(...xs)) / 2, y0: Math.min(...ys), x1: (Math.max(...xs) + Math.min(...xs)) / 2, y1: Math.max(...ys), wall: true }); return mm; });
    /* rule glyphs placed side by side are one bar */
    const g = []; p.replace(/<use xlink:href="#(glyph-[\d-]+)" x="([-\d.e]+)" y="([-\d.e]+)"/g, (mm, id, x, y) => { const B = bars[id]; if (B) g.push({ x0: +x + B.x0, x1: +x + B.x1, y: +y + B.y }); return mm; });
    g.sort((a, c) => a.y - c.y || a.x0 - c.x0).forEach(r => { const last = out.length && out[out.length - 1];
      if (last && last.glyph && Math.abs(last.y0 - r.y) < 0.6 && r.x0 - last.x1 < 1.5) last.x1 = Math.max(last.x1, r.x1); else out.push({ x0: r.x0, y0: r.y, x1: r.x1, y1: r.y, glyph: true }); });
    return out; });
}
/* one page's drawn maths: radicals (a bar whose left end meets a stroke rising from below) and fraction bars (a bar with words just over and
   under it, and no stroke at its end). Each said by its words, and the words just before and after on its line, to find it in the layout. */
function drawn(words, segs) {
  const H = segs.filter(s => Math.abs(s.y1 - s.y0) < 0.6 && Math.abs(s.x1 - s.x0) >= 3).map(s => ({ x0: Math.min(s.x0, s.x1), x1: Math.max(s.x0, s.x1), y: (s.y0 + s.y1) / 2, glyph: !!s.glyph }));
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1.6, roots = [], bars = [];
  const lineOf = w => words.filter(v => v !== w && Math.abs(v.y1 - w.y1) < (w.y1 - w.y0) * 0.5).sort((a, b) => a.x0 - b.x0);
  const ctx = (first, last, not) => { const ok = v => !(not && not.includes(v)), l = lineOf(first).filter(v => ok(v) && v.x1 <= first.x0 + 0.5), r = lineOf(last).filter(v => ok(v) && v.x0 >= last.x1 - 0.5);
    return [l.length && first.x0 - l[l.length - 1].x1 < 40 ? l[l.length - 1].t : '', r.length && r[0].x0 - last.x1 < 40 ? r[0].t : '']; };
  /* the radical's stroke rises to the bar from below and to the left, slanted (a table's upright rule meeting its top rule is not one) */
  const hookOf = h => { let foot = null; segs.some(s => [[s.x0, s.y0], [s.x1, s.y1]].some((e, i, a) => { const o = a[1 - i];
    if (near(e, [h.x0, h.y]) && o[1] > h.y + 4 && h.x0 - o[0] > Math.max(0.6, 0.04 * (o[1] - h.y))) { foot = { x: o[0], y: o[1] }; return true; } return false; })); return foot; };
  /* or a radical set as a glyph (√, or the 3B2 font's p) whose top meets the left end of a bar set as glyphs too */
  const signOf = h => { if (!h.glyph) return null; const w = words.find(w => /^[\u221ap]$/.test(w.t) && Math.abs(w.x1 - h.x0) < 2.5 && w.y0 <= h.y + 2 && w.y1 > h.y + 1); return w ? { x: w.x0, y: Math.max(w.y1, h.y + 12), sign: w } : null; };
  const hooks = H.map(h => hookOf(h) || signOf(h));
  /* FRACTION BARS first (a bar with words just over and under it, and no radical's stroke), so a root can hold one */
  H.forEach((h, i) => { if (hooks[i]) return;
    const under = words.filter(w => w.x0 >= h.x0 - 1 && w.x1 <= h.x1 + 1.5 && w.y0 >= h.y - 2.5 && w.y0 <= h.y + 7).sort((a, b) => a.x0 - b.x0);
    const over = words.filter(w => w.x0 >= h.x0 - 1 && w.x1 <= h.x1 + 1 && w.y1 <= h.y + 1.5 && w.y1 >= h.y - 7).sort((a, b) => a.x0 - b.x0);
    if (!over.length || !under.length) return;
    /* a rule an upright line meets at an end is a table's, not a fraction's bar (a modulus's bars stand clear of its fraction's) */
    if (segs.some(v => Math.abs(v.x1 - v.x0) < 0.6 && Math.abs(v.y1 - v.y0) >= 4 && (Math.abs(v.x0 - h.x0) < 1 || Math.abs(v.x0 - h.x1) < 1) && Math.min(v.y0, v.y1) - 1 <= h.y && Math.max(v.y0, v.y1) + 1 >= h.y)) return;
    /* a fraction's bar is as long as its longer line; a table's rule runs on across its cell (a header "Q" over a number "1") */
    const ext = l => Math.max(...l.map(w => w.x1)) - Math.min(...l.map(w => w.x0));
    if (h.x1 - h.x0 > 2 * Math.max(ext(over), ext(under)) + 10) return;
    /* a raised fraction (a power): its denominator sits beside a larger word, on that word's line */
    const d = under[0], big = words.filter(w => w.x1 <= d.x0 + 0.5 && d.x0 - w.x1 < 6 && (w.y1 - w.y0) > 1.25 * (d.y1 - d.y0) && w.y0 < d.y1 && w.y1 > h.y).sort((a, b) => b.x1 - a.x1)[0];
    bars.push({ n: over.map(w => w.t).join(' '), d: under.map(w => w.t).join(' '), base: big ? big.t : '', x0: h.x0, x1: h.x1, words: over.concat(under), over, under }); });
  /* ROOTS: what the bar covers, down to the stroke's foot, in order; a fraction inside it is one item */
  H.forEach((h, i) => { const foot = hooks[i]; if (!foot) return;
    const inside = words.filter(w => w.x0 >= h.x0 - 1 && w.x1 <= h.x1 + 1.5 && w.y0 >= h.y - 2.5 && w.y1 <= foot.y + 4);
    if (!inside.length) return;
    const fr = bars.filter(b => b.x0 >= h.x0 - 1 && b.x1 <= h.x1 + 1.5 && b.words.every(w => inside.includes(w)));
    const items = inside.filter(w => !fr.some(b => b.words.includes(w))).map(w => ({ x: w.x0, t: w.t, w })).concat(fr.map(b => ({ x: b.x0, t: mark('f', [b.n, b.d]) }))).sort((a, b) => a.x - b.x);
    const plain = items.filter(x => x.w), base = (plain[0] || {}).w || inside[0], lastW = (plain[plain.length - 1] || {}).w || inside[inside.length - 1];
    /* its index: a small word left of the bar, above the stroke's foot, smaller than what it covers */
    const idx = words.filter(w => w.x1 <= h.x0 + 1.5 && w.x0 >= foot.x - 14 && w.y1 < foot.y - 1 && w.y1 > h.y - 6 && !inside.includes(w) && (w.y1 - w.y0) < 0.8 * (base.y1 - base.y0)).sort((a, b) => b.x1 - a.x1)[0];
    const [before, after] = ctx(idx || base, lastW, inside);
    const inFraction = bars.some(b => b.words.some(w => inside.includes(w) || w === idx) && !fr.includes(b));
    roots.push({ x0: h.x0, x1: h.x1, y0: h.y, sign: foot.sign ? foot.sign.t : '', y: base.y1, inFraction, index: idx ? idx.t : '', under: items.map(x => x.t), before: idx && before === idx.t ? '' : before, after, line: lineOf(base).map(w => w.t) }); });
  return { roots, bars };
}
const reEsc = s => s.replace(require('./gen.js').RE_SPECIAL, '\\$&');
/* the drawn roots and raised fractions, found on the layout rows by their words and the words beside them */
function applyRoots(rows, d, late) {
  d.roots.forEach(r => {
    /* first the roots of plain words (before fractions, so a root in a denominator is one item there); then those holding a fraction */
    /* a root inside a fraction is written first (the fraction then holds it); every other root last, once columns no longer matter */
    if (r.done || (!late && !r.inFraction)) return;
    const under = r.under, body = under.map(reEsc).join('\\s{0,3}');
    const score = s => r.line.filter(t => s.indexOf(t) !== -1).length;
    /* never a part's number: a match at a row's margin (four columns or less in) is a label, not the root */
    const ok = (re, s) => { const m = re.exec(s); return !!m && !(!r.before && /^\s{0,4}$/.test(s.slice(0, m.index + m[1].length))); };
    /* the row holding most of its line's words; between equals, the one the page's positions put it on (d.rowAt) */
    const want = d.rowAt ? d.rowAt(r.y) : null, better = (i, b) => (score(rows[i]) !== score(rows[b]) ? score(rows[i]) > score(rows[b]) : want != null && Math.abs(i - want) < Math.abs(b - want));
    const find = re => rows.reduce((best, s, i) => (ok(re, s) && (best < 0 || better(i, best)) ? i : best), -1);
    /* (a sign glyph's root sits in a run the layout joins: "3+5 n" holds the 5 before n) */
    const around = core => new RegExp((r.before ? (r.sign ? '(' + reEsc(r.before) + '\\s*)' : '((?:^|\\s)' + reEsc(r.before) + '\\s+)') : '(^|\\s)') + core + (r.after && !(r.sign && NON_ALNUM.test(r.after)) ? '(?=\\s*' + reEsc(r.after) + ')' : r.sign ? '' : '(?=\\s|$)'));
    const said = mark(r.index ? 'r' : 's', r.index ? [r.index, under.join(' ')] : [under.join(' ')]);
    /* its index on the same row ("3 64"), or on a row of its own just above (a small 4 over "b") */
    let re = around((r.index ? reEsc(r.index) + '\\s{0,3}' : '') + body), k = find(re);
    if (k < 0 && r.index) { re = around(body); k = find(re);
      if (k > 0) { const col = re.exec(rows[k]).index; let hit = false;
        for (let j = k - 1; j >= Math.max(0, k - 2) && !hit; j--) { const w = runs(rows[j]).find(x => x.t === r.index && Math.abs(x.from - col) <= 5);
          if (w) { rows[j] = put(rows[j], w.from, w.to, ' '.repeat(w.to - w.from)); hit = true; } }
        if (!hit) k = -1; } }
    if (k < 0) return;
    /* written in its place, the blanks after it taken up so later columns stay where the page set them */
    const m = re.exec(rows[k]), at = m.index + m[1].length, end = m.index + m[0].length, rest = rows[k].slice(end), sp = /^ */.exec(rest)[0].length;
    rows[k] = rows[k].slice(0, at) + said + rest.slice(Math.max(0, Math.min(sp - 1, said.length - (end - at)))); r.done = true;
    /* a radical set as a glyph leaves its sign on the row above: that sign is now in the root */
    if (r.sign) for (let j = k - 1; j >= Math.max(0, k - 2); j--) { const row = rows[j]; let best = -1;
      for (let i = 0; i < row.length; i++) if ((row[i] === '\u221a' || row[i] === r.sign) && Math.abs(i - at) <= 4 && (best < 0 || Math.abs(i - at) < Math.abs(best - at))) best = i;
      if (best >= 0 && !/\S/.test(row.slice(Math.max(0, best - 1), best) + row.slice(best + 1, best + 2))) { rows[j] = row.slice(0, best) + ' ' + row.slice(best + 1); break; } }
  });
  return rows;
}
function applyRaised(rows, d) {
  d.bars.filter(b => b.base).forEach(b => {
    const re = new RegExp('(^|\\s)(' + reEsc(b.base) + ')\\s{0,3}' + reEsc(b.d) + '(?=\\s|$)'), k = rows.findIndex(s => re.test(s)); if (k < 1) return;
    const m = re.exec(rows[k]), col = m.index + m[1].length + m[2].length;
    /* its numerator: on the row above, the nearest run of the same words */
    const up = runs(rows[k - 1]).filter(x => flat(x.t) === flat(b.n)).sort((x, y) => Math.abs(x.from - col) - Math.abs(y.from - col))[0]; if (!up || Math.abs(up.from - col) > 6) return;
    rows[k - 1] = put(rows[k - 1], up.from, up.to, ' '.repeat(up.to - up.from));
    rows[k] = rows[k].replace(re, (all, pre, base) => pre + base + mark('q', [b.n, b.d]));
  });
  return rows;
}

/* ---------- POWERS SET ON THEIR BASE'S ROW ("y = x2 + 1") ---------- */
/* a small word raised against the word just before it (touching it, its foot above the base's by a quarter of the base's height) is that
   word's power; where the layout kept it on the base's row, the two are found there by their letters and the words beside them */
function inlinePowers(words, skip) {
  const out = [];
  /* (a minus the words give as the symbol font's raw code, U+0002, the rows already reading it as −: 31 Dec, AQA 7357 June 2019 1 Q6's f⁻¹) */
  /* (or Symbol's minus left as its private code, U+F02D: 1 Jan, AQA 7408 June 2017 3A's scheme, "× 10−2" its raised word "\uf02d2") */
  words = words.map(w => /^[\u0002\uf02d]\d{1,3}$/.test(w.t) && !(skip && skip.has(w)) ? Object.assign({}, w, { t: '\u2212' + w.t.slice(1) }) : w);
  /* (a power's minus a word of its own, touching its figures: 1 Jan, Pearson 1MA1 Nov 2019 2F's scheme, "4.56 × 10 −2", its "−" and "2" two
     words of the symbol font, so no one word was a power; read as one word, its box the two boxes') */
  /* (never a figure a decimal point or a figure touches after: "200e −0.08t", Pearson's figures and point set as words of their own) */
  words = words.reduce((o, w, i, all) => { const m = o[o.length - 1], after = all[i + 1], runsOn = after && /^[.\d]/.test(after.t) && after.x0 - w.x1 < 0.5 && after.x0 >= w.x1 - 0.5;
    if (m && !runsOn && /^[\u2212\u2013-]$/.test(m.t) && /^\d{1,3}$/.test(w.t) && !(skip && (skip.has(m) || skip.has(w))) && w.x0 >= m.x1 - 0.5 && w.x0 - m.x1 < 0.5 && w.y0 < m.y1 && m.y0 < w.y1)
      o[o.length - 1] = Object.assign({}, w, { t: m.t + w.t, x0: m.x0, y0: Math.min(m.y0, w.y0), y1: Math.max(m.y1, w.y1) }); else o.push(w); return o; }, []);
  words.forEach(p => { const h = p.y1 - p.y0; if ((skip && skip.has(p)) || !/^[−\-\u2013]?(?:\d{1,3}|[a-z])$/.test(p.t)) return; /* (a power's minus may be an en dash: 10–5) */
    /* (a power's minus set a little off its base: 31 Dec, AQA 7357 June 2019 1 Q6, "f⁻¹(x)", its "−1" 2.4 points after the f, in a symbol font
       whose minus carries its own space; read as f −1 (x), flattened, the question withheld) */
    const b = words.filter(w => w !== p && w.x1 <= p.x0 + 0.8 && p.x0 - w.x1 < (/^[\u2212\-\u2013]/.test(p.t) ? 3 : 2) && (w.y1 - w.y0) > h * 1.15 && w.y1 - p.y1 > (w.y1 - w.y0) * 0.25 && p.y1 > w.y0).sort((a, c) => c.x1 - a.x1)[0];
    if (!b || !/[0-9A-Za-z)]$/.test(b.t)) return;
    const line = words.filter(w => w !== b && w !== p && Math.abs(w.y1 - b.y1) < (b.y1 - b.y0) * 0.4).sort((a, c) => a.x0 - c.x0);
    const next = line.find(w => w.x0 >= p.x1 - 0.5);
    out.push({ base: b.t, pow: p.t, next: next ? next.t : '', y: b.y1 }); });
  return out;
}
function applyInline(rows, found, rowAt) {
  found.forEach(f => {
    /* a closing bracket is a word of its own, whatever comes before it */
    const re = new RegExp('(' + (/^[)\]]$/.test(f.base) ? '' : /^[A-Za-z]$/.test(f.base) ? '(?:^|[\\s(=+\\u2212\\u2013\\u00d70-9])' /* (a letter's coefficient before it: "y = 2x2", 22 Dec) */ : '(?:^|[\\s(=+\\u2212\\u2013\\u00d7])') + reEsc(f.base) + ')\\s?' + reEsc(f.pow) + (f.next && !NON_ALNUM.test(f.next) ? '(?=\\s*' + reEsc(f.next) + ')' : f.next ? '(?![0-9A-Za-z])' : '(?=\\s|$)'));
    /* (a next word in a font read by its own map may read otherwise in the text: only letters and figures are matched on) */
    const want = rowAt ? rowAt(f.y) : null;
    const k = rows.reduce((best, s, i) => (re.test(s) && (best < 0 || (want != null && Math.abs(i - want) < Math.abs(best - want))) ? i : best), -1); if (k < 0) return;
    rows[k] = rows[k].replace(re, (m, base) => base + mark('p', [f.pow.replace(/^[\u2013-]/, '\u2212')]));
  });
  return rows;
}

/* ---------- SUBSCRIPTS SET ON THEIR BASE'S ROW ("un + 1" printed u with n + 1 lowered; owner, 21 Dec: 1st Class Maths' Iteration lost them) ---------- */
/* a small word lowered against the letter just before it (touching it, smaller, its top below the base's by a quarter of the base's height and its
   foot below the base's foot) is that letter's subscript; small words on the subscript's own baseline straight after it ("n", "+", "1") are the
   same subscript. A text layer that already holds Unicode subscripts (x₀) is left: nothing lowered is found there. */
const SUB_TOKEN = /^[0-9a-z+\-\u2212]{1,3}$/i; /* a word a subscript may be */
function inlineSubs(words, skip) {
  const out = [], used = new Set(), small = (w, b) => (w.y1 - w.y0) < (b.y1 - b.y0) * 0.85 && w.y0 - b.y0 > (b.y1 - b.y0) * 0.25 && w.y1 - b.y1 > 0.5 && w.y0 < b.y1;
  words.forEach(p => { if (used.has(p) || (skip && skip.has(p)) || !SUB_TOKEN.test(p.t)) return;
    const b = words.filter(w => w !== p && !used.has(w) && w.x1 <= p.x0 + 0.8 && p.x0 - w.x1 < 1.5 && /[A-Za-z\u03b1-\u03c9]$/.test(w.t) && small(p, w)).sort((a, c) => c.x1 - a.x1)[0];
    if (!b) return;
    const run = [p]; for (let last = p; ;) { const q = words.filter(w => !run.includes(w) && w.x0 >= last.x1 - 0.5 && w.x0 - last.x1 < 3.5 && Math.abs(w.y1 - p.y1) < 0.9 && small(w, b) && SUB_TOKEN.test(w.t)).sort((a, c) => a.x0 - c.x0)[0]; if (!q) break; run.push(q); last = q; }
    /* a lowered run must end on a figure or a letter ("n +" alone is not a subscript) */
    if (!/[0-9A-Za-z]$/.test(run[run.length - 1].t)) return;
    run.forEach(w => used.add(w));
    const l = run[run.length - 1], line = words.filter(w => w !== b && !run.includes(w) && Math.abs(w.y1 - b.y1) < (b.y1 - b.y0) * 0.4).sort((a, c) => a.x0 - c.x0), next = line.find(w => w.x0 >= l.x1 - 0.5);
    out.push({ base: b.t, sub: run.map(w => w.t), next: next ? next.t : '', y: b.y1 }); });
  return out;
}
function applySubs(rows, found, rowAt) {
  found.forEach(f => {
    /* (its letter as a font's own map reads it: the bbox words say "l" where an Advent Pi font prints λ) */
    const base = f.base.length === 1 ? '(?:' + [f.base].concat(FONT_MAPS.map(F => F.map && F.map[f.base]).filter(Boolean)).map(reEsc).join('|') + ')' : reEsc(f.base);
    const re = new RegExp('((?<![A-Za-z\u03b1-\u03c9])' + base + ')\\s?' + f.sub.map(reEsc).join('\\s*') + (f.next && !NON_ALNUM.test(f.next) ? '(?=\\s*' + reEsc(f.next) + ')' : '(?![0-9A-Za-z])'));
    const want = rowAt ? rowAt(f.y) : null;
    const k = rows.reduce((best, s, i) => (re.test(s) && (best < 0 || (want != null && Math.abs(i - want) < Math.abs(best - want))) ? i : best), -1); if (k < 0) return;
    rows[k] = rows[k].replace(re, (m, base) => base + mark('d', [f.sub.join('')]));
  });
  return rows;
}
/* TWO STATEMENTS SIDE BY SIDE ("u_{n+1} = … + 2        u_1 = 42.5"): a row holding two equations a wide gap apart is two lines, as the page sets them apart */
const sideBySide = r => r.replace(/^(\s*\S.*?=.*?\S)\s{8,}(?=[^\s=][^=]{0,24}=\s*\S)/, '$1\n');

/* A PRIVATE-USE GLYPH OUTSIDE A MATHS PAPER, read by the one font that prints it there (pdftohtml -xml's pieces): Symbol's code by SYMBOL,
   Wingdings' and Wingdings 2's ticks, crosses, boxes and arrows by the tables below (read off the fonts' own glyphs). A glyph two fonts print
   in one paper, or one no table names, is left as it is, so its row stays withheld: never a guess. */
const DING_RE = /[\uf020-\uf0ff]/; /* said once (tools/ssot-audit.js) */
const DINGS = [
  /* (and its heavy crosses, thin cross and heavy asterisk, read off the glyphs, 30 Dec: OCR J560's schemes "5% = 4 ✖", "for yes or ✖ for
     no", "their (b)/40 × 60"; Pearson 9MA0's "• ✱ The answer is printed on the paper": ~30 keys withheld for them) */
  { family: /Wingdings[-\s]?2/i, map: { 0x20: ' ', 0x4f: '\u2717', 0x50: '\u2713', 0x51: '\u2612', 0x52: '\u2611', 0x56: '\u2297', 0xce: '\u00d7', 0xd2: '\u2716', 0xd3: '\u2716', 0xdd: '\u2731' } },
  /* Wingdings 3's arrows (read off the glyphs, 30 Dec: AQA 7408 "F ↓", "I →") */
  { family: /Wingdings[-\s]?3/i, map: { 0x20: ' ', 0x22: '\u2192', 0x69: '\u2193' } },
  /* (and its circled dot and small square bullet, 30 Dec: AQA 7408 "B ⊙ by LHR", AQA 8464B's cost list "▫ red blood cells") */
  { family: /Wingdings(?![-\s]?[23])/i, map: { 0xa4: '\u2299', 0xfa: '\u25ab', 0x20: ' ', 0xfb: '\u2717', 0xfc: '\u2713', 0xfd: '\u2612', 0xfe: '\u2611', 0x6c: '\u25cf', 0x6e: '\u25a0', 0x6f: '\u25a1', 0xa8: '\u25fb', 0xa7: '\u25aa',
    0xdf: '\u2190', 0xe0: '\u2192', 0xe1: '\u2191', 0xe2: '\u2193', 0xe7: '\u2190', 0xe8: '\u2192', 0xe9: '\u2191', 0xea: '\u2193' } },
  { family: /Symbol/i, map: SYMBOL }];
/* (`only`: the fonts read, by family; a maths paper's Wingdings alone, its Symbol codes left to the maths layout: 22 Dec, a science paper's
   "Tick (✓) one box" read as Symbol's brace piece) */
function fontGlyphs(text, pieces, only) {
  const famOf = x => x.family.replace(/^[A-Z]{6}\+/, ''), dingOf = x => DINGS.find(D => D.family.test(famOf(x)));
  /* what a piece's code reads as: its font's table; a dingbat font's code no table names is moved out of Symbol's range (U+E0xx), still
     private, so the maths layout never reads it as a Symbol letter (30 Dec: AQA 7408's Wingdings ⊙ read "⁄", Wingdings 3's ↓ read "ι",
     8464B's square bullet read as a bracket piece); a font read elsewhere (`only`) leaves its code as it is */
  const readOf = (x, ch) => { if (only && !only.test(x.family)) return ch; const d = dingOf(x); if (!d) return ch; const u = d.map[ch.charCodeAt(0) - 0xf000];
    return u || (d.family.test('Symbol') ? ch : String.fromCharCode(0xe000 + (ch.charCodeAt(0) & 0xff))); };
  const by = {}; (pieces || []).forEach(x => { for (const ch of x.t) if (ch >= '\uf020' && ch <= '\uf0ff') (by[ch] = by[ch] || new Set()).add(readOf(x, ch)); });
  let pages = String(text).split('\f');
  /* A CODE TWO FONTS PRINT IN ONE PAPER (30 Dec: OCR's tick U+F0FC, Wingdings', beside Symbol's brace piece at the same code): read where
     each piece is, by the word printed just before it on its line (else just after), as fontFix reads a shared code */
  Object.keys(by).filter(ch => by[ch].size > 1).forEach(ch => (pieces || []).filter(x => x.t.indexOf(ch) !== -1).forEach(x => {
    const u = readOf(x, ch); if (u === ch || pages[x.pg] === undefined) return;
    const line = (pieces || []).filter(y => y.pg === x.pg && y !== x && Math.abs(y.top - x.top) <= 4 && y.t.trim()).sort((p, q) => p.left - q.left);
    const prev = line.filter(y => y.left < x.left).pop(), next = line.find(y => y.left > x.left);
    const pw = prev && prev.t.trim().split(/\s+/).pop(), nw = next && next.t.trim().split(/\s+/)[0], raw = x.t.trim();
    const tries = [pw && new RegExp(reEsc(pw) + '[ \\t]*' + reEsc(raw)), nw && new RegExp(reEsc(raw) + '(?=[ \\t]*' + reEsc(nw) + ')')].filter(Boolean);
    for (const [k, re] of tries.entries()) { const m = re.exec(pages[x.pg]); if (!m) continue; const i = k === 0 && pw ? m.index + m[0].length - raw.length : m.index;
      pages[x.pg] = pages[x.pg].slice(0, i) + raw.split(ch).join(u) + pages[x.pg].slice(i + raw.length); break; } }));
  return pages.join('\f').replace(new RegExp(DING_RE.source, 'g'), ch => { const s = by[ch]; if (!s || s.size !== 1) return ch; return [...s][0]; });
}
/* ---------- FONTS WHOSE CODES ARE NOT THEIR LETTERS ---------- */
/* Some maths fonts carry no true map from their codes to letters: MT Extra prints its ellipsis at Symbol's private code U+F026, and the
   Advent 3B2 maths font (AdvP4C4E74) names its glyphs wrongly in both its ToUnicode and its /Differences ("onequarter" where it draws
   "="). A font is known by its family name in the PDF's font dictionary (pdftohtml -xml's fontspec), and its codes are read by the glyphs it
   draws (each table below was read off the glyphs themselves, once, from the font, not from any one paper). */
const FONT_MAPS = [
  /* (and its over-arrow, drawn as pieces: 0x75 the shaft, repeated, 0x72 the head at its right end; read off the glyphs, 22 Dec: Pearson's
     schemes print a vector DQ so; the shaft a line extension, the head an arrow; page() sets the whole arrow over the letters under it) */
  /* (its 0x26 is a dot set over the figure before it, a recurring decimal's dot, read off the glyph (30 Dec: AQA 8300 June 2025 2H "164.9̇",
     June 2017 1H "2^1.3̇", OCR J560 "0.7̇"; it was read as "…"): U+0307 after its figure, as dotted() writes one. Its family is named with a
     hyphen ("MT-Extra") or a space ("MT Extra", OCR's schemes: every use of it left as a lost glyph) */
  { family: /MT[-\s]?Extra/i, map: { '\uf026': '\u0307', '\uf06c': 'ℓ', '\uf075': '\u23af', '\uf072': '→' } },
  /* MathType's Euclid Math Two: its slanted less-or-equal at 0x84 (read off the glyph, 22 Dec: Pearson's cumulative frequency tables, "200 < w ⩽ 250") */
  { family: /EuclidMathTwo/i, map: { '\uf084': '≤' } },
  /* Advent 3B2's maths fonts: a subset numbers its codes afresh in each paper and its ToUnicode repeats the code, so the glyph is known by
     its /Differences name (tools/lib/pdf-encodings.js), which is the full font's: "onequarter" is where that font keeps its equals sign */
  { family: /AdvP4C4E74/i, names: { C0: '−', C2: '×', C3: '∗', C6: '±', C8: '⊕', C10: '⊗', C12: '⊙', C17: '≡',
    C20: '≤', C21: '≥', C24: '∼', C25: '≈', onequarter: '=', thorn: '+', p: '√', exclam: '→', one: '∞',
    comma: '⇔', parenright: '⇒', two: '∈', zero: '′', f: '{', g: '}', h: '⟨', i: '⟩', j: '|' }, map: { '\ufb03': '' } },
  /* (laid out as TeX's cmex, 22 Dec: AQA 7367's column vectors read "r = 4 9 5 + m 4 1 5": its C16..C27 are whole big brackets, but its
     codes 0x30..0x37 and 0x40..0x43, named by their figures and letters, are a tall bracket's top, extension and bottom pieces; each becomes
     the piece vectors() stacks, placed by its own position on the page) */
  { family: /AdvP4C4E46/i, names: { C2: '[', C3: ']', C20: '[', C21: ']', C16: '(', C17: ')', C18: '(', C19: ')', C26: '(', C27: ')', C12: '|', eth: '∫',
    zero: '\uf8eb', one: '\uf8f6', at: '\uf8ed', A: '\uf8f8', B: '\uf8ec', C: '\uf8f7',
    two: '\uf8ee', three: '\uf8f9', four: '\uf8f0', five: '\uf8fb', six: '\uf8ef', seven: '\uf8fa',
    /* its tall summation, radical and integral, at their Latin letters */
    P: '\u2211', X: '\u2211', p: '\u221a', q: '\u221a', n: '\u222b' },
    /* the radical's bar, drawn in pieces at the code its ToUnicode calls the ffi ligature: no letter */
    map: { '\ufb03': '' } },
  /* Advent 3B2's Greek "Pi" fonts: plain WinAnsi Latin letters whose glyphs are Greek, their glyph names Latin too (read off the glyphs,
     22 Dec: AQA 7367 printed "eigenvalues l1, l2", "r = a + m b", "e^iy", "−p < y ≤ p"); the third its list bullet */
  { family: /AdvPi1$/i, map: { l: 'λ', p: 'π' } },
  { family: /AdvPi2$/i, map: { a: 'α', b: 'β', m: 'μ', y: 'θ' } },
  { family: /AdvPi3$/i, map: { '*': '•' } },
  { family: /AdvP4C4E51/i, names: { C25: 'π' } },
  { family: /AdvP4C4E59/i, names: { C22: 'ℏ' } },
  { family: /AdvPS0601/i, names: { C176: '°' } }
];
/* ANY FONT THAT NAMES ITS TALL-BRACKET PIECES by the standard glyph names (Adobe's: "parenlefttp", "bracketrightex", "braceleftmid") has
   them read as the pieces vectors() stacks, whatever its family: fontFix adds such a font from its /Differences */
const PIECE_NAMES = { parenlefttp: '\uf8eb', parenleftex: '\uf8ec', parenleftbt: '\uf8ed', parenrighttp: '\uf8f6', parenrightex: '\uf8f7', parenrightbt: '\uf8f8',
  bracketlefttp: '\uf8ee', bracketleftex: '\uf8ef', bracketleftbt: '\uf8f0', bracketrighttp: '\uf8f9', bracketrightex: '\uf8fa', bracketrightbt: '\uf8fb',
  bracelefttp: '\uf8f1', braceleftmid: '\uf8f2', braceleftbt: '\uf8f3', bracerighttp: '\uf8fc', bracerightmid: '\uf8fd', bracerightbt: '\uf8fe', braceex: '\uf8f4' };
const namedFonts = encodings => { const seen = new Set();
  return (encodings || []).filter(e => !FONT_MAPS.some(F => F.family.test(e.family)) && Object.values(e.map).some(n => PIECE_NAMES[n]))
    .map(e => e.family.replace(/^[A-Z]{6}\+/, '')).filter(f => !seen.has(f) && seen.add(f)).map(f => ({ family: new RegExp('^(?:[A-Z]{6}\\+)?' + reEsc(f) + '$'), names: PIECE_NAMES, map: {} })); };
/* pdftohtml -xml's text pieces: page, line top, font family, words */
function fontPieces(xml) {
  const fam = {}, out = []; let m; const fs = /<fontspec id="(\d+)"[^>]*family="([^"]*)"/g; while ((m = fs.exec(xml))) fam[m[1]] = m[2];
  String(xml).split(/<page\b/).slice(1).forEach((p, pg) => { const pw = +((/^[^>]*\bwidth="(\d+)"/.exec(p) || [])[1] || 0), re = /<text top="(\d+)" left="(\d+)"(?: width="(\d+)")?(?: height="(\d+)")?[^>]*font="(\d+)"[^>]*>([\s\S]*?)<\/text>/g; let t;
    while ((t = re.exec(p))) out.push({ pg, pw, top: +t[1], left: +t[2], width: +(t[3] || 0), height: +(t[4] || 0), family: fam[t[5]] || '', t: t[6].replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&') }); });
  return out;
}
/* a document's text with each such font's codes read as its letters: a code no other font prints (a control code, or every one of its
   uses is that font's) everywhere; a code other fonts print too ("1", "!") only where that font prints it, found by the words beside it */
const ROOTS_OF_ = new WeakMap();
const rootsOf = (geo, pg) => { if (!geo || !geo.words || !geo.segs || !geo.words[pg] || !geo.segs[pg]) return []; let m = ROOTS_OF_.get(geo); if (!m) ROOTS_OF_.set(geo, m = {});
  if (!m[pg]) m[pg] = drawn(geo.words[pg], geo.segs[pg]).roots; return m[pg]; };
function fontFix(text, pieces, encodings, geo) {
  if (!pieces || !pieces.length) return text;
  let pages = String(text).split('\f');
  /* each known font of this paper with its codes: by code, or (a font known by its glyph names) from this paper's /Differences; a code
     named two ways in two subsets is left, and one the text keeps as a space, tab, line or page break is never remapped */
  const fonts = FONT_MAPS.concat(namedFonts(encodings)).map(F0 => { const mine = pieces.filter(x => F0.family.test(x.family)); if (!mine.length) return null;
    if (!F0.names) return { family: F0.family, map: F0.map, mine };
    const map = Object.assign({}, F0.map), clash = new Set();
    (encodings || []).filter(e => F0.family.test(e.family)).forEach(e => Object.keys(e.map).forEach(code => { const u = F0.names[e.map[code]], ch = String.fromCharCode(+code);
      if (/[\s]/.test(ch)) return;
      if (u === undefined) { if (map[ch]) clash.add(ch); return; } if (map[ch] && map[ch] !== u) clash.add(ch); map[ch] = u; }));
    clash.forEach(ch => delete map[ch]); return { family: F0.family, map, mine, named: true }; }).filter(Boolean);
  /* WHERE A PIECE IS ON ITS PAGE'S ROWS: a fit of row to height and column to left edge, from the pieces whose words occur once on the
     page and once in its text; a piece with no words beside it (a lone ∞ over a ∑, a radical's sign) is read in place by them */
  const fits = {};
  const fitOf = pg => { if (fits[pg] !== undefined) return fits[pg]; const rows = (pages[pg] || '').split('\n'), seen = {};
    pieces.filter(y => y.pg === pg).forEach(y => { const t = y.t.trim(); if (t.length >= 4) seen[t] = (seen[t] || 0) + 1; });
    const pts = []; pieces.filter(y => y.pg === pg && seen[y.t.trim()] === 1).forEach(y => { const t = y.t.trim(), hits = rows.map((r, i) => [i, r.indexOf(t)]).filter(h => h[1] >= 0 && rows[h[0]].indexOf(t, h[1] + 1) < 0);
      if (hits.length === 1) pts.push([y.top, hits[0][0], y.left, hits[0][1]]); });
    const lin = (a, b) => require('./glyph-brackets.js').linFit(pts, a, b);
    return (fits[pg] = pts.length >= 4 ? { row: lin(0, 1), col: lin(2, 3) } : null); };
  const place = (x, raw, out) => { const f = fitOf(x.pg); if (!f || !f.row || !f.col) return; const rows = pages[x.pg].split('\n');
    const r0 = Math.round(f.row(x.top)), c0 = f.col(x.left); let best = null;
    for (let r = r0 - 1; r <= r0 + 1; r++) { const row = rows[r]; if (row === undefined) continue; let i = -1;
      while ((i = row.indexOf(raw, i + 1)) !== -1) { const d = Math.abs(i - c0) + Math.abs(r - r0) * 4; if (d <= 6 && (!best || d < best.d)) best = { r, i, d }; } }
    if (!best) return; const row = rows[best.r]; rows[best.r] = row.slice(0, best.i) + out + row.slice(best.i + raw.length);
    pages[x.pg] = rows.join('\n'); };
  /* A TALL BRACKET DRAWN IN NAMED PIECES, READ BY WHERE EACH PIECE IS (22 Dec: AQA 7367's "r = 4 9 5 + m 4 1 5"): the layout sets a piece at
     its baseline, so a column's entries interleave its pieces' rows and the last sits below the bottom piece. From the pieces' own boxes
     (pdftohtml -xml): a left top piece, the bottom piece under it, the right pieces level with them; its entries are the words between them,
     from the top piece's top to two piece-heights below the bottom piece's top; one word a row is a column vector, as many a row in every row
     a matrix (markers v and x). The layout text loses exactly that rectangle, found where the fit puts it and holding exactly those
     characters, or the bracket is left to vectors() */
  fonts.filter(F => F.named).forEach(F => {
    const pc = x => { const raw = x.t.trim(); return raw.length === 1 && F.family.test(x.family) ? F.map[raw] : undefined; };
    const decode = y => { const G = fonts.find(H => H.family.test(y.family)); return (G ? [...y.t].map(ch => (G.map[ch] !== undefined ? G.map[ch] : ch)).join('') : y.t).replace(/\s+/g, ' ').trim(); };
    const chars = s => [...String(s).replace(/\s+/g, '')].sort().join('');
    F.mine.filter(x => STACK_OF[pc(x)]).sort((a, b) => b.left - a.left).forEach(lt => { /* (right to left: a bracket rewritten never moves one still to read) */
      const [bot, rTop, rBot] = STACK_OF[pc(lt)], mineP = F.mine.filter(y => y.pg === lt.pg);
      const bt = mineP.filter(y => pc(y) === bot && Math.abs(y.left - lt.left) <= 2 && y.top > lt.top).sort((a, b) => a.top - b.top)[0]; if (!bt) return;
      const rt = mineP.filter(y => pc(y) === rTop && Math.abs(y.top - lt.top) <= 3 && y.left > lt.left).sort((a, b) => a.left - b.left)[0]; if (!rt) return;
      const rb = mineP.find(y => pc(y) === rBot && Math.abs(y.top - bt.top) <= 3 && Math.abs(y.left - rt.left) <= 2); if (!rb) return;
      const yTop = lt.top - 2, yBot = bt.top + 2 * (bt.height || lt.height || 12), xL = lt.left + (lt.width || 0) - 1, xR = rt.left + 1;
      const inside = y => y.pg === lt.pg && y.top + (y.height || 0) / 2 >= yTop && y.top + (y.height || 0) / 2 <= yBot;
      const own = mineP.filter(y => pc(y) !== undefined && inside(y) && y.left >= lt.left - 2 && y.left <= rt.left + 2);
      if (own.some(y => y.left > lt.left + 2 && y.left < rt.left - 2)) return; /* (a bracket inside: left to the rows) */
      const ents = pieces.filter(y => inside(y) && own.indexOf(y) < 0 && y.t.trim() && y.left >= xL && y.left + (y.width || 0) <= xR).sort((a, b) => a.top - b.top || a.left - b.left);
      if (!ents.length) return;
      /* (and here too: a drawn root inside the bracket's box, in points, pdftohtml's positions scaled by its page's width to the words' page, refuses it (a scale not known refuses it too): its entries'
         figures alone would say −3 for −√3) */
      const rts = rootsOf(geo, lt.pg), Z = lt.pw && geo && geo.words && geo.words[lt.pg] && geo.words[lt.pg].width ? lt.pw / geo.words[lt.pg].width : 0; if (rts.length && !Z) return;
      if (rts.some(x => x.x1 >= xL / Z - 1 && x.x0 <= xR / Z + 1 && x.y >= yTop / Z - 2 && x.y0 <= yBot / Z + 2)) return;
      const rowsE = []; ents.forEach(y => { const r = rowsE.find(R => Math.abs(R[0].top - y.top) <= 6); r ? r.push(y) : rowsE.push([y]); });
      const cells = rowsE.map(R => { R.sort((a, b) => a.left - b.left); const out = []; let last = null;
        R.forEach(y => { const gap = last ? y.left - (last.left + (last.width || 0)) : 0; if (last && gap < Math.max(8, (y.height || 12) * 0.6)) out[out.length - 1] += ' ' + decode(y); else out.push(decode(y)); last = y; }); return out.map(s => s.replace(/\s*\u2212\s*/g, '\u2212').trim()); });
      const k = cells[0].length; if (cells.some(c => c.length !== k || c.some(e => !e || e.length > 12))) return;
      const kind = /[\uf8eb]/.test(pc(lt)) ? 'v' : /[\uf8ee]/.test(pc(lt)) ? 'm' : 'b';
      const said = k === 1 ? mark(kind, cells.map(c => c[0])) : mark('x', cells.map(c => c.join(COL)));
      /* where it is in the layout text: the rectangle the fit puts it in, a column or row either way, holding exactly its characters */
      const f = fitOf(lt.pg); if (!f || !f.row || !f.col) return; const rows = pages[lt.pg].split('\n');
      const want = chars(own.concat(ents).map(y => y.t).join('')), r0 = Math.round(f.row(yTop + 2)), r1 = Math.round(f.row(bt.top + (bt.height || 12))), c0 = Math.round(f.col(lt.left)), c1 = Math.round(f.col(rt.left));
      let hit = null;
      for (const dr of [0, -1, 1, -2, 2, -3, 3, -4, 4]) for (const dc of [0, -1, 1, -2, 2, -3, 3]) for (const grow of [0, 1, 2]) for (const pad of [[0, 1], [1, 1], [0, 2], [1, 2]]) { if (hit) break;
        const a = r0 + dr - (grow === 2 ? 1 : 0), b = r1 + dr + (grow ? 1 : 0), from = Math.max(0, c0 + dc - pad[0]), to = c1 + dc + pad[1]; if (a < 0 || b >= rows.length) continue;
        if (chars(rows.slice(a, b + 1).map(s => s.slice(from, to)).join('')) === want) hit = { a, b, from, to }; }
      if (!hit) return;
      /* written on the row of the words printed just right of it (", v2 ="), else just left of it, else the row with most words beside it */
      const beside = pieces.filter(y => y.pg === lt.pg && y.t.trim() && Math.abs(y.top - (lt.top + yBot) / 2) <= (yBot - lt.top) / 2 && own.indexOf(y) < 0 && ents.indexOf(y) < 0);
      const nextW = beside.filter(y => y.left >= rt.left + (rt.width || 0) - 1).sort((x, y) => x.left - y.left)[0], prevW = beside.filter(y => y.left + (y.width || 0) <= lt.left + 1).sort((x, y) => y.left - x.left)[0];
      const rowOf = (w, right) => { if (!w) return -1; const tok = right ? w.t.trim().split(/\s+/)[0] : w.t.trim().split(/\s+/).pop();
        for (let r = hit.a; r <= hit.b; r++) { const t = right ? rows[r].slice(hit.to).trimStart() : rows[r].slice(0, hit.from).trimEnd(); if (right ? t.startsWith(tok) : t.endsWith(tok)) return r; } return -1; };
      let hostRow = rowOf(nextW, true); if (hostRow < 0) hostRow = rowOf(prevW, false);
      if (hostRow < 0) { hostRow = Math.round((hit.a + hit.b) / 2); let most = 0; for (let r = hit.a; r <= hit.b; r++) { const n = (rows[r].slice(0, hit.from) + rows[r].slice(hit.to)).replace(/\s+/g, '').length; if (n > most) { most = n; hostRow = r; } } }
      for (let r = hit.a; r <= hit.b; r++) rows[r] = rows[r].slice(0, hit.from) + ' '.repeat(Math.max(0, Math.min(rows[r].length, hit.to) - hit.from)) + rows[r].slice(hit.to);
      const host = hostRow, s = rows[host].padEnd(hit.from), room = (s.slice(hit.from).match(/^ */) || [''])[0].length;
      rows[host] = s.slice(0, hit.from) + ' ' + said + ' ' + s.slice(hit.from + Math.min(room, said.length + 2));
      pages[lt.pg] = rows.join('\n');
    });
  });
  /* a code more than one known font of this paper uses (a subset's \u0002 is ≤ in one font, ° in another) */
  const claims = {}; fonts.forEach(F => Object.keys(F.map).forEach(c => { claims[c] = (claims[c] || 0) + 1; }));
  /* letters first, in every font; what reads as nothing (a bar's pieces) last, so a sign beside it is still found by it */
  [false, true].forEach(nothing => fonts.forEach(F => {
    const mine = F.mine;
    /* (a named bracket piece the stacks above did not read stays as its text: never placed by a guess at its neighbours) */
    Object.keys(F.map).filter(c => (F.map[c] === '') === nothing && !(F.named && PIECE[F.map[c]])).forEach(c => {
      const all = pages.join('\f').split(c).length - 1; if (!all) return;
      const own = mine.reduce((n, x) => n + x.t.split(c).length - 1, 0), others = pieces.filter(x => !F.family.test(x.family)).reduce((n, x) => n + x.t.split(c).length - 1, 0);
      const control = c.charCodeAt(0) < 0x20;
      if ((control && claims[c] === 1) || (!control && own && !others)) { pages = pages.map(p => p.split(c).join(F.map[c])); return; }
      /* shared: each of this font's uses, between the words printed just before and after it on its line (a control code's piece is
         printed empty, so each empty piece of this font stands for it) */
      mine.filter(x => (control ? !x.t.trim() : x.t.indexOf(c) !== -1)).forEach(x => {
        const raw = control ? c : x.t.trim();
        /* its neighbours as they read once every known font is read (a neighbour that reads as nothing, a radical's bar, is passed over) */
        const asRead = y => { const G = fonts.find(H => H.family.test(y.family)); return G && G !== F ? [...y.t].map(ch => (G.map[ch] ? G.map[ch] : ch)).join('') : y.t; };
        const line = pieces.filter(y => y.pg === x.pg && Math.abs(y.top - x.top) <= 4 && y !== x && y.t.trim()).sort((a, b) => a.left - b.left);
        const prev = line.filter(y => y.left < x.left).pop(), next = line.find(y => y.left > x.left);
        /* the words beside it as they now read (a neighbour of the same font may be read already) */
        const dec = y => (F.family.test(y.family) ? [...y.t].map(ch => (Object.keys(F.map).indexOf(ch) < Object.keys(F.map).indexOf(c) ? F.map[ch] || ch : ch)).join('') : asRead(y));
        const pw = prev && dec(prev).trim().split(/\s+/).pop(), nw = next && asRead(next).trim().split(/\s+/)[0]; if (!pw && !nw) { place(x, raw, raw.split(c).join(F.map[c])); return; }
        /* both neighbours, else the word before it alone (a subscript after it may sit a row lower), else the word after it alone */
        const lone = '(?![0-9A-Za-z])', tries = [new RegExp((pw ? reEsc(pw) + '[ \\t]*' : '') + reEsc(raw) + (nw ? '(?=\\s*' + reEsc(nw) + ')' : ''))];
        if (pw && nw) { tries.push(new RegExp(reEsc(pw) + '[ \\t]*' + reEsc(raw) + lone)); tries.push(new RegExp('(?<![0-9A-Za-z])' + reEsc(raw) + '(?=[ \\t]*' + reEsc(nw) + ')')); }
        const p = pages[x.pg]; if (p === undefined) return; let m = null; for (const re of tries) if ((m = re.exec(p))) break; if (!m) { place(x, raw, raw.split(c).join(F.map[c])); return; }
        const at = m.index + m[0].length - raw.length;
        pages[x.pg] = p.slice(0, at) + raw.split(c).join(F.map[c]) + p.slice(at + raw.length);
      });
    });
  }));
  /* a shared control code no neighbour placed: read by the font that prints most such empty pieces on its page */
  Object.keys(claims).filter(c => claims[c] > 1 && c.charCodeAt(0) < 0x20).forEach(c => {
    pages = pages.map((p, pg) => { if (p.indexOf(c) === -1) return p;
      const best = fonts.filter(F => F.map[c]).map(F => [F, F.mine.filter(x => x.pg === pg && !x.t.trim()).length]).sort((a, b) => b[1] - a[1])[0];
      return best && best[1] ? p.split(c).join(best[0].map[c]) : p; });
  });
  return pages.join('\f');
}

/* ---------- AN INTEGRAL'S LIMITS (29 Dec: Pearson 9MA0 June 2023 P2 10b printed its limits above and below the sign, "1" over "∫ f(x) dx = 21"
   over "−3"; the upper one read as a page number and dropped, the lower one left as a line of its own) ---------- */
/* a short figure or letter alone on the row just above (or below) the sign, set at its column, is its upper (or lower) limit */
function limits(rows) {
  rows = rows.slice();
  for (let r = 0; r < rows.length; r++) {
    const c = rows[r].indexOf('\u222b'); if (c < 0) continue;
    /* (the nearest row with words, a blank row between at most; the limit set by the sign or just right of it, as a power or a subscript is) */
    const at = (k, dir) => { if (!rows[k] || !rows[k].trim()) k += dir; return k >= 0 && k < rows.length ? k : -1; };
    const near = k => { if (k < 0) return null; const R = runs(rows[k]); return R.length === 1 && SHORT_LABEL_RE.test(R[0].t) && R[0].from >= c - 1 && R[0].from <= c + 6 ? R[0] : null; };
    const ku = at(r - 1, -1), kd = at(r + 1, 1), up = near(ku), down = near(kd);
    if (!up || !down) continue; /* (both limits, or it is another line's number) */
    rows[r] = rows[r].slice(0, c + 1) + mark('d', [down.t]) + mark('p', [up.t]) + rows[r].slice(c + 1);
    rows[ku] = ''; rows[kd] = '';
  }
  return rows;
}
/* ---------- THE WHOLE PASS ---------- */
/* what no rule rebuilt: a bracket piece becomes its Unicode piece, a Symbol letter its character; any other private-use glyph is left, so the site's guard still withholds it */
const leftovers = s => s.replace(new RegExp(PUA.source, 'g'), ch => PIECE[ch] || (ch.charCodeAt(0) >= 0xf020 && ch.charCodeAt(0) <= 0xf0ff && SYMBOL[ch.charCodeAt(0) - 0xf000]) || ch);
/* one page's layout text, and when known its words and drawn lines, to the same text with its maths as markers */
/* A TALL BRACKET'S TOP AND MIDDLE PARTED BY THE PAGE'S MARGIN NOTES (1 Jan: Pearson 1MA1 Nov 2019 2F Q30, "a = (5, 2)" with eight rows of
   "DO NOT WRITE IN THIS AREA" and blanks between its top and its middle, withheld as flattened maths): the rows between a top piece and the
   next row holding a middle piece, each blank or a margin note, go, so the bracket rules see it whole */
const TOP_PIECE = /[\uf8eb\uf8ee\uf8f1\u239b\u23a1\u23a7]/, MID_PIECE = /[\uf8ec\uf8ef\uf8f2\u239c\u23a2\u23a8]/, MAX_GAP = 12;
const closeGaps = rows => { const out = []; for (let i = 0; i < rows.length; i++) { out.push(rows[i]); if (!TOP_PIECE.test(rows[i]) || MID_PIECE.test(rows[i])) continue;
    let j = i + 1; const gap = r => !PUA.test(r) && !PIECE_ANY.test(r) && require('./patterns.js').NOT_WRITE_RE.test(r); while (j < rows.length && j - i <= MAX_GAP && gap(rows[j])) j++;
    if (j - i > 2 && j < rows.length && MID_PIECE.test(rows[j]) && rows.slice(i + 1, j).some(r => r.trim())) i = j - 1; }
  return out; };
/* A FRACTION IN A BRACKET TWO ROWS TALL (1 Jan: Pearson 1MA1 Nov 2018 1H Q14a, "(16/81)^(3/4)" set as "⎛ 16 ⎞ / ⎜⎝ ⎟⎠ / 81", its middle and
   bottom pieces squeezed on one row with nothing between, withheld as flattened maths): the top's words over the words under the squeezed
   row, within the bracket's columns, are that fraction, in round brackets, written on the squeezed row */
const SQUEEZED = /([\u239c\uf8ec][\u239d\uf8ed])(\s*)([\u239f\uf8f7][\u23a0\uf8f8])/;
const squeezedFractions = rows => { rows = rows.slice();
  for (let i = 1; i + 1 < rows.length; i++) { const m = SQUEEZED.exec(rows[i]); if (!m) continue; const a = m.index, b = a + m[0].length;
    const top = /([\u239b\uf8eb])([^\u239e\uf8f6]*)([\u239e\uf8f6])/.exec(rows[i - 1].slice(Math.max(0, a - 2), b + 2)); if (!top) continue;
    const t0 = Math.max(0, a - 2) + top.index, t1 = t0 + top[0].length, over = top[2].trim(), under = rows[i + 1].slice(t0, t1).trim();
    if (!over || !under || rows[i + 1].slice(0, t0).trim() && /\S$/.test(rows[i + 1].slice(0, t0))) continue;
    /* (its power, read already as raised on the top's row, goes after it: "⟦q:3␟4⟧") */
    const pw = /^\u27e6[pq]:[^\u27e7]*\u27e7/.exec(rows[i - 1].slice(t1)), t2 = t1 + (pw ? pw[0].length : 0);
    const put = '(' + mark('f', [over, under]) + ')' + (pw ? pw[0] : ''), pad = (r, x, y, w) => r.padEnd(y).slice(0, x) + w.padEnd(y - x) + r.padEnd(y).slice(y);
    rows[i - 1] = pad(rows[i - 1], t0, t2, ''); rows[i + 1] = pad(rows[i + 1], t0, t1, ''); rows[i] = rows[i].slice(0, a) + put + rows[i].slice(b); }
  return rows; };
/* THE LAYOUT ROW OF A HEIGHT ON THE PAGE: fitted from the words that occur once on the page and once in its rows (null where too few) */
function rowFit(rows, words) {
  const count = {}; rows.forEach(r => r.split(/\s+/).filter(Boolean).forEach(t => { count[t] = (count[t] || 0) + 1; }));
  const wc = {}; words.forEach(w => { wc[w.t] = (wc[w.t] || 0) + 1; });
  const pts = words.filter(w => w.t.length >= 3 && count[w.t] === 1 && wc[w.t] === 1).map(w => [w.y1, rows.findIndex(r => r.split(/\s+/).includes(w.t))]);
  if (pts.length < 3) return undefined; const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0), sxy = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0);
  if (!(sxx > 0)) return undefined; const k = sxy / sxx; return y => my + k * (y - mx);
}
/* TEXT SET TURNED A QUARTER (1 Jan: Pearson 1MA1 SAM 1H's scheme, its tables landscape on portrait pages under an upright page head,
   "x₁ =" read "x1 =": each word's box tall and thin, so no small word sat beside and below its letter): a word of three or more letters taller
   than wide, a letter alone wider than tall, or two letters whose nearest long word is turned, is turned text. Where five or more such long words are, those words are turned upright, their reading
   way by the order they come in (a turned line's next word above its last, or below); the powers and subscripts beside their letters are
   then found among them as on an upright page, after all the words as they are (so what an upright page finds is never lost). An upright page gives its words alone. */
const TALL = w => (w.y1 - w.y0) > (w.x1 - w.x0);
function uprightParts(words) {
  const long = words.filter(w => w.t.length >= 3), c = w => [(w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2];
  if (long.filter(TALL).length < 5) return [words];
  const near = w => { const [x, y] = c(w); let best = null, bd = Infinity; long.forEach(l => { const [a, b] = c(l), dd = (a - x) ** 2 + (b - y) ** 2; if (dd < bd) { bd = dd; best = l; } }); return best; };
  /* (one letter turned is wider than tall, its box the line's height across; two letters either way, so by their nearest long word) */
  const isT = w => w.t.length >= 3 ? TALL(w) : [...w.t].length === 1 ? (w.x1 - w.x0) > (w.y1 - w.y0) : TALL(near(w));
  const turned = words.filter(isT);
  let way = 0; for (let i = 1; i < turned.length; i++) { const a = turned[i - 1], b = turned[i]; if (Math.abs(a.x0 - b.x0) < 2 && a.t.length >= 2 && b.t.length >= 2) way += Math.sign(a.y0 - b.y0); }
  if (!way) return [words];
  return [words, turned.map(w => Object.assign({}, w, way > 0 ? { x0: -w.y1, x1: -w.y0, y0: w.x0, y1: w.x1 } : { x0: w.y0, x1: w.y1, y0: -w.x1, y1: -w.x0 }))];
}
function page(text, words, segs) {
  /* Symbol's letters first (a vector's "\uf02d 3" is "−3"), its bracket pieces kept for the vector rule */
  let rows = String(text).split('\n').map(r => r.replace(/[\uf020-\uf0e5\uf0ff]/g, ch => SYMBOL[ch.charCodeAt(0) - 0xf000] || ch));
  const d = words && words.length && segs ? drawn(words, segs) : null;
  /* the layout row of a height on the page: fitted from the words that occur once on the page and once in its rows */
  if (d) d.rowAt = rowFit(rows, words);
  /* the words as read upright, where the page's text is set turned (a landscape table in a portrait page) */
  const parts = words && words.length ? uprightParts(words) : [];
  if (rows.some(r => PUA.test(r))) rows = vectors(closeGaps(rows), d && d.bars, d);
  rows = limits(rows);
  /* columns first (stacked rows read by column), then what is found by its words */
  /* a word over or under a drawn bar is a fraction's, never a power */
  /* (a bar's line that is one word alone: a power inside a longer numerator, x⁹ over dx, is still a power) */
  const barWords = new Set(d ? [].concat(...d.bars.map(b => { const ov = b.over || [], un = b.under || []; return (ov.length === 1 ? ov : []).concat(un.length === 1 ? un : []); })) : []);
  rows = powers(rows, words, barWords);
  if (d) rows = applyRoots(rows, d);
  rows = fractions(rows, d && d.bars);
  if (d) rows = applyRaised(rows, d);
  if (d) rows = applyRoots(rows, d, true);
  /* last, the powers the layout kept on their base's row (none a bar's) */
  parts.forEach(ws => { const at = parts.length === 1 ? d && d.rowAt : rowFit(rows, ws); rows = applyInline(rows, inlinePowers(ws, barWords), at); });
  parts.forEach(ws => { const at = parts.length === 1 ? d && d.rowAt : rowFit(rows, ws); rows = applySubs(rows, inlineSubs(ws, barWords), at); });
  rows = rows.map(sideBySide).join('\n').split('\n');
  /* A VECTOR'S ARROW OVER ITS LETTERS (22 Dec: Pearson's DQ with its arrow on the row above): a row of arrows alone ("⎯⎯⎯→") over a row whose
     letters lie under one of them is those letters' arrow */
  for (let r = 0; r + 1 < rows.length; r++) { if (!/^[\s\u23af\u2192]*\u2192[\s\u23af\u2192]*$/.test(rows[r])) continue;
    let k = r + 1; while (k < rows.length - 1 && !rows[k].trim()) k++;
    for (const m of [...rows[r].matchAll(/\u23af*\u2192/g)].reverse()) { const a = m.index, b = a + m[0].length, below = [...rows[k].matchAll(/[A-Za-z]{1,3}/g)].find(x => x.index < b + 1 && x.index + x[0].length > a - 1);
      if (!below) continue; rows[k] = rows[k].slice(0, below.index) + mark('a', [below[0]]) + rows[k].slice(below.index + below[0].length); rows[r] = rows[r].slice(0, a) + ' '.repeat(b - a) + rows[r].slice(b); } }
  /* a barcode's font read as text (a run of backspaces and replacement marks) is page furniture; a control code no font's map read is dropped */
  /* a mean's bar a mark scheme sets before its letter (read ahead of x) goes after it: a combining mark follows its base. (A vector's
     arrow drawn over its letters on a row of its own is set over them above, by column.) */
  /* (a stretched accent comes as its pieces: one mark is one) */
  /* MT Extra's empty glyph (its .notdef, a box on the page too) set against a bracketed column, after a column or a space, is where the
     scalar product's dot belongs */
  const dot = r => r.replace(/(^|[\s\]\u23a4\u23a5\u23a6)\u239e\u239f\u23a0\u27e7])\ufffd(?=[\[\u23a1\u23a2\u23a3(\u239b\u239c\u239d])/g, '$1\u22c5');
  const marks = r => r.replace(/([\u0300-\u036f\u20d0-\u20ff])\1+/g, '$1').replace(/(^|[\s(|=])([\u0304\u0305]) ?(\p{L})/gu, (m, pre, acc, letter) => pre + letter + acc);
  return loneBars(emptyBoxes(squeezedFractions(rows.map(leftovers)))).map(r => marks(dot(r.replace(/[\u0008\ufffd]{3,}/g, '').replace(new RegExp(require('./patterns.js').CONTROL_CHARS.source, 'g'), '')))).join('\n');
}
const NEAR_ROWS = 3; /* (a tall bracket's top or bottom may sit a blank row or two away: 9FM0 Nov 2020 3A) */
/* AN EMPTY TALL BRACKET (1 Jan: AQA 8300's column-vector answer box, "Answer ⎛ ⎞ / ⎜ ⎟ / ⎝ ⎠", withheld as flattened maths): a top, middle
   and bottom each enclosing nothing, on rows near each other, is where an answer is written, never maths: its pieces go */
const EMPTY_PIECES = [/\u239b(\s*)\u239e/, /\u239c(\s*)\u239f/, /\u239d(\s*)\u23a0/];
const emptyBoxes = rows => { rows = rows.slice();
  for (let i = 0; i < rows.length; i++) { if (!EMPTY_PIECES[0].test(rows[i])) continue; const at = [i];
    for (let k = 1; k < EMPTY_PIECES.length; k++) { const j = rows.findIndex((r, n) => n > at[k - 1] && n <= at[k - 1] + NEAR_ROWS && EMPTY_PIECES[k].test(r)); if (j === -1) break; at.push(j); }
    if (at.length === EMPTY_PIECES.length) at.forEach((n, k) => { rows[n] = rows[n].replace(EMPTY_PIECES[k], m => ' '.repeat(m.length)); }); }
  return rows; };
/* A BRACKET'S MIDDLE PIECE WITH NO BRACKET ABOVE OR BELOW IT (1 Jan: Pearson's stem-and-leaf "Key: 15 ⎜ 8", a probability's "P(A ⎜B)", withheld
   as flattened maths): a font's bar set alone on its line, so the bar it draws, "|" */
const PIECE_ANY = /[\u239b-\u23ad]/;
const loneBars = rows => rows.map((r, i) => !/[\u239c\u239f]/.test(r) || /[\u239c\u239f]{2}|[\u239b\u239d\u239e\u23a0]/.test(r) || rows.slice(Math.max(0, i - NEAR_ROWS), i).concat(rows.slice(i + 1, i + 1 + NEAR_ROWS)).some(x => PIECE_ANY.test(x)) ? r : r.replace(/[\u239c\u239f]/g, '|'));
/* a whole document: pages split at form feeds, as pdftotext writes them; geo = { words: bboxPages(...), segs: svgPages(...) } */
/* (and a tall bracket the rows left as pieces, read again from where its glyphs are, where the page's glyphs are known: tools/lib/glyph-brackets.js) */
const layout = (text, geo) => fontFix(text, geo && geo.pieces, geo && geo.encodings, geo).split('\f')
  .map((p, i) => (geo && geo.glyphs && geo.glyphs[i] ? require('./glyph-brackets.js').glyphBrackets(p.split('\n'), geo.glyphs[i], geo.segs && geo.segs[i], geo.words && geo.words[i]).join('\n') : p))
  .map((p, i) => page(p, geo && geo.words && geo.words[i], geo && geo.segs && geo.segs[i])).join('\f');

/* ---------- MARKERS TO THE SITE'S MARKUP (on escaped text) ---------- */
const STACK = 'display:inline-flex;flex-direction:column;vertical-align:middle;text-align:center;line-height:1.2;margin:0 .15em';
function toHtml(s) {
  /* innermost first: a power inside a fraction, a fraction inside a root */
  for (let k = 0, t = String(s); ; k++) { const u = toHtml1(t); if (u === t || k > 4) return u; t = u; }
}
function toHtml1(s) {
  return String(s).replace(MARK_KIND_RE, (all, k, body) => { const p = body.split(SEP);
    if (k === 'f') return '<span class="m-frac" style="' + STACK + '"><span style="border-bottom:1px solid currentColor;padding:0 .2em">' + p[0] + '</span><span style="padding:0 .2em">' + p[1] + '</span></span>';
    if (k === 'p') return '<sup>' + p[0] + '</sup>';
    if (k === 'a') return '<span class="m-vec" style="display:inline-flex;flex-direction:column;line-height:1;vertical-align:bottom"><span style="font-size:.7em;text-align:center">\u2192</span><span>' + p[0] + '</span></span>';
    if (k === 'd') return '<sub>' + p[0] + '</sub>';
    if (k === 'q') return '<sup><span class="m-frac" style="' + STACK + ';font-size:.85em"><span style="border-bottom:1px solid currentColor;padding:0 .1em">' + p[0] + '</span><span style="padding:0 .1em">' + p[1] + '</span></span></sup>';
    if (k === 's') return '\u221a<span style="border-top:1px solid currentColor">' + p[0] + '</span>';
    if (k === 'r') return '<sup>' + p[0] + '</sup>√<span style="border-top:1px solid currentColor">' + p[1] + '</span>';
    /* a matrix: its rows apart by SEP, its cells by COL, set on a grid inside square brackets */
    if (k === 'x') { const cells = p.map(r => r.split(COL)), n = Math.max(...cells.map(r => r.length));
      return '<span class="m-vec m-mat" style="display:inline-grid;grid-template-columns:repeat(' + n + ',auto);column-gap:.8em;vertical-align:middle;text-align:center;line-height:1.2;margin:0 .15em;padding:0 .35em;border-left:1.5px solid currentColor;border-right:1.5px solid currentColor">' + cells.map(r => r.map(x => '<span>' + x + '</span>').join('')).join('') + '</span>'; }
    const side = k === 'm' ? '1.5px solid currentColor' : '1.5px solid currentColor', round = k === 'v' ? 'border-radius:.7em' : k === 'm' ? 'border-radius:0' : 'border-radius:.7em';
    return '<span class="m-vec" style="' + STACK + ';padding:0 .35em;border-left:' + side + ';border-right:' + side + ';' + round + '">' + p.map(x => '<span>' + x + '</span>').join('') + '</span>'; });
}
/* the same markers as plain words (an answer compared as text): a fraction "3/64", a vector "(−2, 3)", a power "^2", a root "3√64" */
const toPlain = s => String(s).replace(MARK_KIND_RE, (all, k, body) => { const p = body.split(SEP);
  return k === 'x' ? '[' + p.map(r => r.split(COL).join(', ')).join('; ') + ']' : k === 'f' ? p[0] + '/' + p[1] : k === 'a' ? p[0] + '\u20d7' : k === 'p' ? '^' + p[0] : k === 'd' ? '_' + p[0] : k === 'q' ? '^(' + p[0] + '/' + p[1] + ')' : k === 's' ? '\u221a' + p[0] : k === 'r' ? p[0] + '√' + p[1] : '(' + p.join(', ') + ')'; });

module.exports = { SYMBOL, PIECE_ANY, uprightParts, limits, PIECE_NAMES, namedFonts, fontGlyphs, DING_RE, inlinePowers, applyInline, inlineSubs, applySubs, sideBySide, fontPieces, fontFix, FONT_MAPS, layout, page, vectors, fractions, powers, drawn, applyRoots, applyRaised, bboxPages, svgPages, leftovers, toHtml, toPlain, mark, SEP, PUA };
