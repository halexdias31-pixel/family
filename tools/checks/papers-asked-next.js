/* @family. — tools/checks/papers-asked-next.js A HELD PAPER THE SERVER CAN NOT MARK IS READ EARLY (1 Jan: 43 papers, 524 keys holding their
   scheme's page, withheld as "key does not mark its own answer", read in the Ledger's order behind ~5,000 others). tools/gen/paper-pdfs.js
   askedPapers on a made-up status file names the papers of the questions withheld for the server marker's causes (with their why after ":"),
   never another cause's; the reader puts them with `withheld` in readOrder; papers.yml writes the file where the reader reads it.
   Planted: another cause taken; the reader not reading it; the file not fetched. */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), ROOT = path.join(__dirname, '..', '..');
function run(read, tracked, plant) {
  const p = plant && plant.p, rd = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8')), out = [], P = require('../gen/paper-pdfs.js'), PW = require('../lib/public-words.js');
  const C = PW.ASKED.map(c => c[1]), why = { [C[0]]: ['Q-A-1'], [C[1] + ': key lost']: ['Q-B-1'], 'lost: ~fig': ['Q-C-1'] };
  if (p === 'cause') why[C[0]].push('Q-C-1');
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'asked-')), 's.json'); fs.writeFileSync(f, JSON.stringify({ why }));
  const rows = [{ row_id: 'Q-A-1', paper_id: 'P-A' }, { row_id: 'Q-B-1', paper_id: 'P-B' }, { row_id: 'Q-C-1', paper_id: 'P-C' }];
  const got = [...P.askedPapers(f, rows)].sort().join(' ');
  if (got !== 'P-A P-B') out.push('the server marker\'s papers read as ' + JSON.stringify(got) + ', not "P-A P-B"');
  let src = rd('tools/gen/paper-pdfs.js'); if (p === 'call') src = src.replace('...askedPapers(ASKED_FILE, all)', '');
  if (!/readOrder\([^\n]*\.\.\.askedPapers\(ASKED_FILE, all\)/.test(src)) out.push('tools/gen/paper-pdfs.js does not read them early (readOrder askedPapers)');
  let y = rd('.github/workflows/papers.yml'); if (p === 'fetch') y = y.replace('> .cache/question-status.json', '> /dev/null');
  if (path.resolve(ROOT, '.cache/question-status.json') !== P.ASKED_FILE || y.indexOf('> .cache/question-status.json') === -1) out.push('papers.yml does not write the status file where the reader reads it');
  return out;
}
module.exports = { run, fail: 'a paper the server can not mark waits behind every held paper', pass: 'a paper the server can not mark is read early',
  breaks: [{ what: 'another cause taken', p: 'cause' }, { what: 'the reader not reading it', p: 'call' }, { what: 'the file not fetched', p: 'fetch' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('papers-asked-next: ' + x)); const miss = module.exports.breaks.filter(b => !run(null, null, b).length);
  miss.forEach(b => console.error('papers-asked-next: break not caught: ' + b.what)); console.log('papers-asked-next: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
