/* @family. — tools/lib/level-grids.js A PAPER'S SHARED LEVEL GRID GIVEN TO EACH QUESTION THAT USES IT (owner, 1 Jan: essays marked by the site,
   no AI). Many schemes print one levels-of-response grid per paper or section ("Levels of Response: 10 marks", AQA RS; "Level 6: 13–15 marks",
   OCR literature; AQA 8702's "Mark / AO / Typical features" table) and under each question only its indicative content: the question's key then
   held no ladder and the written marker (js/mark-words.js) could not level it. grids(text): each run of level heads at a line's start (the next
   within `GAP` lines, a number not said twice), to `TAIL` lines past its last, read by the marker's own mwScheme_ into a ladder of two or more; attach(got, text): a
   part of `MIN` marks or more whose own key reads no ladder is given the grid whose top is its marks, the nearest one printed before its key
   (else the first), once. Never a grid whose top is not the part's marks, save two objectives' grids summing to them, or a grid short by a spelling-and-punctuation allowance (`SPAG_MAX`). Its numbers: settings.json essayGrids. Checked by tools/checks/level-grids.js. because: owner */
'use strict';
const { mwScheme_ } = require('../../js/mark-words.js');
const E_ = require('../../data/settings/settings.json').essayGrids.value, TABLE = require('../../js/mark-words.js').MW_TABLE, ROW = /^[ \t]*[1-9](?:[ \t]*\([A-Za-z ]+\))?[ \t]+\d+[ \t]*[-–—][ \t]*\d+[ \t]+\S/, SPAG = /spelling|punctuation|\bspag\b|technical accuracy/i, SPAG_MAX = 4, NEAR = E_.spagNear, GAP = E_.gap, TAIL = E_.tail, MIN = 4, HEAD = /^\s{0,16}(?:level|band|L)\s*[1-9]\b(?!\s*(?:for|if|and|or|to|is|are|will|material|descriptors?)\b)/i;
function grids(text) {
  const L = String(text || '').split('\n'), out = []; let i = 0;
  while (i < L.length) {
    /* (a "Level   Marks   Descriptors" table, its rows "3   7–9   • …", AQA politics printing one for its three 9-mark parts) */
    if (TABLE.test(L[i])) { let last = i; for (let j = i + 1; j < L.length && j - last <= GAP && !TABLE.test(L[j]); j++) if (ROW.test(L[j])) last = j;
      const block = L.slice(i, Math.min(L.length, last + TAIL)).join('\n'), S = mwScheme_(block, 0), lv = S ? S.levels : [];
      if (lv.length >= 2) out.push({ top: Math.max(...lv.map(l => l.hi)), text: block, at: L.slice(0, i).join('\n').length });
      i = last + 1; continue; }
    if (!HEAD.test(L[i])) { i++; continue; }
    const num = k => +/([1-9])/.exec(L[k].replace(/^\s*\S*?(?=[1-9])/i, ''))[1], seen = new Set([num(i)]);
    let last = i; for (let j = i + 1; j < L.length && j - last <= GAP; j++) if (HEAD.test(L[j])) { if (seen.has(num(j))) break; seen.add(num(j)); last = j; } /* a number again: the next grid */
    const from = i, to = Math.min(L.length, last + TAIL, ...L.map((l, k) => (k > last && HEAD.test(l) ? k : Infinity))), block = L.slice(from, to).join('\n'), S = mwScheme_(block, 0), lv = S ? S.levels : [];
    if (lv.length >= 2 && new Set(lv.map(l => l.n)).size === lv.length) out.push({ top: Math.max(...lv.map(l => l.hi)), text: block, at: L.slice(0, from).join('\n').length });
    i = last + 1; }
  return out;
}
function attach(got, text) {
  const G = grids(text); if (!G.length) return 0; const T = String(text || ''); let n = 0;
  got.forEach(g => { const of = +g.marks; if (!(of >= MIN) || !g.answer) return; const own = mwScheme_(g.answer, of); if (own && own.levels.length >= 2) return;
    const at = T.indexOf(String(g.answer).replace(/<[^>]+>/g, ' ').trim().slice(0, E_.opening)), near = L => { const b = L.filter(x => at >= 0 && x.at < at); return b.length ? b[b.length - 1] : L[0]; };
    let fit = G.filter(x => x.top === of), give = fit.length ? [near(fit)] : null;
    /* (marks split between two objectives, each its own grid: AQA RS's "10 marks – AO1" and "15 marks – AO2" for a 25-mark part, each given
       as an objective's ladder, "AOn (m marks)", which the marker sums) */
    if (!give) { const pairs = []; G.forEach((x, i) => G.forEach((y, j) => { if (i < j && x.top + y.top === of && x.top !== y.top) pairs.push([x, y]); }));
      if (pairs.length) { const p = pairs[0]; give = p.map(x => Object.assign({}, x, { text: 'AO' + ((/\bAO([1-9])\b/.exec(T.slice(Math.max(0, x.at - E_.aoReach), x.at + E_.aoReach)) || [0, p.indexOf(x) + 1])[1]) + ' grid (' + x.top + ' marks)\n' + x.text })); } }
    /* (or a grid a few marks short of the part, those marks for spelling and punctuation: AQA 8702's 30 and 4, the allowance named in the part's key or within `NEAR` letters above the grid, the 4 left unmarked, never given) */
    if (!give) { fit = G.filter(x => x.top < of && of - x.top <= SPAG_MAX && (SPAG.test(g.answer) || SPAG.test(T.slice(Math.max(0, x.at - NEAR), x.at)))); if (fit.length) give = [near(fit)]; }
    if (!give) return; g.answer = g.answer + '\n' + give.map(x => x.text).join('\n'); g.grid = give.length; n++; });
  return n;
}
module.exports = { grids, attach, GAP, TAIL, MIN };
