/* @family. — tools/checks/papers-walk-first.js A PAPER THE WALK FAILED IS READ FIRST (1 Jan: STA KS2 2026 P1 read whole by the reader for days,
   still failing the walk, 13 of 36 schemes missing live, waiting behind thousands of held papers): tools/gen/paper-pdfs.js readOrder puts the
   held papers the last walk's file hides for a fault of their own (walkFailed) first, before the new ones (1,847 new, most left again each run, filled the budget); a paper hidden by time alone is not
   among them; papers.yml fetches that file. Planted: the walk's failures not first; a time-only entry counted; the file not fetched. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), P = require('../gen/paper-pdfs.js');
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [], R = read || (f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8'));
  const papers = ['P-A-1', 'P-A-2', 'P-A-3', 'P-N-1'].map(id => ({ paper_id: id, role: 'qp' }));
  const f = path.join(os.tmpdir(), 'walk-first-' + process.pid + '.json');
  fs.writeFileSync(f, JSON.stringify({ slow: 0, failed: { 'P-A-3': { classes: ['scheme-partial'] }, 'P-A-2': { classes: ['walk-error'] } } }));
  const failed = p === 'time' ? new Set(['P-A-3', 'P-A-2']) : P.walkFailed(f); fs.unlinkSync(f);
  const held = papers.slice(0, 3).map(x => x.paper_id), order = p === 'last' ? P.readOrder(held, papers, new Set(held)) : P.readOrder(held, papers, new Set(held), null, null, failed);
  if (order.join(' ') !== 'P-A-3 P-N-1 P-A-1 P-A-2') out.push('the read order is ' + order.join(' ') + ', not the one the walk failed, then the new paper, then the rest');
  let wf = R('.github/workflows/papers.yml'); if (p === 'fetch') wf = wf.replace('> .cache/walk-hidden.json', '> /dev/null');
  const to = (/unzip -p \/tmp\/pw\.zip papers-hidden\.json > (\S+)/.exec(wf) || [])[1];
  let src = R('tools/gen/paper-pdfs.js'); if (p === 'path') src = src.replace("walkFailed(WALK_FILE)", "walkFailed(path.join(CACHE, 'walk-hidden.json'))");
  if (!to) out.push('papers.yml does not fetch the last walk\'s file');
  else if (path.resolve(__dirname, '../..', to) !== P.WALK_FILE || !/readOrder\([^\n]*walkFailed\(WALK_FILE\)[,)]/.test(src)) out.push('the reader reads the walk\'s file from another place than papers.yml writes it (' + to + ')');
  return out;
}
module.exports = { run, fail: 'a paper the walk failed waits behind the held papers', pass: 'a paper the walk failed for a fault of its own is read first',
  breaks: [{ what: 'the walk\'s failures not first', p: 'last' }, { what: 'a time-only entry counted', p: 'time' }, { what: 'the file not fetched', p: 'fetch' }, { what: 'read from another place', p: 'path' }] };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length); o.forEach(x => console.error('papers-walk-first: ' + x));
  console.log('papers-walk-first: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
