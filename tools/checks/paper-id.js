/* @family. — tools/checks/paper-id.js ONE PAPER ID (owner, 9 Dec: one path per job): no tool parses a paper's or a question's id
   (P-[BOARD-]SPEC-YYMM-PAPER, Q-<the same>-<place>) by its own pattern; tools/lib/paper-id.js is the one parser. Also proves the parser on
   made-up ids. Planted: a reader with its own id pattern; a parser that drops the board. because: owner */
'use strict';
const path = require('path');
const ONE = 'tools/lib/paper-id.js', OWN = /\/\^[PQ]-\((?:\?:)?\(?(?:\[A-Z\]|\(\?:\[A-Z\])/;
function run(read, tracked, plant) {
  const bad = [], src = f => plant && plant.files && f in plant.files ? plant.files[f] : read(f);
  const files = plant && plant.files ? Object.keys(plant.files) : tracked.filter(f => /^(?:tools|js)\/.*\.js$/.test(f) && !f.startsWith('tools/checks/') && f !== ONE);
  files.forEach(f => { if (f !== ONE && OWN.test(src(f))) bad.push(f + ' parses a paper id by its own pattern (use tools/lib/paper-id.js)'); });
  const P = plant && plant.lib || require(path.join(__dirname, '..', 'lib', 'paper-id.js'));
  const m = P.parse('P-AQA-8300-2306-1F'), n = P.parse('P-1MA1-1811-1H');
  if (!m || [...m].slice(1).join('|') !== 'AQA|8300|23|06|1F' || !n || n[1] !== '' || n[2] !== '1MA1' || P.parse('P-1MA1-1811') || P.ofQuestion('Q-AQA-8300-2306-1F-3a') !== 'P-AQA-8300-2306-1F')
    bad.push('tools/lib/paper-id.js does not read made-up ids as the scheme says');
  return bad;
}
module.exports = { run,
  fail: 'a paper id is parsed in more than one place, or the one parser misreads',
  pass: 'one paper id parser (tools/lib/paper-id.js)',
  breaks: [
    { what: 'a reader with its own id pattern', files: { 'tools/gen/paper-pdfs.js': "const m = /^P-(?:([A-Z]+)-)?([0-9A-Z]*\\d[0-9A-Z]*)-\\d{4}-/.exec(pid);" } },
    { what: 'a parser that drops the board', files: {}, lib: { parse: id => /^P-(?:[A-Z]+-)?(\w+)-(\d\d)(\d\d)-(\w+)$/.exec(id), ofQuestion: () => null } }
  ] };
