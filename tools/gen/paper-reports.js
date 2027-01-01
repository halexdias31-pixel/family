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
  const t = P.pdfText(await P.fetchTo(e.url, path.join(cache, pid + '.report.pdf'))), out = split(t); out.raw = t; return out;
}
/* EACH PART GIVEN WHAT ITS REPORT SAYS OF IT (owner, 1 Jan: essays marked by the site from the boards' own words; never learned from students):
   a part of `MIN` marks or more takes the report's words under its own head ("7aii"), else under its question's ("7"), once; a place and a
   head match by their letters and numbers, a boxed "01.1" as "1.1". As the row's `examiner_report`, one of the marker's extras
   (js/mark-levels.js markExtras_), never shown. The report is fetched only for a paper holding such a part. */
const MIN = 4, placeKey = p => String(p || '').toLowerCase().replace(/^0+(?=\d)/, '').replace(/[^a-z0-9]/g, '');
/* (a report that heads each part by its number and its own opening words, AQA's "1.1 Examine why there are different Christian views…":
   a line opening on the part's number, boxed or not, then `OWN` of the question's first words; the part's text runs to the next part found) */
const OWN = 3, wordsOf = t => String(t || '').replace(/<[^>]+>/g, ' ').toLowerCase().match(/[a-z']+/g) || [];
function byOwnWords(got, raw) {
  const L = String(raw || '').split('\n'), at = [];
  got.forEach(g => { if (!(+g.marks >= MIN)) return; const w = wordsOf(g.words).slice(0, OWN); if (w.length < OWN) return;
    const re = new RegExp('^\\s*(?:question\\s*)?0?' + String(g.place).replace(/^0+/, '').replace(/[.()\s]/g, '').replace(/^(\d+)(?=[a-z\d])/, '$1[.\\s()]*0?') + '\\)?\\s+', 'i');
    const i = L.findIndex(l => re.test(l) && wordsOf(l.replace(re, '')).slice(0, OWN).join(' ') === w.join(' ')); if (i >= 0) at.push({ g, i }); });
  at.sort((a, b) => a.i - b.i);
  return new Map(at.map((x, k) => [x.g, L.slice(x.i + 1, k + 1 < at.length ? at[k + 1].i : L.length).join('\n').replace(/\n{3,}/g, '\n\n').trim()]));
}
/* WHAT THE BEST ANSWERS DID, only: a report's sentences praising answers ("The best answers considered…", "Stronger responses…"), never
   what weaker ones did, so an extra only ever credits what the examiners rewarded */
const PRAISE = /\b(?:best|strong(?:er|est)?|good|better|successful|high(?:er)?[- ](?:scoring|level|achieving)|top[- ](?:level|band)|excellent|most effective|credit(?:ed)?|rewarded)\b/i,
  BLAME = /\b(?:weak(?:er|est)?|poor(?:er)?|less successful|limited|lower|fail(?:ed|ing)?|misread|confus|did not|didn't|few)\b/i;
const good = t => (String(t || '').replace(/\s+/g, ' ').match(/[^.!?]+[.!?]/g) || []).filter(x => PRAISE.test(x) && !BLAME.test(x)).map(x => x.trim()).join(' ');
function give(got, rep) {
  if (!rep) return 0; const by = new Map(rep.filter(r => r.question).map(r => [placeKey(r.question), r.text])), own = by.size ? new Map() : byOwnWords(got, rep.raw); let n = 0;
  got.forEach(g => { if (!(+g.marks >= MIN)) return; const k = placeKey(g.place), t = good(by.get(k) || by.get(String(parseInt(k, 10))) || own.get(g)); if (t) { g.report = t; n++; } });
  return n;
}
module.exports = { split, reportOf, give, good, placeKey, HEAD, MIN };
/* node tools/gen/paper-reports.js <paper_id>...: each paper's report, per question, as JSON (the files kept in .cache/papers) */
if (require.main === module) (async () => { const P = require('./paper-pdfs.js'), chain = P.chainOf('england'), cache = path.join(__dirname, '..', '..', '.cache', 'papers');
  for (const pid of process.argv.slice(2)) console.log(JSON.stringify({ paper_id: pid, report: await reportOf(chain, pid, cache) })); })().catch(e => { console.error(e.message); process.exit(1); });
