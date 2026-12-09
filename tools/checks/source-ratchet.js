/* @family. — tools/checks/source-ratchet.js NO SOURCE BY NAME (owner, 9 Dec: every import source makes ordinary tasks with details; a new source
   is one entry in data/settings/sources.json): tools/source-audit.js finds the importer's code naming a source (its id, publisher, company or
   site, in a string or regex); each place must be in tools/source-ratchet.json `allow` ('file id': count), and an entry above what the code
   has fails too, so the list only shrinks. A rule of tools/ci.js. */
'use strict';
const A = require('../source-audit.js');
function run(text, tracked, plant) {
  const files = A.trackedFiles(), allow = JSON.parse(text('tools/source-ratchet.json')).allow, have = {}, out = [];
  if (plant) Object.assign(files, plant.files);
  A.audit(files).forEach(x => { const k = x.at.split(':')[0] + ' ' + x.id; (have[k] = have[k] || []).push(x); });
  Object.keys(have).forEach(k => { if (have[k].length > (allow[k] || 0)) out.push('source by name: ' + have[k].map(x => x.at + ' ' + x.text).join(', ') + ' (move it into a sources.json property; allowed ' + (allow[k] || 0) + ')'); });
  if (!plant) Object.keys(allow).forEach(k => { if ((have[k] || []).length < allow[k]) out.push('tools/source-ratchet.json allows ' + allow[k] + ' for ' + k + ' but the code has ' + (have[k] || []).length + ': lower it'); });
  return out;
}
module.exports = { run, breaks: [
  { what: "a paper id's board tested by name", files: { 'tools/gen/paper-pdfs.js': "const f = pid => /^P-STA-/.test(pid);" } },
  { what: 'a publisher compared by name', files: { 'tools/worksheets.js': "const f = s => s.company === 'Corbett Maths';" } },
  { what: 'a list of boards', files: { 'tools/content.js': "const boards = ['AQA', 'Edexcel', 'OCR'];" } }],
  fail: 'the importer names a source outside tools/source-ratchet.json: put the difference in a sources.json property read generically', pass: 'no source named in the importer beyond the shrinking allowlist' };
