/* @family. — tools/checks/row-sent.js EACH ROW SENT ONCE PER TEXT (1 Jan, papers run 53161524171: 31 calls in the send step's 40 minutes,
   94 packs left, half of each pack's rows "same"): tools/lib/row-sent.js records each row that lands (tools/send-packs.js, its part's rows)
   and tools/gen/paper-pdfs.js packs only a changed paper's changed rows, a paper asked for by name whole. Made-up rows in a scratch folder:
   a landed row is not packed again, a changed one is; send-packs records the rows of the part that landed. Planted: every row packed
   again (the record ignored). because: owner (the Ledger fed faster, no limit raised) */
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
function faults(plant) {
  const RS = require('../lib/row-sent.js'), out = [], dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rs-'));
  const a = { id: 'Q-X-1-1', html: 'a' }, b = { id: 'Q-X-1-2', html: 'b' };
  RS.landed([a, b], dir);
  const sent = plant ? {} : RS.read(dir), got = RS.changed([a, Object.assign({}, b, { html: 'b2' }), { id: 'Q-X-1-3', html: 'c' }], sent).map(r => r.id);
  if (got.join() !== 'Q-X-1-2,Q-X-1-3') out.push('the rows packed are ' + got.join(', ') + ', not the changed Q-X-1-2 and the new Q-X-1-3');
  fs.rmSync(dir, { recursive: true, force: true });
  const src = fs.readFileSync(path.join(__dirname, '..', 'gen', 'paper-pdfs.js'), 'utf8'), sp = fs.readFileSync(path.join(__dirname, '..', 'send-packs.js'), 'utf8');
  if (!/const ch = RS\.changed\(t\[1\], sentRows\)/.test(src)) out.push('tools/gen/paper-pdfs.js packs every row of a changed paper');
  if (!/if \(asked && asked\.has\(t\[0\]\)\) return;/.test(src)) out.push('a paper asked for by name is not sent whole');
  if (!/require\('\.\/lib\/row-sent\.js'\)\.landed\(rows,/.test(sp)) out.push('tools/send-packs.js does not record the rows that landed');
  return out;
}
module.exports = { fail: 'a row the Ledger holds as it is is sent again', pass: 'each row sent once per text', run: (t, tr, p) => faults(p && p.p), breaks: [{ what: 'every row packed again', p: 'ignored' }] };
if (require.main === module) { const f = faults(); if (!faults('ignored').length) f.push('plant not caught');
  f.forEach(x => console.error('row-sent: ' + x)); console.log('row-sent: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
