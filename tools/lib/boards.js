/* @family. — tools/lib/boards.js ONLY THE BOARDS' OWN PAPERS ON THE SITE (owner, 30 Dec: "we're not doing physics and maths tutor or first class maths
   or access tuition. All of this stuff is arbitrary in these companies."). A library row whose publisher (its own `company`, else its paper's) is a
   company that is no exam board or official body is never built into the site; the Ledger keeps it. The site's own (@family) stays. The bodies
   below are the exam boards and national authorities whose papers the site serves; a publisher named nowhere here is a company, and held back.
   Recorded in data/settings/owner.json (decisions › Whose papers are on the site). tools/checks/boards-only.js */
'use strict';
const OWN = '@family';
const BOARDS = new Set(['AQA', 'OCR', 'Edexcel', 'Pearson Edexcel', 'Pearson', 'WJEC', 'Eduqas', 'WJEC Eduqas', 'CCEA', 'SQA', 'CIE', 'Cambridge', 'Cambridge International',
  'IB', 'International Baccalaureate', 'Standards & Testing Agency', 'STA', 'DVSA', 'Ofqual', 'Department for Education', 'DfE']);
/* GL Assessment (the 11+ tests) is a company that sets the tests itself, so not plainly a board or a third party: kept until the owner says. */
const ASK = new Set(['GL Assessment']);
const board = who => { const w = String(who || '').trim(); return !w || w === OWN || BOARDS.has(w) || ASK.has(w); };
/* each row's publisher: its own company, else its paper's document row's (the rows given together) */
function publishers(rs) { const doc = new Map(); (rs || []).forEach(r => { if (r && r.kind === 'document' && r.paper_id && r.company) doc.set(r.paper_id, String(r.company).trim()); });
  return r => String((r && r.company) || (r && doc.get(r.paper_id)) || '').trim(); }
/* the rows a board or the site made, and those held back with why */
function keep(rs) { const of = publishers(rs), out = [], held = [];
  (rs || []).forEach(r => { const p = of(r); if (board(p)) out.push(r); else held.push({ id: r && (r.row_id || r.book_id || r.id), why: 'made by ' + p + ', no exam board (owner, 30 Dec)' }); });
  return { rows: out, held }; }
module.exports = { BOARDS, ASK, OWN, board, publishers, keep };
