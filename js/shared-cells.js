/* @family. — js/shared-cells.js A CELL READ AS TEXT OR AS A NUMBER: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob); named to load first of the shared files (A–Z on the backend). because: should.once (least work: say each fact once, at its source) */
const S = v => String(v ?? '').trim();
/* A LIST DETAIL'S VALUES (LIST_FIELDS, from data/settings/schema.json): an array, each value as it is; a value that is no array is one value.
   UNTIL lists-real-13dec IS DONE a Ledger cell may still hold the old comma-joined string, read as its parts here alone (listLegacy_); the
   next PR takes that out, so no reader splits a detail at commas (tools/checks/real-lists.js). because: should.once */
const listLegacy_ = v => S(v).split(',').map(S).filter(Boolean);
const listOf_ = v => (Array.isArray(v) ? v.map(S).filter(Boolean) : v == null || S(v) === '' ? [] : listLegacy_(v));
/* A CELL READ AS A WORD TO MATCH: trimmed, lower case; one rule both sides (it was written in js/core.js and backend/constants.gs, tools/checks/shared-once.js). */
const norm = v => S(v).toLowerCase();
/* because: number (a money cell read as a number) */
const N = v => { const x = parseFloat(String(v ?? '').replace(/[£$,\s]/g, '')); return isNaN(x) ? 0 : x; };
