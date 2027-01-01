/* @family. — tools/checks/unseen-text.js WORDS THE PAGE NEVER SHOWS ARE NOT READ (AQA 7367 June 2025 2: a draft's furniture, "7367.2
   G4007 QP draft", and a whole earlier copy of question 3 drawn under a clip path that shows none of it, read by pdftotext into 3 and 8a,
   "7367.2The G4007graph of y3 = f(x)"): tools/gen/paper-pdfs.js reads a paper's text from tools/unseen-text.py's copy, where each text
   object that draws only characters outside their clip is gone and one that draws a shown character stays. With --pdf (checks redraw,
   where pymupdf is): a made-up page's clipped "QP draft" is not read, its shown words all are, printed over it or sharing a text object
   with a clipped word. Planted: the paper's text read from the PDF itself; nothing taken away; a text object taken with its shown words. */
'use strict';
const P = require('../gen/paper-pdfs.js'), path = require('path');
function run(read, tracked, plant) {
  /* the copy is what is read: pdfTextOf reads again from unseenCopy's file when there is one */
  const f = plant && plant.p === 'itself' ? String(P.pdfTextOf).replace(/unseenCopy\(src\)/, 'null') : String(P.pdfTextOf);
  return /\bunseenCopy\(src\)[^;]*;\s*if \(\w+\) \{ try \{ return pdfTextOf\(file, \w+\)/.test(f) ? [] : ['a paper\'s text is read from the PDF itself, not from tools/unseen-text.py\'s copy without the words its page never shows'];
}
function pdf(plant) {
  const cp = require('child_process'), os = require('os'), fs = require('fs'), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'unseen-')), f = path.join(dir, 'page.pdf'), out = path.join(dir, 'seen.pdf');
  /* shown: "The graph of"; under a clip that shows nothing, "QP draft" printed over it; in one text object, "Kept words" inside its clip and a word past it */
  const mk = cp.spawnSync('python3', ['-P', '-c', `import pymupdf,sys
d=pymupdf.open();p=d.new_page();p.insert_text((50,100),'x');p.clean_contents();x=p.get_contents()[0]
d.update_stream(x,b'BT /helv 11 Tf 72 700 Td (The graph of) Tj ET q 0 0 1 1 re W n BT /helv 11 Tf 80 700 Td (QP draft) Tj ET Q q 0 0 300 842 re W n BT /helv 11 Tf 72 600 Td (Kept words) Tj 300 0 Td (cutoff) Tj ET Q')
d.save(sys.argv[1])`, f], { encoding: 'utf8' });
  if (mk.status) return ['could not make the made-up PDF: ' + mk.stderr.trim().split('\n').pop()];
  let src = fs.readFileSync(path.join(__dirname, '../unseen-text.py'), 'utf8');
  if (plant === 'none') src = src.replace(/if s == shown and e < every:/, 'if False:');
  if (plant === 'shown') src = src.replace(/if s == shown and e < every:/, 'if e < every:').replace(/if s != shown:/, 'if False:');
  const py = path.join(dir, 'unseen.py'); fs.writeFileSync(py, src);
  const r = cp.spawnSync('python3', ['-P', '-W', 'ignore', py, f, out], { encoding: 'utf8' });
  if (r.status) { fs.rmSync(dir, { recursive: true, force: true }); return ['tools/unseen-text.py does not run: ' + r.stderr.trim().split('\n').pop()]; }
  const t = fs.existsSync(out) ? cp.execFileSync('pdftotext', [out, '-'], { encoding: 'utf8' }) : cp.execFileSync('pdftotext', [f, '-'], { encoding: 'utf8' });
  fs.rmSync(dir, { recursive: true, force: true });
  const o = [];
  if (/QP|draft/.test(t)) o.push('the clipped "QP draft" is read: ' + JSON.stringify(t.trim()));
  if (!/The graph of/.test(t)) o.push('the shown "The graph of", with a clipped word printed over it, is lost: ' + JSON.stringify(t.trim()));
  if (!/Kept words/.test(t)) o.push('the shown "Kept words", in one text object with a clipped word, is lost: ' + JSON.stringify(t.trim()));
  return o;
}
module.exports = { run, breaks: [{ what: 'the paper\'s text read from the PDF itself', p: 'itself' }], fail: 'a paper\'s text holds words its page never shows', pass: 'a paper\'s text holds only words its page shows' };
if (require.main === module) { const withPdf = process.argv.includes('--pdf'), o = run().concat(withPdf ? pdf() : []);
  const caught = module.exports.breaks.every(b => run(null, null, b).length) && (!withPdf || (pdf('none').length && pdf('shown').length));
  o.forEach(x => console.error('unseen-text: ' + x)); console.log('unseen-text: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
