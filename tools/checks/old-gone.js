/* @family. — tools/checks/old-gone.js OLD RECORDS OF REMOVED FEATURES ARCHIVED, PROVEN ON A BOOK() FIRST (owner, 9 Dec):
   backend/access-job-oldGone9Dec.gs through migrate_ on an in-memory Ledger whose things tab holds a receipt, a post, two products (an avatar
   AV-1 and a ~moved marker), the old AI settings beside a kept setting, a person with xp, credits, a high score and an avatar, and a family
   link, an application and a report (still read, so kept): every old row is cut and kept whole in the backup, every old person field dropped
   with its value backed up, every other row and field as it was; a re-run "nothing to do"; the proof holds; the job is in MIGRATIONS and no
   backend or site code names the removed fields or settings. Planted: products kept; a person's high score kept; the job without a backup.
   because: should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const V = () => require('../lib/backend-vm.js');
const ROOT = path.join(__dirname, '../..');
const OLD = ['receipt', 'post', 'product'], AI = ['gemini_model', 'gemini_model_fallback', 'ai_marks_per_day', 'ai_thinking', 'ai_thinking_essay', 'assistant_questions_per_day', 'rewrite_coach_per_day'];
const KEEP = require('./rel-gone.js').GONE /* not this job's: rel-gone-9dec archives them */, FIELDS = ['xp', 'credits', 'avatar', 'avatar_owned'];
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
  const person = { id: 'A', first_name: 'Made', person_id: 'P1', xp: '40', credits: '3', high_score_flappy: '12', avatar: 'AV-1', avatar_owned: 'AV-1', favourite_colour: 'blue' };
  mk('things', [V().HEAD.things, th('A', 'person', person), th('T1', 'task', { title: 'Walk' }),
    th('R1', 'receipt', { receipt_id: 'R1', person_id: 'P1', amount: '1' }), th('PO1', 'post', { title: 'made post' }),
    th('AV-1', 'product', { title: 'Fox avatar', price: '5' }), th('~moved', 'product', { title: '' }),
    ...AI.map(k => th(k, 'setting', { key: k, value: 'x', what_it_does: 'y' })), th('travel_fee', 'setting', { key: 'travel_fee', value: '5', what_it_does: 'y' }),
    ...KEEP.map((k, i) => th('K' + i, k, { title: 'kept ' + k }))]);
  mk('events_log', [V().HEAD.events_log]);
  if (plant && plant.code) $(plant.code);
  const run = () => $('return migrate_(Object.assign({ id: "old-gone-9dec", backup: "backup_old_gone_9dec" }, oldGoneJob_()));');
  const said = run();
  if (/threw/.test(String(said)) || said === 'nothing to do') return ['the job: ' + said];
  const rows = bk.tabs.things.v.slice(1), kinds = rows.map(r => r[1]);
  const left = rows.filter(r => OLD.indexOf(r[1]) >= 0 || AI.indexOf(r[0]) >= 0).map(r => r[1] + ' ' + r[0]);
  if (left.length) out.push('old rows left: ' + left.join(', '));
  const want = ['A', 'T1', 'travel_fee'].map(id => (rows.find(r => r[0] === id) || [])[1] || 'gone ' + id).concat(KEEP);
  if (JSON.stringify(kinds) !== JSON.stringify(want)) out.push('other rows changed: ' + kinds.join(', '));
  const p = JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "P1") || {});'));
  const old = Object.keys(p).filter(k => FIELDS.indexOf(k) >= 0 || /^high_score_/.test(k)).filter(k => String(p[k]) !== '');
  if (old.length) out.push('old person fields left: ' + old.join(', '));
  if (p.favourite_colour !== 'blue' || p.first_name !== 'Made') out.push('a kept person field changed: ' + JSON.stringify(p).slice(0, 200));
  const bkp = bk.tabs.backup_old_gone_9dec, n = bkp ? bkp.v.length - 1 : 0, need = 4 + AI.length + 5;
  if (n < need) out.push('the backup holds ' + n + ' lines, not ' + need);
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  const pr = $('return proofOldGone_();'); if (pr !== '') out.push('the proof does not hold: ' + pr);
  if (!/'old-gone-9dec'/.test(fs.readFileSync(path.join(ROOT, 'backend/access-jobs.gs'), 'utf8'))) out.push('old-gone-9dec is not in MIGRATIONS');
  return out;
}
/* NO CODE NAMES WHAT WENT: the removed fields and the old AI settings, in backend/*.gs (the job's own file aside), js/ and kinds.json. */
function named(read, plant) {
  const out = [], strip = t => t.replace(require('../lib/gen.js').COMMENT_RE, ' ');
  const RE = new RegExp('[\'"](?:xp|credits|avatar|avatar_owned|high_score_\\w*|' + AI.join('|') + ')[\'"]|\\br\\.(?:xp|credits|avatar|avatar_owned|high_score_\\w*)\\b');
  const files = fs.readdirSync(path.join(ROOT, 'backend')).filter(f => f.endsWith('.gs') && !/^access-job-oldGone/.test(f) && f !== 'constants.gs' && f !== 'cards-gen.gs').map(f => 'backend/' + f)
    .concat(fs.readdirSync(path.join(ROOT, 'js')).filter(f => f.endsWith('.js') && f !== 'core.js' && f !== 'kinds.js').map(f => 'js/' + f)).concat(['data/settings/kinds.json']);
  files.forEach(f => { let t = read(f); if (plant && plant.file === f) t = t.replace(plant.find, plant.put); const m = strip(t).match(RE); if (m) out.push(f + ' still names ' + m[0]); });
  return out;
}
module.exports = { fail: 'old records of removed features are not archived, or code still names what went', pass: 'receipts, posts, products, the old AI settings and the old person fields archived on a book(), each backed up, others kept; no code names them',
  run: (t, tr, p) => (p && p.file ? named(t, p) : faults(p).concat(named(t, null))),
  breaks: [{ what: 'products kept', code: 'OLD_GONE_KINDS_.splice(OLD_GONE_KINDS_.indexOf("product"), 1);' },
    { what: 'a high score kept', code: 'oldGoneField_ = k => ' + JSON.stringify(FIELDS) + '.indexOf(k) >= 0;' },
    { what: 'the job without a backup', code: 'tabPut_ = function () {};' },
    { what: 'xp read again', file: 'backend/get-people.gs', find: 'title: name, handle: S(r.handle),', put: 'title: name, handle: S(r.handle), xp: N(r.xp),' }] };
if (require.main === module) { const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), f = faults().concat(named(rd, null)); f.forEach(x => console.error('old-gone: ' + x)); console.log('old-gone: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
