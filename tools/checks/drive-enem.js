/* @family. — tools/checks/drive-enem.js AN UPLOADED ENEM PAPER IS READ (27 Dec: GitHub's runners are refused by download.inep.gov.br, so the
   owner's copies of INEP's own PDFs go in the uploaded folder): INEP's own file names, 2024_PV_impresso_D2_CD5.pdf and its _GB_ key, are read
   by the drive source (settings.json contentSources, DRIVE-ENEM) into the id the ENEM source gives (P-ENEM-MT-2411-2: paper and key), and that
   id, whose spec is letters only, is one of the scheme (tools/lib/paper-id.js), so the reader makes its questions. Planted: the source's month
   dropped; a parser that wants a digit in every spec. */
'use strict';
const path = require('path');
const OLD_PARSE = id => /^P-(?:([A-Z]+)-)?([0-9A-Z]*\d[0-9A-Z]*)-(\d\d)(\d\d)-([0-9A-Z]+)$/.exec(id);
function run(read, tracked, plant) {
  const bad = [], S = JSON.parse(read('data/settings/settings.json')).contentSources.value.sources.filter(s => s.kind === 'drive').map(s => Object.assign({}, s));
  if (plant && plant.nomm) S.forEach(s => { delete s.mm; });
  const D = require(path.join(__dirname, '..', 'drive-papers.js')), P = plant && plant.lib || require(path.join(__dirname, '..', 'lib', 'paper-id.js'));
  [['2024_PV_impresso_D2_CD5.pdf', 'qp'], ['2024_GB_impresso_D2_CD5.pdf', 'ms']].forEach(([n, role]) => {
    const r = S.map(s => D.read(s, n, null, new Set())).find(x => x.paper_id) || {};
    if (r.paper_id !== 'P-ENEM-MT-2411-2' || r.role !== role) bad.push(n + ' is not read as P-ENEM-MT-2411-2 ' + role + ': ' + JSON.stringify(r));
  });
  const m = P.parse('P-ENEM-MT-2411-2');
  if (!m || [...m].slice(1).join('|') !== 'ENEM|MT|24|11|2' || P.ofQuestion('Q-ENEM-MT-2411-2-136') !== 'P-ENEM-MT-2411-2' || P.parse('P-MT-2411-2')) bad.push('an ENEM paper id (letters-only spec) is not of the scheme in tools/lib/paper-id.js');
  return bad;
}
module.exports = { run, fail: 'an uploaded ENEM paper is not read into its paper id', pass: 'an uploaded ENEM paper and key are read as P-ENEM-MT-2411-2',
  breaks: [{ what: 'the drive source\'s month dropped', nomm: true }, { what: 'a parser that wants a digit in every spec', lib: { parse: OLD_PARSE, ofQuestion: () => null } }] };
