/* @family. — tools/checks/unmarked-why.js A QUESTION THE SERVER CAN NOT MARK SAYS WHY (1 Jan: 453 withheld as "server can not mark it", one
   cause for every fault). The backend in its vm (js/shared-mark-one.js markAsks_, judged as the deploy asks): a key lost to a glyph says
   "key lost", a question with no key the marker reads says "no key"; then the build (tools/split-library.js by tools/lib/public-words.js asked)
   sets the cause with that why; and markNone_'s probe is printable text (1 Jan: 1MA1's "7y" keys said to judge nothing). Planted: the why dropped to a bare flag; the build not reading it. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(read, tracked, plant) {
  const p = plant && plant.p, rd = read || (f => fs.readFileSync(path.join(ROOT, f), 'utf8')), out = [];
  let M = rd('js/shared-mark-one.js'); if (p === 'bare') M = M.replace(/o\.unmarked = typeof markKeyed_[^;]*;/, 'o.unmarked = 1;');
  if (p === 'probe') M = M.replace("markOne_(x, 'zzqx 987',", "markOne_(x, '\\u0001zzqx 987',");
  /* the nonsense answer it asks with is one a student could type: printable, no mark the marker keeps for itself */
  const pr = /function markNone_[\s\S]*?markOne_\(x, '((?:[^'\\]|\\.)*)'/.exec(M); if (!pr || !/^[ -\[\]-~]+$/.test(pr[1])) out.push('markNone_ asks with ' + (pr ? JSON.stringify(pr[1]) : 'nothing found') + ', not an answer a student could type');
  if (p === 'blank') M = M.replace('(k || !A.key ? x :', '(true ? x :');
  const B = require('../lib/backend-vm.js').load({ console: { log() {}, warn() {}, error() {} }, src: { '../js/shared-mark-one.js': M } });
  let got; try { got = B.$("JSON.stringify(markAsks_({ html: 'x', marks: '1' }, marksDefOf_('q:X'), true))"); } catch (e) { got = 'error ' + e.message; }
  const NO_KEY = /"unmarked":"no key"/;
  if (!NO_KEY.test(got)) out.push('a question with no key is not said to have "no key" (markAsks_ ' + got + ')');
  /* (a key column left blank, as a sheet's empty cell reads: no key, never a key that judges nothing; Edexcel 1GK0, 1 Jan) */
  let blank; try { blank = B.$("JSON.stringify(markAsks_({ html: 'x', marks: '1', answer: '' }, marksDefOf_('q:X'), true))"); } catch (e) { blank = 'error ' + e.message; }
  if (!NO_KEY.test(blank)) out.push('a question whose key is blank is not said to have "no key" (markAsks_ ' + blank + ')');
  const PW = require('../lib/public-words.js'), held = { 'g.json': JSON.stringify({ 'q:1': { html: 'x', asks: { unmarked: 'no key' } }, 'q:2': { html: 'y', asks: { unmarked: 1 } } }) };
  const m = p === 'build' ? new Map() : PW.asked(held, 'unmarked', true);
  if (m.get('q:1') !== 'no key' || m.get('q:2') !== '') out.push('the build does not read the server\'s why (public-words asked)');
  if (!/bad\.get\(PW\.wire\(r, A\)\)/.test(rd('tools/split-library.js'))) out.push('tools/split-library.js does not write the server\'s why with the cause');
  return out;
}
module.exports = { run, fail: 'a question the server can not mark does not say why', pass: 'a question the server can not mark says why',
  breaks: [{ what: 'the why dropped to a bare flag', p: 'bare' }, { what: 'a blank key taken for a key', p: 'blank' }, { what: 'the build not reading it', p: 'build' }, { what: 'a probe no student could type', p: 'probe' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('unmarked-why: ' + x)); const miss = module.exports.breaks.filter(b => !run(null, null, b).length);
  miss.forEach(b => console.error('unmarked-why: break not caught: ' + b.what)); console.log('unmarked-why: ' + (o.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || miss.length ? 1 : 0); }
