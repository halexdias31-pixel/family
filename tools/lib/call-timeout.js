/* @family. — tools/lib/call-timeout.js NO ONE PROGRAM HOLDS THE PAPERS READ (papers runs 52896536656 and 52956687092, 31 Dec: one paper's read
   went silent for 46 minutes past its budget and the step was killed at 70, nothing packed). Loaded first into the reader (tools/import.js read,
   node --require), it gives every synchronous child program (pdftotext, pdftohtml, pdftocairo, tesseract, python3, curl…) a timeout when its
   caller gave none: a call that hangs (never one of our own node steps) is killed and throws (or returns its error), so that paper is left as not read and the budget holds.
   tools/checks/papers-budget.js */
'use strict';
const cp = require('child_process'), CALL_MS = 8 * 60e3;
const timed = o => (o && o.timeout) ? o : Object.assign({}, o || {}, { timeout: CALL_MS });
for (const name of ['execFileSync', 'spawnSync']) { const f = cp[name];
  cp[name] = function (file, args, o) { if (file === process.execPath) return f.apply(this, arguments); /* (a node step of our own keeps its own limits) */ if (Array.isArray(args)) return f.call(this, file, args, timed(o)); return f.call(this, file, timed(args)); }; }
{ const f = cp.execSync; cp.execSync = function (c, o) { return f.call(this, c, timed(o)); }; }
module.exports = { CALL_MS };
