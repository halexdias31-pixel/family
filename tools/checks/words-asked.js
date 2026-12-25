/* @family. — tools/checks/words-asked.js NO ACTIVE ROW IS WORDLESS IN SILENCE (25 Dec: 860 active rows — Edexcel's 12 1MA1 specimen papers,
   nine hand-imported 1MA1 Foundation papers, parts of three AQA 8300 papers — had cards but the backend answered {} for each: their words were
   "in the Ledger" (lib_pending) and never were, and the build quietly left them out). Run by pages.yml on the public words it just restored:
   every active row the backend holds as {} must belong to a paper an import ask names (a queued or running papers.yml run, "[p:<ids>]" in its
   name), else it is listed in one open `words-missing` issue (updated each deploy, closed when none is left). A row's paper is its P-/W- id,
   or the one its own id names (Q-1MA1-2311-1F-3 -> P-1MA1-2311-1F), as the importer asks it. `--plants` proves it catches a wordless row.
   Usage: node tools/checks/words-asked.js [--asked "<run names>"] [--body <file>] | --plants   because: should.true */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const paperOf = r => /^[PW]-/.test(String(r.paper_id || '')) ? r.paper_id : (require('../lib/paper-id.js').ofQuestion(r.row_id) || r.paper_id);
/* the papers the import asks name: "[p:P-A P-B]" in a papers run's name; an id ending in * names every paper it starts */
function asked(names) { const out = []; String(names || '').replace(/\[p:([^\]]*)\]/g, (m, ids) => { out.push(...ids.split(/\s+/).filter(Boolean)); return m; }); return out; }
const isAsked = (pid, ids) => ids.some(a => a.endsWith('*') ? pid.startsWith(a.slice(0, -1)) : a === pid);
/* rows: the questions; none: the wire keys held as {}; wire: a row's key; ids: the asked papers. Out: { paper: [row ids] } not asked */
function faults(rows, none, wire, ids, plant) {
  if (plant && plant.what === 'every row taken as asked') ids = ['*'];
  const out = {};
  rows.forEach(r => { if (!r || r.kind !== 'question' || String(r.active) === 'False' || !none.has(wire(r))) return;
    const p = paperOf(r); if (isAsked(p, ids)) return; (out[p] = out[p] || []).push(r.row_id); });
  return out;
}
function plants(plant) {
  const rows = [{ row_id: 'Q-X-1', paper_id: 'P-X', kind: 'question', active: 'True' }, { row_id: 'Q-1MA1-9911-1F-2', paper_id: 'RS1-9', kind: 'question', active: 'True' },
    { row_id: 'Q-Y-1', paper_id: 'P-Y', kind: 'question', active: 'False' }, { row_id: 'Q-Z-1', paper_id: 'P-Z', kind: 'question', active: 'True' }];
  const none = new Set(rows.map(r => r.row_id)), f = faults(rows, none, r => r.row_id, asked('papers [p:P-Z]'), plant), bad = [];
  if (!f['P-X']) bad.push('a wordless active row of a paper no ask names is not reported');
  if (!f['P-1MA1-9911-1F']) bad.push('a wordless row held under a resource id is not reported under the paper its id names');
  if (f['P-Y']) bad.push('a retired row is reported');
  if (f['P-Z']) bad.push('a row of an asked paper is reported');
  if (Object.keys(faults(rows, none, r => r.row_id, asked('papers [p:P-* RS1*]'))).length) bad.push('an id ending in * does not name the papers it starts');
  if (!/node tools\/checks\/words-asked\.js/.test(fs.readFileSync(path.join(ROOT, '.github/workflows/pages.yml'), 'utf8'))) bad.push('pages.yml no longer runs this check');
  return bad;
}
if (require.main === module) {
  const argv = process.argv, arg = k => { const i = argv.indexOf(k); return i > 0 ? argv[i + 1] : ''; };
  if (argv.includes('--plants')) { const b = plants(); b.forEach(x => console.error('words-asked plant: ' + x)); console.log('words-asked --plants: ' + (b.length ? 'FAIL' : 'every planted break caught')); process.exit(b.length ? 1 : 0); }
  const P = require('../lib/public-words.js'), held = P.heldFiles(ROOT);
  if (!Object.keys(held).filter(n => n !== 'index.json' && n !== 'state.json').length) { console.log('words-asked: no public words restored; nothing to compare'); process.exit(0); }
  const A = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/schema.json'), 'utf8')).activities.question;
  const rows = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/questions.json'), 'utf8'));
  const f = faults(rows, P.unheld(held), r => P.wire(r, A), asked(arg('--asked'))), papers = Object.keys(f).sort(), n = papers.reduce((t, p) => t + f[p].length, 0);
  const body = n ? 'The deploy found ' + n + ' active question row(s) in ' + papers.length + ' paper(s) the backend holds no words for, and no import ask names them (tools/checks/words-asked.js). Ask them: `gh api -X POST repos/OWNER/REPO/actions/workflows/papers.yml/dispatches -f ref=main -f inputs[papers]="<ids>"` (each needs its qp/ms in the country chain).\n\n'
    + papers.map(p => '- ' + p + ': ' + f[p].length + ' (' + f[p].slice(0, 6).join(' ') + (f[p].length > 6 ? ' …' : '') + ')').join('\n') + '\n' : '';
  if (arg('--body')) fs.writeFileSync(arg('--body'), body);
  console.log('words-asked: ' + (n ? n + ' wordless active rows in ' + papers.length + ' papers no ask names: ' + papers.slice(0, 12).join(' ') : 'every wordless active row is asked for (or none is)'));
}
module.exports = { faults, asked, plants, paperOf, fail: 'a wordless active row may go unreported', pass: 'every wordless active row is asked for or reported (planted breaks caught)', run: (t, tr, p) => plants(p), breaks: [{ what: 'every row taken as asked' }] };
