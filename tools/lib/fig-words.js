/* @family. — tools/lib/fig-words.js A FIGURE NEVER CARRIES ITS QUESTION'S SENTENCE (feature audit, 26 Dec: Edexcel 1MA1 June 2024 2H 1, "ABC
   is a right-angled triangle." drawn in the figure and said again in the words, the crop off the PDF taking the line above the drawing in). A run
   of a figure's <text> on one line (one baseline) that reads three words or more of letters and is found in the question's own words is that
   sentence, taken out of the figure; a label ("19 cm", "A", "Not drawn accurately" where the words do not say it) stays. tools/checks/fig-words.js */
'use strict';
const NB = new RegExp(require('./patterns.js').NBSP_ENTITY.source, 'g');
const plain = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(NB, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
function drop(svg, html) {
  const said = plain(html); if (!said || typeof svg !== 'string') return svg;
  const T = [], re = /<text\b([^>]*)>([\s\S]*?)<\/text>/g; let m;
  while ((m = re.exec(svg))) { const y = /\by="([-\d.]+)"/.exec(m[1]); T.push({ at: m.index, end: re.lastIndex, y: y ? Math.round(+y[1]) : null, w: plain(m[2]) }); }
  const gone = new Set(), lines = {};
  T.forEach((t, i) => { if (t.y != null) (lines[t.y] = lines[t.y] || []).push(i); });
  Object.keys(lines).forEach(y => { const ix = lines[y], line = ix.map(i => T[i].w).join(' ').trim();
    if ((line.match(/[a-z]{2,}/g) || []).length >= 3 && said.includes(line)) ix.forEach(i => gone.add(i)); });
  if (!gone.size) return svg;
  let out = '', from = 0; T.forEach((t, i) => { if (gone.has(i)) { out += svg.slice(from, t.at); from = t.end; } });
  return out + svg.slice(from);
}
module.exports = { drop };
