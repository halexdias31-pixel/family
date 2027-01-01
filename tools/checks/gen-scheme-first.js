/* @family. — tools/checks/gen-scheme-first.js A GENERATED QUESTION'S SCHEME IS NEVER LOOKED FOR IN THE BOOKS (live walk, 31 Dec: a guest's
   6-mark answer waited 13-16 s for its scheme, 12 s of it a whole id column read because no book holds a generated question): run in the
   backend as it runs (tools/lib/backend-vm.js), libTasksEntry_ for a guest asking a generated question's scheme (its set answers it) and a
   Ledger question's: the books are asked the Ledger one alone, and both come back. Planted: the books asked first, as before. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
const SRC = () => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'post-learning.gs'), 'utf8');
const GEN = 'q:Q-GEN-madeup-1|Mark scheme', LED = 'q:Q-LED-madeup-2|Mark scheme';
function faults(src) {
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {} }), out = [];
  B.$('this.ASKED = []');
  B.$('libReady_ = () => true'); B.$('libGen_ = () => 1');
  B.$('libContent_ = ids => { ASKED.push(...ids); const t = {}; ids.forEach(i => { t[i] = { said: "ledger " + i }; }); return { tasks: t, missing: [] }; }');
  B.$('marksGenSet_ = () => ({ "Q-GEN-madeup-1": { said: "gen" } })');
  B.$('marksPublicTasks_ = (ids, tasks) => { const o = {}; ids.forEach(i => { const b = marksSchemeBase_(i) || i; if (tasks[b] != null) o[i] = tasks[b]; }); return o; }');
  let r; try { r = B.$('libTasksEntry_')({ personId: '', guest: 'dev1', ids: [GEN, LED], papers: { [GEN]: 'P-FAM-GEN-madeup-s1', [LED]: 'P-LED-madeup' } }); } catch (e) { return ['libTasksEntry_ threw: ' + e.message]; }
  const asked = B.$('ASKED').slice();
  if (asked.some(i => /Q-GEN-madeup-1/.test(i))) out.push('backend/post-learning.gs libTasksEntry_: a generated question\'s scheme is looked for in the books (' + asked.join(', ') + ')');
  if (!asked.some(i => /Q-LED-madeup-2/.test(i))) out.push('backend/post-learning.gs libTasksEntry_: a Ledger question is not asked of the books');
  const t = (r && r.tasks) || {};
  if (!t[GEN] || !t[LED]) out.push('backend/post-learning.gs libTasksEntry_: not both schemes came back (' + Object.keys(t).join(', ') + ')');
  /* and the mark door (post-marks.gs marksOf_): a generated question's key from its set, a Ledger one's from the books */
  B.$('ASKED.length = 0'); B.$('marksDefOf_ = () => ({})'); B.$('markOne_ = () => ({ ok: true })');
  B.$('marksGenSet_ = () => ({ "Q-GEN-madeup-1": { said: "gen" } })');
  let m; try { m = B.$('marksOf_')([{ id: 'q:Q-GEN-madeup-1', answer: 'a', verdict: 'sent', row: { paper_id: 'P-FAM-GEN-madeup-s1' } }, { id: 'q:Q-LED-madeup-2', answer: 'b', verdict: 'sent', row: { paper_id: 'P-LED-madeup' } }]); } catch (e) { return out.concat(['marksOf_ threw: ' + e.message]); }
  const asked2 = B.$('ASKED').slice();
  if (asked2.some(i => /Q-GEN-madeup-1/.test(i))) out.push('backend/post-marks.gs marksOf_: a generated question is looked for in the books (' + asked2.join(', ') + ')');
  if (Object.keys(m || {}).length !== 2) out.push('backend/post-marks.gs marksOf_: not both answers marked (' + Object.keys(m || {}).length + ')');
  return out;
}
const PM = () => fs.readFileSync(path.join(__dirname, '..', '..', 'backend', 'post-marks.gs'), 'utf8');
const BREAKS = [{ what: 'the mark door asks the books first', src: () => ({ 'post-marks.gs': PM().replace(".indexOf(MARKS_GEN_ROW_) !== 0);", '.length >= 0);') }) }, { what: 'the books asked first, as before', src: () => ({ 'post-learning.gs': SRC().replace('base = marksBaseIds_(ids).filter(b => gen[b] == null);', 'base = marksBaseIds_(ids);') }) }];
module.exports = { fail: 'a generated question\'s scheme is looked for in the books', pass: 'a generated question\'s scheme comes from its own set alone',
  run: (t, tr, p) => faults(p && p.src ? p.src() : null), breaks: BREAKS };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('gen-scheme-first: ' + x));
  const missed = BREAKS.filter(b => !faults(b.src()).length); missed.forEach(b => console.error('gen-scheme-first: planted break not caught: ' + b.what));
  console.log('gen-scheme-first: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0); }
