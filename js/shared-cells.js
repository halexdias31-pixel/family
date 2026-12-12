/* @family. — js/shared-cells.js A CELL READ AS TEXT OR AS A NUMBER: a piece of the code both sides run (js/shared.js says how; backend/files.json takes js/shared*.js by the glob); named to load first of the shared files (A–Z on the backend). because: should.once (least work: say each fact once, at its source) */
const S = v => String(v ?? '').trim();
/* A CELL READ AS A WORD TO MATCH: trimmed, lower case; one rule both sides (it was written in js/core.js and backend/constants.gs, tools/checks/shared-once.js). */
const norm = v => S(v).toLowerCase();
/* because: number (a money cell read as a number) */
const N = v => { const x = parseFloat(String(v ?? '').replace(/[£$,\s]/g, '')); return isNaN(x) ? 0 : x; };
