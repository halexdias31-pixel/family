/* @family. — tools/gen/paper-reports.js A PAPER'S EXAMINER REPORT, READ PER QUESTION (owner, 25 Dec: "model (exemplar) answers and examiner
   reports are their own kinds of record beside question papers, inserts and mark schemes"). The chain's `report` entries come from each
   board's own listing (settings.json contentSources, each board's role words), never a link list. A report prints
   each question under a line of its own, "Question 7", "Question 7 (a) (ii)" (a contents line, with its dots, is not one); the words under
   it, to the next such line, are that question's. A line printed on most pages (a running head, "3 of 8", a copyright) is page furniture.
   Out: [{ question: '7aii', text }], text before the first question as question ''. Used by the marker's weights (js/mark-words.js). */
'use strict';
const path = require('path');
const HEAD = /^\s*Question\s+(\d{1,2})((?:\s*\(\s*[a-z]{1,4}\s*\))*)\s*$/i;
function split(t) {
  const pages = String(t || '').split('\f'), seen = new Map();
  const key = l => l.trim().replace(/\d+/g, '#');
  pages.forEach(p => new Set(p.split('\n').map(key).filter(Boolean)).forEach(k => seen.set(k, (seen.get(k) || 0) + 1)));
  const furniture = k => pages.length >= 3 && seen.get(k) >= pages.length / 2;
  const out = [{ question: '', lines: [] }];
  pages.join('\n').split('\n').forEach(l => {
    const h = HEAD.exec(l); /* (a question's line first: "Question #" is on most pages, yet never furniture) */
    if (!h && furniture(key(l))) return;
    if (h) { const q = h[1] + h[2].replace(/[\s()]/g, '').toLowerCase(); if (out[out.length - 1].question !== q) out.push({ question: q, lines: [] }); return; }
    out[out.length - 1].lines.push(l.replace(/\s+$/, ''));
  });
  return out.map(x => ({ question: x.question, text: x.lines.join('\n').replace(/^\n+|\n+$/g, '').replace(/\n{3,}/g, '\n\n') })).filter(x => x.text);
}
async function reportOf(chain, pid, cache) {
  const P = require('./paper-pdfs.js'), e = chain.papers.find(x => x.paper_id === pid && x.role === 'report'); if (!e) return null;
  return split(P.pdfText(await P.fetchTo(e.url, path.join(cache, pid + '.report.pdf'))));
}
module.exports = { split, reportOf, HEAD };
/* node tools/gen/paper-reports.js <paper_id>...: each paper's report, per question, as JSON (the files kept in .cache/papers) */
if (require.main === module) (async () => { const P = require('./paper-pdfs.js'), chain = P.chainOf('england'), cache = path.join(__dirname, '..', '..', '.cache', 'papers');
  for (const pid of process.argv.slice(2)) console.log(JSON.stringify({ paper_id: pid, report: await reportOf(chain, pid, cache) })); })().catch(e => { console.error(e.message); process.exit(1); });
