/* @family. — tools/lib/pdf-text.js ONE PDF TO TEXT (owner, 9 Dec: one path per job): every JavaScript tool that reads a PDF's words runs
   pdftotext here, with its own flags (-layout, -bbox, -l N) and nothing else; held by tools/checks/pdf-text.js. A failed read throws, as
   execFileSync does; a caller that wants '' on failure says so (`quiet`). because: owner */
'use strict';
const { execFileSync } = require('child_process');
function pdftotext(file, flags, opts) {
  opts = opts || {};
  const run = () => execFileSync('pdftotext', (flags || []).concat([file, '-']), { encoding: 'utf8', maxBuffer: opts.maxBuffer || 1 << 26, stdio: opts.stdio });
  if (!opts.quiet) return run();
  try { return run(); } catch (e) { return ''; }
}
module.exports = { pdftotext };
