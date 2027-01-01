/* @family. — tools/checks/import-hold-who.js THE IMPORT HOLD NAMES ITS HOLDER, AND MACHINE PACKS GO FIRST (1 Jan, papers run 53122754310:
   machine packs waited 300-1,000 s a call, "Waiting", behind a hold no log named). backend/library-drive.gs keeps the hold as
   "<until>|<who>|<since>", a caller turned away is told who and since when, and a machine pack turned away makes the Drive press and the
   book split start no new import until it has had its turn. Run here on the backend's own functions with a pretend property store.
   Planted: the holder not kept; the Drive press not standing aside. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
const R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
function fnSrc(src, name) { const i = src.indexOf('function ' + name + '('); if (i < 0) return ''; let d = 0, j = src.indexOf('{', i);
  for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) return src.slice(i, k + 1); } return ''; }
function run(read, tracked, plant) {
  const p = plant && plant.p, out = [];
  let src = R('backend/library-drive.gs');
  if (p === 'who') src = src.replace(/ \+ '\|' \+ String\(who \|\| 'import'\)[^)]*\)[^)]*\)/, '');
  if (p === 'first') src = src.replace("    if (who !== 'machine' && libImportWanted_()) return false;\n", '');
  const consts = (/const LIB_IMPORT_HOLD = [^\n]*/.exec(src) || [''])[0] + '\n' + (/const LIB_IMPORT_WANT = [^\n]*/.exec(src) || [''])[0];
  const code = consts + '\n' + ['libImportHeld_', 'libImportWanted_', 'libImportWant_', 'libImportHold_', 'libImportLetGo_'].map(n => fnSrc(src, n)).join('\n') +
    '\nreturn { libImportHeld_, libImportWant_, libImportHold_, libImportLetGo_ };';
  const store = {}, props = { getProperty: k => store[k] == null ? null : store[k], setProperty: (k, v) => { store[k] = String(v); }, deleteProperty: k => { delete store[k]; } };
  let B; try { B = new Function('scriptProps_', 'withWriteLock_', code)(() => props, fn => fn()); } catch (e) { return ['the hold functions could not be run: ' + e.message]; }
  if (!B.libImportHold_(0, 'drive hourly')) out.push('a free hold is not taken');
  const h = B.libImportHeld_();
  if (h.who !== 'drive hourly' || !/^\d{4}-\d\d-\d\dT/.test(h.since)) out.push('the hold does not name its holder and since when: ' + JSON.stringify(h));
  if (!(h.until - Date.parse(h.since) > 60000)) out.push('the hold keeps no end time past its start');
  if (B.libImportHold_(0, 'machine')) out.push('a held import is taken again');
  B.libImportWant_(); B.libImportLetGo_();
  if (B.libImportHold_(0, 'drive hourly')) out.push('the Drive press starts an import while a machine pack waits');
  if (B.libImportHold_(0, 'book split')) out.push('the book split starts an import while a machine pack waits');
  if (!B.libImportHold_(0, 'machine')) out.push('the waiting machine pack is not let in');
  B.libImportLetGo_();
  if (!B.libImportHold_(0, 'drive hourly')) out.push('the Drive press stays shut out after the machine pack had its turn');
  const m = R('backend/library-machine.gs');
  if (!/libImportHeld_\(\); if \(h\.until > Date\.now\(\)\) \{ libImportWant_\(\); return Object\.assign\(errOf_\('err-busy', 'busy'\), \{ retryMs: h\.until - Date\.now\(\), holder: h\.who, since: h\.since \}\)/.test(m)) out.push('the machine door does not say who holds the import, or does not ask its turn');
  if (!/libImport_\(\{[^\n]*\}, null, 'machine'\)/.test(m)) out.push('the machine door imports without saying it is the machine');
  return out;
}
module.exports = { run, fail: 'the import hold hides its holder, or machine packs wait behind the Drive press', pass: 'the import hold names its holder and since when; a waiting machine pack goes next',
  breaks: [{ what: 'the holder not kept', p: 'who' }, { what: 'the Drive press not standing aside', p: 'first' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('import-hold-who: ' + x));
  miss.forEach(b => console.error('import-hold-who: break not caught: ' + b.what)); const bad = o.length || miss.length;
  console.log('import-hold-who: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
