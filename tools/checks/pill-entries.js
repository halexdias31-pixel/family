/* @family. — tools/checks/pill-entries.js ONE PILL FOR EVERYTHING (owner, 9 Dec): whatever anyone types into a task's pill is an attempt in
   the one store, kept under the task, newest last; on a plain task exactly "done" (any case, the whole entry) completes it and anything else
   is a private note (verdict `said`: not marked, not wrong, no done); every entry, a question's answer too, is seen only by whoever typed
   it, a shared task's included (no messaging between people). No reply store is read (the old `replies` field). Run on a book(): job
   replies-entries-9dec converts each old reply into an entry owned by its writer, backup first, a re-run "nothing to do", the proof holds.
   because: should.once+persons */
'use strict';
const V = () => require('../lib/backend-vm.js'), vm = require('vm');
const nc = s => s.replace(require('../lib/gen.js').COMMENT_RE, '');
function reads(read, tracked, plant) {
  const out = [], top = (f, d, e) => f.indexOf(d + '/') === 0 && f.split('/').length === 2 && f.slice(-e.length) === e && f.indexOf('-gen') < 0;
  tracked.filter(f => top(f, 'js', '.js') || (top(f, 'backend', '.gs') && f.indexOf('backend/access-job-') !== 0)).forEach(f => { let s = read(f);
    if (plant === 'replies' && f === 'js/view.js') s = s.replace('const entriesPart_ = x => {', 'const entriesPart_ = x => { const old = x.replies;');
    if (/\.replies\b|\['replies'\]|replies:/.test(nc(s))) out.push(f + ' reads or writes a reply store outside the one store (the pill\'s entries, js/learn.js entriesOf_)'); });
  let ln = read('js/learn.js'); if (plant === 'part') ln = ln.replace("const TASK_RIGHT_ = v => outcomeOf_(v).verdict === 'right';", 'const TASK_RIGHT_ = v => /done/i.test(v);');
  const m = /const TASK_RIGHT_ = [^\n]*\n/.exec(ln);
  if (!m) out.push('js/learn.js has no TASK_RIGHT_ (what completes a plain task)');
  else { const C = vm.createContext({ SHARED_SETTINGS: { outcomes: JSON.parse(read('data/settings/settings.json')).outcomes.value } }); vm.runInContext((/function outcomeOf_\(typed\) \{[\s\S]*?\n}\n/.exec(read('js/shared-marking.js')) || [''])[0] + m[0] + 'this.f = TASK_RIGHT_;', C); /* a done outcome (owner, 9 Dec: done, cancelled late, absent) */
    if (!C.f('done') || !C.f(' DONE ') || !C.f('Done')) out.push('"done" does not complete a plain task');
    ['done with part 1', 'not done', 'done!', '1', 'ok', 'cancelled', 'cancelled late, ill'].forEach(w => { if (C.f(w)) out.push('"' + w + '" completes a plain task: only a whole done outcome does (done, cancelled late, absent); anything else is a message'); }); }
  return out;
}
function book(plant, read) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 9, 20, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify(Object.assign({ id, first_name: 'Made', person_id: pid }, todo ? { todo: JSON.stringify(todo) } : {}))];
  const own = { v: 1, lists: [{ name: 'Docket', items: [{ id: 'essay', title: 'Essay', replies: ['2026-12-08T10:00\tPA\tstarted it', '2026-12-08T11:00\tPC\tlooks good'] }, { id: 'walk', title: 'Walk' }] }] };
  const H = V().HEAD;
  mk('things', [H.things, person('A', 'PA', own), person('B', 'PB', null), person('C', 'PC', null)]); mk('events_log', [H.events_log]); mk('items', [H.items]); mk('submissions', [H.submissions]);
  { const _f = require('../lib/docket-rows.js').on($); if (_f) return [_f]; } /* ONE STORE (9 Dec): the Docket is rows; each planted cell becomes its person's rows first */
  $('const t = readKind_("task"); addRow(t, ' + JSON.stringify({ task_id: 'T1', title: 'Club', person_id: 'PA,PB', replies: '2026-12-08T12:00\tPB\tsee you there' }) + '); clearCache(); return "";');
  let reg = read('backend/access-jobs.gs');
  const m = /\{ id: 'replies-entries-9dec', proof: \(\) => proofRepliesEntries_\(\), backups: \[([^\]]*)\]/.exec(reg), bkName = m && (/'([^']+)'/.exec(m[1]) || [])[1];
  if (!bkName) return ['the job replies-entries-9dec is not registered in backend/access-jobs.gs with a backup'];
  if (plant && plant.code) $(plant.code);
  const run = () => $('return migrate_(Object.assign({ id: "replies-entries-9dec", backup: ' + JSON.stringify(bkName) + ' }, repliesEntriesJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const subs = JSON.parse($('clearCache(); return JSON.stringify(attemptsAll_().map(a => [a.who, a.key, a.typed, a.got]));') || '[]');
  [['PA', 'habit:docket:essay@once', 'started it'], ['PC', 'habit:docket:essay@once', 'looks good'], ['PB', 'habit:docket:shared-T1@once', 'see you there']].forEach(([p, k, w]) => {
    if (!subs.find(r => r[0] === p && r[1] === k && r[2] === w && r[3] === 'said')) out.push('an old reply was lost: "' + w + '" is no entry of ' + p + ' on ' + k + ' (' + JSON.stringify(subs) + ')'); });
  const cell = JSON.parse(JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "PA"));')).todo);
  if (cell.lists[0].items.some(x => 'replies' in x)) out.push('a replies field was left on a Docket item');
  if ($('clearCache(); return String(readKind_("task").rows.filter(r => S(r.replies)).length);') !== '0') out.push('a shared task still holds its replies');
  if (!bk.tabs[bkName] || bk.tabs[bkName].v.length < 3) out.push('the job ran with no backup of its rows');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofRepliesEntries_();') !== '') out.push('the proof does not hold: ' + $('return proofRepliesEntries_();'));
  /* WHO SEES WHAT: A's note on the shared task and A's answer to a question reach nobody but A; a note is no done. */
  $('submissionsAppend_("PA", [{ id: "sentry1abcdefgh", key: "habit:docket:shared-T1@once", answer: "running late", verdict: "said", at: Date.UTC(2026, 11, 9, 9, 0), label: "x" }, { id: "sentry2abcdefgh", key: "Q-maths-1", answer: "42", verdict: "right", at: Date.UTC(2026, 11, 9, 9, 5), label: "x" }], Date.UTC(2026, 11, 9, 20, 0)); clearCache(); return "";');
  let dg = read('backend/doget.gs');
  if (plant && plant.p === 'others') dg = dg.replace('    if (!who || !k || key(who) !== key(pid)) return;', '    if (!who || !k) return;');
  if (plant && plant.p === 'question') dg = dg.replace('const b = entryKey_(k, x.got);', 'const b = S(k);');
  if (plant && plant.p) { const r = $('submissionsBuild_ = ' + /function submissionsBuild_[\s\S]*?\n}\n/.exec(dg)[0].replace('function submissionsBuild_', 'function') + '; return "";'); if (r) out.push('plant: ' + r); }
  const rowsB = JSON.parse($('clearCache(); return JSON.stringify(itemSharedTasks_({ row: {}, id: "PB" }));') || '[]');
  if (/running late|"42"/.test(JSON.stringify(rowsB))) out.push('a person\'s entry is sent to another member of a shared task: entries are private');
  const subB = JSON.parse($('clearCache(); return JSON.stringify(submissionsBuild_("PB"));') || '{}');
  if (/"42"|running late/.test(JSON.stringify(subB))) out.push('another person\'s entries or answers are in this person\'s own submissions: visible to others');
  const subA = JSON.parse($('clearCache(); return JSON.stringify(submissionsBuild_("PA"));') || '{}');
  if ((subA.mine || {})['habit:docket:shared-T1@once']) out.push('a note stands as the task\'s done state (submissions.mine)');
  if (!((subA.entries || {})['habit:docket:shared-T1@once'] || []).some(e => e.words === 'running late')) out.push('a person\'s own note is not kept under that occurrence (submissions.entries)');
  if (Object.keys(subA.entries || {}).some(k => k === 'Q-maths-1')) out.push('a question\'s answer is kept as an entry: ' + JSON.stringify(subA.entries));
  return out;
}
module.exports = {
  fail: 'the one pill is broken: a reply store is still read, a partial "done" ticks a task, a question\'s answer is shown to others, or an entry is seen by anyone but its typer',
  pass: 'one pill: entries kept as attempts under the task, exactly "done" completes it, others are private notes; every entry seen only by its typer; old replies converted, backup first',
  run: (read, tracked, b) => reads(read, tracked, b && b.p).concat(book(b, read)),
  breaks: [{ what: 'a reply store read outside the one store', p: 'replies' }, { what: '"done with part 1" ticks the task', p: 'part' },
    { what: 'an answer or note visible to others', p: 'others' }, { what: 'a question answer kept as a task entry', p: 'question' },
    { what: 'an old reply lost', code: 'repliesWrite_ = function () { return ""; };' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tr = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean);
  const f = module.exports.run(R, tr, null); f.forEach(x => console.error('pill-entries: ' + x)); console.log('pill-entries: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
