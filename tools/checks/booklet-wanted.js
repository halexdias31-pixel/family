/* @family. — tools/checks/booklet-wanted.js A BOOKLET A PAPER NAMES AND NO LISTING GIVES IS COUNTED (31 Dec: OCR J384 June 2019 01 sends its
   reader to "Fig. 1 in the separate Resource Booklet", no entry names one, its questions withheld unseen). tools/gen/paper-pdfs.js wantsBooklet
   over made-up papers: the one naming a booklet with none listed is found; one with its insert listed, or naming none, is not. Planted: the
   listing's inserts not looked at, and "resources booklet" not read. because: owner (what waits is counted and named) */
'use strict';
const path = require('path'), fs = require('fs'), Module = require('module');
const FILE = path.join(__dirname, '..', 'gen', 'paper-pdfs.js');
const TEXT = { A: 'Study Fig. 1 in the separate Resource Booklet.', B: 'Study Figure 2 in the resources booklet.', C: 'Study Fig. 3 in the Resource Booklet.', D: 'Work out x.' };
const PAPERS = [{ paper_id: 'C', role: 'insert' }, { paper_id: 'A', role: 'qp' }];
function load(src) { const m = new Module(FILE, module); m.filename = FILE; m.paths = Module._nodeModulePaths(path.dirname(FILE)); m._compile(src, FILE); return m.exports; }
const got = M => M.wantsBooklet(Object.keys(TEXT), p => TEXT[p], PAPERS).join();
function run() {
  const src = fs.readFileSync(FILE, 'utf8'), out = [], g = got(load(src));
  if (g !== 'A,B') out.push('papers naming a booklet none lists: ' + g + ', not A,B');
  const plants = { listed: [/!has\.has\(pid\) && /, ''], plural: [/\(\?:resources\?\|source\)/, '(?:resource|source)'] };
  Object.keys(plants).forEach(n => { const p = src.replace(plants[n][0], plants[n][1]);
    if (p === src) out.push('planted "' + n + '" found nothing to break'); else if (got(load(p)) === 'A,B') out.push('planted "' + n + '" not caught'); });
  return out;
}
if (require.main === module) { const o = run(); o.forEach(x => console.log('booklet-wanted: ' + x)); console.log('booklet-wanted: ' + (o.length ? 'FAIL' : 'a booklet a paper names and no listing gives is counted')); process.exitCode = o.length ? 1 : 0; }
module.exports = { run };
