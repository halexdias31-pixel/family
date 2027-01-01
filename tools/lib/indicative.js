/* @family. — tools/lib/indicative.js A SCHEME'S OWN EXEMPLARS, READ COLUMN BY COLUMN (owner, 1 Jan: the written marker tested against the
   boards' own answers, never students'). AQA's English schemes print a three-column grid, "Level | Skills Descriptors | Indicative Standard",
   the third an answer written to each level's standard. Read from the layout text (pdftotext -layout): a grid starts at its header line,
   which places the third column; each level's head line ("Level 4 …") starts its entry, the column's words on its own line and the lines
   after it (to the next head or header, or `END` lines of none) are its exemplar. A line's words belong to the column where a gap of `GAP`
   spaces or more opens within `SLACK` of the column's start (the layout drifts line to line), else none. Out: [{ at, end, col, levels: [{ n, lo, hi,
   text }] }], the marks each level's own ("16–20 marks") where its column prints them. */
'use strict';
const HEADER = /^(\s*)Level\s{2,}Skills\s+Descriptors\s{2,}Indicative\s+Standard\s*$/i, HEAD = /^\s*Level\s+([1-9])\b/, GAP = 3, SLACK = 8, END = require('../../data/settings/settings.json').essayGrids.value.exemplarEnd;
function colText(line, col) {
  if (line.length <= col - SLACK) return '';
  const re = new RegExp('\\s{' + GAP + ',}', 'g'); let m, best = -1;
  while ((m = re.exec(line))) { const s = m.index + m[0].length; if (Math.abs(s - col) <= SLACK) { best = s; break; } }
  return best < 0 ? (/^\s{8,}/.test(line) && Math.abs(line.search(/\S/) - col) <= SLACK ? line.trim() : '') : line.slice(best).trim();
}
function grids(text) {
  const L = String(text || '').split('\n'), out = [];
  for (let i = 0; i < L.length; i++) { const h = HEADER.exec(L[i]); if (!h) continue;
    const col = L[i].search(/Indicative/i), levels = []; let cur = null, idle = 0, j = i + 1;
    for (; j < L.length && !HEADER.test(L[j]) && idle < END; j++) {
      const m = HEAD.exec(L[j]); if (m) { cur = { n: +m[1], text: [] }; levels.push(cur); idle = 0; }
      if (!cur) continue; const t = colText(L[j], col); if (t) { cur.text.push(t); idle = 0; } else idle++;
      const mk = /(\d+)\s*[–-]\s*(\d+)\s*marks/.exec(L[j].slice(0, Math.max(0, col - 2))); if (mk && cur.lo == null) { cur.lo = +mk[1]; cur.hi = +mk[2]; } }
    if (levels.length >= 2) out.push({ at: i, end: j, col, levels: levels.map(l => ({ n: l.n, lo: l.lo, hi: l.hi, text: l.text.join(' ').replace(/\s+/g, ' ').trim() })) });
    i = j - 1; }
  return out;
}
/* THE SCHEME WITHOUT ITS EXEMPLARS: the text from the last grid's end to this one's, each grid line cut before the third column, so an
   exemplar is never marked against its own words */
function bare(text, g, from) { const L = String(text || '').split('\n');
  return L.slice(from, g.end).map((l, k) => (from + k >= g.at ? l.slice(0, Math.max(0, g.col - 2)) : l)).join('\n'); }
module.exports = { bare, grids, colText, GAP, SLACK, END };
