/* @family. — tools/checks/sheet-id.js NO LEDGER (SPREADSHEET) ID IN A TRACKED FILE (CLAUDE.md, Privacy; a rule of tools/ci.js, Mark 2, 39). */
'use strict';
const SHEET = /docs\.google\.com\/spreadsheets\/d\/[A-Za-z0-9_-]{30,}|openById\(\s*['"][A-Za-z0-9_-]{30,}/;
const BINARY = /\.(png|jpe?g|gif|pdf|woff2?|ico|webp|mp3|zip)$/;
function run(text, tracked, plant) {
  const files = plant ? plant.files : null, bad = [];
  (files ? Object.keys(files) : tracked).filter(f => !BINARY.test(f)).forEach(f => {
    let t = ''; try { t = files ? files[f] : text(f); } catch (e) { return; }
    if (SHEET.test(t)) bad.push('a spreadsheet id in ' + f);
  });
  return bad;
}
module.exports = { BINARY, run, breaks: [{ what: 'an id in a file', files: { 'x.gs': "openById('" + 'A'.repeat(40) + "')" } }], fail: 'keep every spreadsheet id out of the repository', pass: 'no spreadsheet id' };
