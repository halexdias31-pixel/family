/* @family. — tools/checks/answers-gone.js ONE ATTEMPT RECORD (refactor 3h, 7 Dec): on an in-memory Ledger, (1) every attempt is read through
   attemptOf_ and the submissions payload (submissionsBuild_) is what it was (the latest per key, its typed answer, verdict and time; a carried
   row's summary time its press); (2) backend/access-job-answersGone7Dec.gs keeps each old draft (kind answer) whole in its backup and cuts it,
   leaves every other row, a re-run "nothing to do", the proof holds; (3) no route saves a draft any more. Planted: the verdict lost. because: should.once+should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: Date.UTC(2026, 11, 7, 12, 0), google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss, flush() {} },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields'], ['A', 'person', '', '', '', '', JSON.stringify({ id: 'A', first_name: 'Made', person_id: 'P1' })],
    ['D1', 'answer', '', '', '', '', JSON.stringify({ person_id: 'P1', answer_key: 'ans:Q-1', value: '42' })], ['D2', 'answer', '', '', '', '', JSON.stringify({ person_id: 'P1', answer_key: 'pad:Q-2', value: '[]' })]]);
  mk('events_log', [['at', 'who', 'kind', 'what', 'item', 'data']]); mk('items', [['id', 'kind', 'data_1']]);
  mk('submissions', [['person_id', 'key', 'label', 'words', 'answer', 'verdict', 'submitted_at', 'event_id', 'pressed_at', 'photos', 'feedback']]);
  /* presses as the site sends them (submissionsAppend_; the submissions kind lives in the events log, kinds.json ledger.moved). */
  const press = (n, key, answer, verdict, at) => $('return JSON.stringify(submissionsAppend_("P1", [{ id: "sattempt' + n + 'abcdef", key: ' + JSON.stringify(key) + ', answer: ' + JSON.stringify(answer) + ', verdict: ' + JSON.stringify(verdict) + ', at: ' + at + ', label: "x" }], ' + at + '));');
  press(1, 'Q-1', '41', 'wrong', Date.UTC(2026, 11, 7, 8, 59)); press(2, 'Q-1', '42', 'right', Date.UTC(2026, 11, 7, 9, 59)); press(3, 'habit:docket:walk@2026-12-07/1', 'Done', 'sent', Date.UTC(2026, 11, 7, 11, 0));
  if (plant && plant.code) $(plant.code);
  const raw = $('return JSON.stringify(submissionsBuild_("P1", true, []));'); let subs = {}; try { subs = JSON.parse(raw); } catch (e) { return ['submissionsBuild_: ' + raw]; }
  const q = (subs.mine || {})['Q-1'] || {};
  if (q.answer !== '42' || q.verdict !== 'right' || !(q.at > 0)) out.push('the latest attempt at Q-1 reads ' + JSON.stringify(q));
  if (!(subs.mine || {})['habit:docket:walk@2026-12-07/1']) out.push('the Docket tick is not an attempt');
  const said = $('return migrate_(Object.assign({ id: "answers-gone-7dec", backup: "backup_answers_gone_7dec" }, answersGoneJob_()));');
  if (/threw/.test(String(said)) || said === 'nothing to do') return out.concat('the job: ' + said);
  if (bk.tabs.things.v.slice(1).some(r => r[1] === 'answer')) out.push('a draft is left');
  if (bk.tabs.things.v.slice(1).filter(r => r[1] === 'person').length !== 1) out.push('another row changed');
  const b = bk.tabs.backup_answers_gone_7dec; if (!b || !b.v.slice(1).some(r => /ans:Q-1/.test(String(r[3]))) || !b.v.slice(1).some(r => /pad:Q-2/.test(String(r[3])))) out.push('a draft is not kept whole in the backup');
  if ($('return migrate_(Object.assign({ id: "answers-gone-7dec", backup: "backup_answers_gone_7dec" }, answersGoneJob_()));') !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofAnswersGone_();') !== '') out.push('the proof does not hold');
  if (/answer:save/.test(require('fs').readFileSync(require('path').join(__dirname, '../../data/settings/kinds.json'), 'utf8'))) out.push('a route still saves a draft');
  return out;
}
module.exports = { fail: 'answers are not one attempt record', pass: 'every press read as one attempt, the payload as it was; old drafts backed up and cut; no draft route',
  run: (t, tr, p) => faults(p), breaks: [{ what: 'the verdict lost', code: 'attemptOf_ = (function (f) { return function (r) { const x = f(r); x.got = ""; return x; }; })(attemptOf_);' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('answers-gone: ' + x)); console.log('answers-gone: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
