/* @family. — tools/checks/marker-strict.js THE MARKER RUNS IN STRICT MODE (31 Dec: the Worker, an ES module and so strict, threw
   "typed is not defined" on every plain key: js/mark-levels.js markCriteria_ assigned `typed` undeclared, which Apps Script, sloppy, made a
   global; the two backends then marked apart). The whole backend, as the Worker runs it (strict), marks a plain key's own answer right and a
   stranger's wrong. Planted: the bare assignment back. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const VM = require('../lib/backend-vm.js'), first = VM.files(path.join(ROOT, 'backend'))[0], src = {};
  src[first] = '"use strict";\n' + fs.readFileSync(path.join(ROOT, 'backend', first), 'utf8');
  if (plant) src['../js/mark-levels.js'] = fs.readFileSync(path.join(ROOT, 'js/mark-levels.js'), 'utf8').replace('const typed = givenInks_(given, true).typed;', 'typed = givenInks_(given, true).typed;');
  let r; try { const c = VM.load({ console: { log() {}, warn() {}, error() {} }, src });
    r = JSON.parse(c.$(`JSON.stringify(['6', '1149', 'green'].map(k => { const A = marksDefOf_('q:X'), x = { html: '<p>q</p>', answer: k, marks: '1' }; return [markOne_(x, k, 'sent', A, sheetMarkData_()).ok, markOne_(x, 'zzqx 987', 'sent', A, sheetMarkData_()).ok]; }))`));
  } catch (e) { return ['the marker, strict, threw: ' + e.message]; }
  return r.some(([own, other]) => own !== true || other !== false) ? ['the marker, strict, does not mark a plain key: ' + JSON.stringify(r)] : [];
}
module.exports = { run, fail: 'the marker breaks in strict mode (the Worker), so the two backends mark apart', pass: 'the marker runs strict: a plain key marks its own answer right',
  breaks: [{ what: 'typed assigned undeclared' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('marker-strict: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
