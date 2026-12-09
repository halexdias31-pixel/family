/* @family. — tools/checks/done-one.js ONE WAY TO STORE DONE (owner, 9 Dec): every done is an attempt row keyed by its item and occurrence,
   written by the one writer (js/view.js done_; backend dopost.gs submissionsAppend_) and read by the one reader (js/learn.js doneOf_).
   Read: no other done store is read (an item's done/doneOn, a shared task's done, submissions.mine outside doneOf_). Run on a book():
   backend/access-job-doneOne9Dec.gs through migrate_ with its registered backup: each old done (a one-off, a repeat's day, a shared
   task's time) is an attempt at its own occurrence, a not-done is dropped with none, the old fields are gone, backup first, a re-run
   "nothing to do", the proof holds; a shared tick by one member is in the other's row and stands on their card. because: should.once+should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js'), vm = require('vm');
const nc = s => s.replace(require('../lib/gen.js').COMMENT_RE, '');
const ONE_RE = /function doneOf_\(\) \{[\s\S]*?\n}\n/;
/* A SECOND DONE STORE READ (outside the one reader). */
function reads(read, tracked, plant) {
  const out = [], top = (f, d, e) => f.indexOf(d + '/') === 0 && f.split('/').length === 2 && f.slice(-e.length) === e && f.indexOf('-gen') < 0;
  const files = tracked.filter(f => top(f, 'js', '.js') || (top(f, 'backend', '.gs') && f.indexOf('backend/access-job-') !== 0));
  files.forEach(f => { let s = read(f);
    if (plant === 'second' && f === 'js/learn.js') s = s.replace('const sharedSeed_ = () => learnSeed_();', 'const sharedSeed_ = () => { learnSeed_(); [].concat(DATA.dockets || []).forEach(x => { if (x.done) LEARN.tried[learnKeyOf_(x)] = { v: "sent" }; }); };');
    const one = f === 'js/learn.js' ? (ONE_RE.exec(s) || [''])[0] : '', c = nc(s.replace(one, ''));
    if (/\.doneOn\b(?![^\n]*\bdelete\b)|['"]doneOn['"]/.test(c.replace(/delete \w+\.doneOn;?/g, ''))) out.push(f + ' reads an item\'s doneOn: done is read only through js/learn.js doneOf_');
    if (/^js\//.test(f) && (/\b(?:x|it|item|row)\.done\b/.test(c) || /submissions[^;\n]{0,12}\.mine\b/.test(c) || /(?<!ctx)\.ticks\b/.test(c))) out.push(f + ' reads a done outside the one reader (js/learn.js doneOf_)');
    if (/^backend\//.test(f) && /\b(?:data|it\.data|have\.data)\.done\b|\bdata\[['"]done['"]\]|SHARED_FIELDS_ = \[[^\]]*'done'/.test(c)) out.push(f + ' keeps or reads a done on a task row');
  });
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
  const own = { v: 1, lists: [{ name: 'Docket', items: [{ id: 'return-part', title: 'Return a part', done: true, doneOn: '2026-11-20' }, { id: 'socials', title: 'Business socials', done: true, doneOn: '2026-11-25' },
    { id: 'walk', title: 'Walk', every: 1, done: true, doneOn: '2026-11-28' }, { id: 'later', title: 'Later thing', done: false }, { id: 'open', title: 'Open thing' }] }] };
  const H = V().HEAD;
  mk('things', [H.things, person('A', 'PA', own), person('B', 'PB', null)]); mk('events_log', [H.events_log]); mk('items', [H.items]); mk('submissions', [H.submissions]);
  const mkTask = (id, done) => $('const t = readKind_("task"); addRow(t, ' + JSON.stringify({ task_id: id, title: 'Club ' + id, person_id: 'PA,PB', done }) + '); clearCache(); return "";');
  mkTask('T1', '2026-12-08T17:00'); mkTask('T2', '');
  if ($('clearCache(); return String(readKind_("task").rows.filter(r => S(r.done)).length);') !== '1') return ['the book\'s shared task does not read (setup): ' + $('return JSON.stringify(readKind_("task").rows);')];
  /* THE JOB AS REGISTERED: its backup is the one access-jobs.gs names. */
  let reg = read('backend/access-jobs.gs');
  if (plant && plant.p === 'nobackup') reg = reg.replace("backups: ['backup_done_one_9dec']", 'backups: []');
  const m = /\{ id: 'done-one-9dec', proof: \(\) => proofDoneOne_\(\), backups: \[([^\]]*)\]/.exec(reg), bkName = m && (/'([^']+)'/.exec(m[1]) || [])[1];
  if (!bkName) return ['the job done-one-9dec is not registered in backend/access-jobs.gs with a backup, so it could run with none'];
  if (plant && plant.code) $(plant.code);
  const run = () => $('return migrate_(Object.assign({ id: "done-one-9dec", backup: ' + JSON.stringify(bkName) + ' }, doneOneJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const n = +(/^(\d+) row/.exec(String(said)) || [])[1];
  if (n !== 2) out.push('the job converted ' + n + ' row(s), not 2 (one person\'s Docket, one shared task): ' + said);
  const subs = JSON.parse($('clearCache(); return JSON.stringify(readCols_(TAB.submissions, ["person_id", "key", "verdict", "pressed_at"]).rows.map(r => [S(r.person_id), S(r.key), S(r.verdict), S(r.pressed_at)]));') || '[]');
  const has = (p, k) => subs.find(r => r[0] === p && r[1] === k && r[2] === 'right');
  ['habit:docket:return-part@once', 'habit:docket:socials@once', 'habit:docket:shared-T1@once'].forEach((k, i) => { if (!has(i === 2 ? 'PA' : 'PA', k)) out.push('a legacy done was lost: no attempt ' + k + ' (' + JSON.stringify(subs) + ')'); });
  const walk = subs.filter(r => r[1].indexOf('habit:docket:walk@') === 0);
  if (walk.length !== 1 || walk[0][1].indexOf('habit:docket:walk@2026-11-28') !== 0) out.push('a repeat\'s done was ticked for the wrong occurrence: ' + JSON.stringify(walk) + ', not its 28 Nov');
  if (subs.some(r => /later|open|shared-T2/.test(r[1]))) out.push('a not-done item was written as done: ' + JSON.stringify(subs));
  const cell = JSON.parse(JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "PA"));')).todo);
  if (cell.lists[0].items.some(x => 'done' in x || 'doneOn' in x)) out.push('an old done field was left on a Docket item: ' + JSON.stringify(cell.lists[0].items));
  if (cell.lists[0].items.length !== 5) out.push('the Docket lost an item');
  if ($('clearCache(); return String(readKind_("task").rows.filter(r => S(r.done)).length);') !== '0') out.push('a shared task still holds its done');
  if (!bk.tabs[bkName] || bk.tabs[bkName].v.length < 3) out.push('the job ran with no backup of its rows');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofDoneOne_();') !== '') out.push('the proof does not hold: ' + $('return proofDoneOne_();'));
  /* ONE DONE FOR ALL: member B's tick on T2 is in member A's row, and stands on A's card through the one reader. */
  $('submissionsAppend_("PB", [{ id: "sdone1abcdefgh", key: "habit:docket:shared-T2@once", answer: "1", verdict: "right", at: Date.UTC(2026, 11, 9, 9, 0), label: "x" }], Date.UTC(2026, 11, 9, 20, 0)); clearCache(); return "";');
  let items = read('backend/items.gs');
  if (plant && plant.p === 'pertick') items = items.replace('sharedTicksPure_(it.id, itemOwners_(K, it.data), A)', 'sharedTicksPure_(it.id, [v.id], A)');
  if (plant && plant.p === 'pertick') $('itemSharedTasks_ = ' + /function itemSharedTasks_[\s\S]*?\n}\n/.exec(items)[0].replace('function itemSharedTasks_', 'function') + '; return "";');
  const rowsA = JSON.parse($('clearCache(); return JSON.stringify(itemSharedTasks_({ row: {}, id: "PA" }));') || '[]');
  const t2 = rowsA.find(x => x.sharedId === 'T2');
  if (!t2 || !t2.ticks || !t2.ticks['habit:docket:shared-T2@once']) out.push('a shared task ticked by one member is not seen by another (its row\'s ticks): ' + JSON.stringify(t2));
  else {
    const ln = read('js/learn.js'), one = ONE_RE.exec(ln), seed = /LEARN\.seeded = new Set\(\);\nfunction learnSeed_\(\) \{[\s\S]*?\n}\n/.exec(ln);
    if (!one || !seed) out.push('js/learn.js has no one reader (doneOf_, learnSeed_)');
    else { const mk = read('js/shared-marking.js'), sc = /function verdictOf_\(v\) \{[\s\S]*?\n}\n/.exec(mk), ds = /function doneScore_\(v\) \{[\s\S]*?\n}\n/.exec(mk);
      const C = vm.createContext({ LEARN: { tried: {} }, DATA: { submissions: { mine: {} }, dockets: rowsA }, markResult_: (marks, outOf) => ({ marks, outOf }) });
      vm.runInContext((sc ? sc[0] : '') + (ds ? ds[0] : '') + one[0] + seed[0] + 'learnSeed_();', C);
      const got = C.LEARN.tried['habit:docket:shared-T2@once'];
      if (!got) out.push('a shared tick by one member does not stand on another\'s card (js/learn.js doneOf_)');
      else if (got.got !== 1 || got.of !== 1) out.push('a done is not read as a mark, 1 of 1 (js/shared-marking.js doneScore_): ' + JSON.stringify(got)); }
  }
  return out;
}
module.exports = {
  fail: 'done is stored or read more than one way, or the job converting the old stores loses a done, ticks the wrong occurrence or runs with no backup',
  pass: 'every done is one attempt row per item and occurrence, read by one reader; the old stores converted on a book(), backup first; a shared tick seen by all',
  run: (read, tracked, b) => reads(read, tracked, b && b.p).concat(book(b, read)),
  breaks: [{ what: 'a second done store read outside the one reader', p: 'second' }, { what: 'the job without a backup', p: 'nobackup' },
    { what: 'a legacy done lost', code: 'doneOneWrite_ = function () { return ""; };' }, { what: 'a shared tick not seen by another member', p: 'pertick' },
    { what: 'a repeat occurrence ticked for the wrong occurrence', code: 'doneOldAt_ = function () { return "2026-12-09T10:00"; };' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..'), R = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const tr = require('child_process').execSync('git ls-files', { cwd: ROOT }).toString().split('\n').filter(Boolean).concat(['backend/access-job-doneOne9Dec.gs']);
  const f = module.exports.run(R, tr, null); f.forEach(x => console.error('done-one: ' + x)); console.log('done-one: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
