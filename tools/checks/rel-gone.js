/* @family. — tools/checks/rel-gone.js RELATIONS' OLD ROWS ARCHIVED, PROVEN ON A BOOK() FIRST (owner, 9 Dec: every account is the same):
   backend/access-job-relGone9Dec.gs through migrate_ on an in-memory Ledger whose things tab holds a family link, a report, an application
   and a ~moved marker beside a person and a task: every old row is cut and kept whole in the backup, every other row as it was; a re-run
   "nothing to do"; the proof says none are left; the job is in MIGRATIONS; and no backend or site code reads those kinds again.
   Planted: reports kept; the job without a backup; a family link read again. because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const V = () => require('../lib/backend-vm.js');
const ROOT = path.join(__dirname, '../..');
const GONE = ['family_link', 'report', 'application'];
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const th = (id, kind, f) => [id, kind, '', '', '', '', JSON.stringify(f)];
  mk('things', [V().HEAD.things, th('A', 'person', { person_id: 'P1', first_name: 'Made' }), th('T1', 'task', { title: 'Walk' }),
    th('F1', 'family_link', { link_id: 'F1', parent_id: 'P1', child_id: 'P2', state: 'accepted' }), th('RP1', 'report', { report_id: 'RP1', reason: 'made' }),
    th('AP1', 'application', { application_id: 'AP1', person_id: 'P1' }), th('~moved', 'family_link', { title: '' })]);
  mk('events_log', [V().HEAD.events_log]);
  if (plant && plant.code) $(plant.code);
  const run = () => $('return migrate_(Object.assign({ id: "rel-gone-9dec", backup: "backup_rel_gone_9dec" }, relGoneJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const rows = bk.tabs.things.v.slice(1);
  const left = rows.filter(r => GONE.indexOf(r[1]) >= 0).map(r => r[1] + ' ' + r[0]);
  if (left.length) out.push('old rows left: ' + left.join(', '));
  if (JSON.stringify(rows.map(r => r[0])) !== JSON.stringify(['A', 'T1'])) out.push('other rows changed: ' + rows.map(r => r[0]).join(', '));
  const bkp = bk.tabs.backup_rel_gone_9dec, n = bkp ? bkp.v.length - 1 : 0;
  if (n < 4) out.push('the backup holds ' + n + ' lines, not 4');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  const pr = $('return proofRelGone_();'); if (pr !== '') out.push('none should be left, the proof says: ' + pr);
  if (!/'rel-gone-9dec'/.test(fs.readFileSync(path.join(ROOT, 'backend/access-jobs.gs'), 'utf8'))) out.push('rel-gone-9dec is not in MIGRATIONS');
  return out;
}
/* NO CODE READS WHAT WENT: a gone kind named as a read (readKind_, itemRows_, storeImg_) in backend/*.gs (the access jobs aside) or js/. */
function named(read, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  const RE = new RegExp('\\b(?:readKind_|itemRows_|storeImg_|storeEvents_)\\([^)]*[\'"](?:' + GONE.join('|') + ')[\'"]');
  const files = fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs') && !/^access-job/.test(f) && f !== 'constants.gs' && f !== 'cards-gen.gs').map(f => 'backend/' + f)
    .concat(fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'core.js' && f !== 'kinds.js').map(f => 'js/' + f));
  files.forEach(f => { let t = read(f); if (plant && plant.file === f) t += plant.put; const m = strip(t).match(RE); if (m) out.push(f + ' reads ' + m[0] + ' again'); });
  return out;
}
module.exports = { GONE, fail: 'family_link, report or application rows are not archived, or code reads them again', pass: 'family_link, report and application rows archived on a book(), each backed up, others kept, none left; no code reads them',
  run: (t, tr, p) => (p && p.file ? named(t, p) : faults(p).concat(named(t, null))),
  breaks: [{ what: 'reports kept', code: 'REL_GONE_KINDS_.splice(REL_GONE_KINDS_.indexOf("report"), 1);' },
    { what: 'the job without a backup', code: 'tabPut_ = function () {};' },
    { what: 'a family link read again', file: 'backend/people.gs', put: "\nfunction plantedKin_() { return readKind_('family_link').rows; }\n" }] };
if (require.main === module) { const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults().concat(named(rd, null)); f.forEach(x => console.error('rel-gone: ' + x)); console.log('rel-gone: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
