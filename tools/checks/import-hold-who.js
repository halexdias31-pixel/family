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
  if (!B.libImportHold_(0, 'drive folder')) out.push('a free hold is not taken');
  const h = B.libImportHeld_();
  if (h.who !== 'drive folder' || !/^\d{4}-\d\d-\d\dT/.test(h.since)) out.push('the hold does not name its holder and since when: ' + JSON.stringify(h));
  if (!(h.until - Date.parse(h.since) > 60000)) out.push('the hold keeps no end time past its start');
  if (B.libImportHold_(0, 'machine')) out.push('a held import is taken again');
  B.libImportWant_(); B.libImportLetGo_();
  if (B.libImportHold_(0, 'drive folder')) out.push('the Drive press starts an import while a machine pack waits');
  if (B.libImportHold_(0, 'book split')) out.push('the book split starts an import while a machine pack waits');
  if (!B.libImportHold_(0, 'machine')) out.push('the waiting machine pack is not let in');
  B.libImportLetGo_();
  if (B.libImportHold_(0, 'drive folder')) out.push('the Drive press takes the hold in the gap between two machine packs');
  B.libImportLetGo_(); delete store.LIB_IMPORT_WANT; /* (the packs stopped coming: the ask lapsed) */
  if (!B.libImportHold_(0, 'drive folder')) out.push('the Drive press stays shut out once the packs have stopped');
  let m = R('backend/library-machine.gs'); if (p === 'every') m = m.replace('    libImportWant_(); /* (a papers run sending', '    /* (');
  if (!/\n    libImportWant_\(\); [^\n]*\n    \{ const h = libImportHeld_\(\); if \(h\.until > Date\.now\(\)\) \{ return Object\.assign\(errOf_\('err-busy', 'busy'\), \{ retryMs: h\.until - Date\.now\(\), holder: h\.who, since: h\.since \}\)/.test(m)) out.push('the machine door does not say on every call that packs are coming, or does not say who holds the import');
  /* the sender asks again soon, never waiting out a hold that may be let go early, and starts no pack its call cannot finish in the budget */
  let sp = R('tools/send-packs.js'); if (p === 'wait') sp = sp.replace('Math.max(0, Math.min(WAIT * (t + 1), +left || WAIT * (t + 1), end - ' + 'Date' + '.now()))', 'Math.max(WAIT * (t + 1), +left || 0)');
  if (!/setTimeout\(ok, Math\.max\(0, Math\.min\(WAIT \* \(t \+ 1\), \+left \|\| WAIT \* \(t \+ 1\), end - Date\.now\(\)\)\)\)/.test(sp)) out.push('the sender waits out a whole hold instead of asking again soon');
  if (!/if \(Date\.now\(\) \+ CALL > end\) \{ later\+\+; continue; \}/.test(sp)) out.push('the sender starts a pack whose call can run past its budget');
  /* and the budget and one call end inside the step's own time (1 Jan, run 53140881401: the step cut at 50 minutes mid-call) */
  let wf = R('.github/workflows/papers.yml'); if (p === 'step') wf = wf.replace(/(- name: Put them in the Ledger[\s\S]*?timeout-minutes: )\d+/, '$140');
  const st = /- name: Put them in the Ledger[\s\S]*?timeout-minutes: (\d+)[\s\S]*?SEND_CALL_MS=(\d+) /.exec(wf), sb = /SEND_BUDGET_MS: '(\d+)'/.exec(wf);
  if (!st || !sb || +sb[1] + +st[2] >= +st[1] * 60000) out.push('the send budget and one call do not end inside the send step\'s own time: a slow call cuts the step and the run');
  if (!/libImport_\(\{[^\n]*\}, null, 'machine'\)/.test(m)) out.push('the machine door imports without saying it is the machine');
  return out;
}
module.exports = { run, fail: 'the import hold hides its holder, or machine packs wait behind the Drive press', pass: 'the import hold names its holder and since when; a waiting machine pack goes next',
  breaks: [{ what: 'the holder not kept', p: 'who' }, { what: 'the Drive press not standing aside', p: 'first' }, { what: 'the ask not said on every machine call', p: 'every' }, { what: 'the sender waiting out the whole hold', p: 'wait' }, { what: 'the step shorter than the budget and a call', p: 'step' }] };
if (require.main === module) { const o = run(), miss = module.exports.breaks.filter(b => !run(null, null, b).length); o.forEach(x => console.error('import-hold-who: ' + x));
  miss.forEach(b => console.error('import-hold-who: break not caught: ' + b.what)); const bad = o.length || miss.length;
  console.log('import-hold-who: ' + (bad ? 'FAIL' : module.exports.pass)); process.exit(bad ? 1 : 0); }
