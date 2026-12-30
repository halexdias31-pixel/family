/* @family. — tools/lib/boards.js ONLY THE BOARDS' OWN PAPERS ON THE SITE (owner, 30 Dec: "we're not doing physics and maths tutor or first class maths
   or access tuition. All of this stuff is arbitrary in these companies."). A library row whose publisher (its own `company`, else its paper's) is a
   company that is no exam board or official body is never built into the site; the Ledger keeps it. The site's own (@family) stays. The bodies
   are the library's own closed list of boards and their long names (tools/lib/library-schema.js); a publisher named nowhere there is a company, held back.
   Recorded in data/settings/owner.json (decisions › Whose papers are on the site). tools/checks/boards-only.js */
'use strict';
const OWN = '@family';
const LS = require('./library-schema.js');
const BOARDS = new Set(LS.BOARDS.concat(LS.BOARD_NAMES)); /* the library's closed list of boards (tools/library-schema.js BOARDS, BOARD_NAMES), the one source */
/* none left to ask (owner, 30 Dec: GL Assessment, the 11+ tests, is a company) */
const ASK = new Set([]);
/* A PAPER WHOSE ROWS NAME NO PUBLISHER, by its family: P-1CMP-* (no document company) are 1st Class Maths' primary sheets, by their own id
   (1CM is this library's prefix for 1st Class Maths; commit 5fea0d2, 18 Sep: their names match the publishers' sheets) */
const FAMILY = [['P-1CMP-', '1st Class Maths']];
const byFamily = id => (FAMILY.find(([f]) => String(id || '').indexOf(f) === 0) || [])[1] || '';
const board = who => { const w = String(who || '').trim(); return !w || w === OWN || BOARDS.has(w) || ASK.has(w); };
/* each row's publisher: its own company, else its paper's document row's (the rows given together) */
function publishers(rs) { const doc = new Map(); (rs || []).forEach(r => { if (r && r.kind === 'document' && r.paper_id && r.company) doc.set(r.paper_id, String(r.company).trim()); });
  return r => String((r && r.company) || (r && doc.get(r.paper_id)) || (r && byFamily(r.paper_id)) || '').trim(); }
/* the rows a board or the site made, and those held back with why */
function keep(rs) { const of = publishers(rs), out = [], held = [];
  (rs || []).forEach(r => { const p = of(r); if (board(p)) out.push(r); else held.push({ id: r && (r.row_id || r.book_id || r.id), why: 'made by ' + p + ', no exam board (owner, 30 Dec)' }); });
  return { rows: out, held }; }
module.exports = { BOARDS, ASK, OWN, board, publishers, keep };
