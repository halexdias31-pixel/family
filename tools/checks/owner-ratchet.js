/* @family. — tools/checks/owner-ratchet.js NO SPECIAL ACCOUNT (owner, 11 Dec: no account is special; the owner's powers come from the site's
   settings task being shared with him, never from checking his email or id). Counts every place in js/ and backend/ (outside the one-off
   jobs' own files, access-job-*.gs, which name what they rewrite) that asks "is this the owner": isOwner, ownerEmail, owner_email,
   may_('owner'), a viewer's `.owner` flag (v.owner, u.owner, USER.owner). The count may only go down: above ALLOW fails, below it fails too until ALLOW is lowered, down to 0.
   And the site-task-12dec job, run on a made-up book, makes the settings task once, made by the owner's account. A rule of tools/ci.js. */
'use strict';
const ALLOW = 68;
const RE = /isOwner|IsOwner|ownerEmail|OWNER_EMAIL|owner_email|may_\('(?:owner|admin)'\)|\b(?:v|u|USER)\.owner\b|owner: *!!/g;
function count(text, files) {
  const G = require('../lib/gen.js'), at = {};
  const list = files ? Object.keys(files) : G.srcFiles('js', /\.js$/).concat(G.srcFiles('backend', /\.gs$/));
  list.filter(f => f.indexOf('backend/access-job-') !== 0).forEach(f => { const n = ((files ? files[f] : text(f)).match(RE) || []).length; if (n) at[f] = n; });
  return at;
}
function job(code) {
  const V = require('../lib/backend-vm.js'), bk = V.book();
  const B = V.load({ at: true, console: { log() {}, warn() {}, error() {} }, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, deleteProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const row = (id, kind, f) => [id, kind, '', '', '', '', JSON.stringify(f)];
  const P = pid => row(pid, 'person', { person_id: pid, first_name: 'Made' + pid, last_name: 'Up', email: pid.toLowerCase() + '@example.com', date_of_birth: '1990-01-01' });
  mk('things', [V.HEAD.things, P('POWN'), P('POTH'), row('S1', 'setting', { key: 'owner_email', value: 'pown@example.com' })]);
  mk('items', [V.HEAD.items]); mk('events_log', [V.HEAD.events_log]);
  if (code) B.$(code);
  const $ = c => B.$('(() => {' + c + '})()');
  const said = [$('return S(migrate_(Object.assign(siteTaskJob_(), { backup: "backup_site_task_12dec" })));'),
    $('clearCache(); return S(migrate_(Object.assign(siteTaskJob_(), { backup: "backup_site_task_12dec" })));')];
  return { said, proof: $('clearCache(); return proofSiteTask_();'), maker: $('clearCache(); const r = readKind_("task").rows.find(x => S(x.task_id) === SITE_TASK); return r ? S(r.made_by) : "";'),
    tasks: +$('clearCache(); return readKind_("task").rows.filter(x => S(x.task_id) === SITE_TASK).length;') };
}
function run(text, tracked, plant) {
  const P = plant || {}, out = [], at = count(text, P.files), n = Object.keys(at).reduce((s, f) => s + at[f], 0);
  const where = Object.keys(at).sort((a, b) => at[b] - at[a]).slice(0, 6).map(f => f + ' ' + at[f]).join(', ');
  if (n > ALLOW) out.push(n + ' owner special case(s), more than the ' + ALLOW + ' allowed (' + where + '): ask whether the person can see the site\'s settings task instead');
  if (!P.files && n < ALLOW) out.push('only ' + n + ' owner special case(s) left: lower ALLOW in tools/checks/owner-ratchet.js from ' + ALLOW + ' to ' + n);
  if (P.files) return out;
  let r; try { r = job(P.code); } catch (e) { return out.concat(['site-task-12dec does not run on a made-up book: ' + e.message]); }
  if (r.proof) out.push('site-task-12dec is not proven after it ran: ' + r.proof + ' (it said ' + r.said[0] + ')');
  if (r.maker !== 'POWN') out.push('the settings task is made by ' + (r.maker || 'nobody') + ', not the owner\'s account');
  if (r.tasks !== 1) out.push('the settings task is kept ' + r.tasks + ' times');
  if (r.said[1] !== 'nothing to do') out.push('a re-run of site-task-12dec said "' + r.said[1] + '", not "nothing to do"');
  return out;
}
module.exports = { run,
  breaks: [
    { what: 'a new owner check', files: { 'backend/x-owner.gs': 'const a = r => isOwner_(r);'.repeat(ALLOW + 1) } },
    { what: 'the job makes the task with no maker', code: 'pidOf_ = (f => r => "")(pidOf_);' },
    { what: 'the job makes the task twice', code: 'siteTaskHas_ = () => false;' }],
  fail: 'an account is special by its email or id, or the count of owner special cases went up',
  pass: 'owner special cases only go down, and the site\'s settings task is made once, by the owner\'s account' };
