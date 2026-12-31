/* @family. — tools/checks/never-fetched.js A PDF NEVER FETCHED IS NEVER READ, AND SAYS WHY (papers run 52956687092, 31 Dec: pdftotext ran on
   four papers' files never in the cache, firebasestorage and cdn.sanity.io): tools/gen/paper-pdfs.js pdfText of a missing file reads nothing
   (pdftotext is never run on it) and names the failed fetch's host and reason. Planted: pdftotext run anyway; the reason dropped. */
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
function run(read, tracked, plant) {
  const P = require('../gen/paper-pdfs.js'), out = [], f = path.join(os.tmpdir(), 'never-fetched-' + process.pid + '.pdf'), said = [], log = console.log;
  if (!plant || plant.p !== 'noreason') P.notFetched('https://firebasestorage.googleapis.com/v0/b/x/o/p.pdf', f, new Error('fetch failed https://firebasestorage.googleapis.com/v0/b/x/o/p.pdf'));
  const err = [], ew = process.stderr.write; process.stderr.write = (c, ...a) => { err.push(String(c)); return true; };
  console.log = m => said.push(String(m));
  let t; try { t = plant && plant.p === 'run' ? require('../lib/pdf-text.js').pdftotext(f, ['-layout']) : P.pdfText(f); } catch (e) { t = 'threw: ' + e.message; } finally { console.log = log; process.stderr.write = ew; P.NOT_FETCHED.delete(f); }
  if (t !== '') out.push('a PDF never fetched is still read: ' + JSON.stringify(String(t).slice(0, 80)));
  if (!said.some(x => /never fetched/.test(x) && /firebasestorage\.googleapis\.com/.test(x) && /fetch failed/.test(x))) out.push('a PDF never fetched does not say which host failed and why: ' + JSON.stringify(said));
  /* and a file whose fetch was skipped (a kept text) and is now read stale is fetched then, never read missing */
  const g = path.join(os.tmpdir(), 'never-fetched-late-' + process.pid + '.pdf'), src = path.join(os.tmpdir(), 'never-fetched-src-' + process.pid + '.pdf');
  fs.writeFileSync(src, '%PDF-1.1\n'); P.URL_OF.set(g, 'file://' + src); const fetched = [];
  console.log = m => said.push(String(m)); process.stderr.write = () => true;
  try { if (plant && plant.p === 'late') P.URL_OF.delete(g); else P.URL_OF.set(g, 'file://' + src); P.pdfText(g); } catch (e) { /* (the made-up file is no real PDF: only its fetch is asked) */ } finally { fetched.push(fs.existsSync(g)); console.log = log; process.stderr.write = ew; [g, src].forEach(x => fs.rmSync(x, { force: true })); P.URL_OF.delete(g); }
  if (!fetched[0]) out.push('a file whose fetch was skipped for a kept text is read missing, never fetched when its text is stale');
  return out;
}
module.exports = { run, breaks: [{ what: 'pdftotext run anyway', p: 'run' }, { what: 'the reason dropped', p: 'noreason' }, { what: 'a skipped fetch never made', p: 'late' }], fail: 'a PDF never fetched is read, or says nothing', pass: 'a PDF never fetched is not read, and says which host failed and why' };
if (require.main === module) { const o = run(), caught = module.exports.breaks.every(b => run(null, null, b).length);
  o.forEach(x => console.error('never-fetched: ' + x)); console.log('never-fetched: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
