/* @family. — tools/checks/owner-ratchet.js NO SPECIAL ACCOUNT (owner, 11 Dec: no account is special; the owner's powers come from the site's
   settings task being shared with him, never from checking his email or id). Counts every place in js/ and backend/ (outside the one-off
   jobs' own files, access-job-*.gs, which name what they rewrite) that asks "is this the owner": isOwner, ownerEmail, owner_email,
   may_('owner'), a viewer's `.owner` flag (v.owner, u.owner, USER.owner). The count may only go down: above ALLOW fails, below it fails too until ALLOW is lowered, down to 0.
   And on a made-up book the site's settings are held (people.gs holdsSite_) by exactly whoever their task is made by or shared with. A rule of tools/ci.js. */
'use strict';
const ALLOW = 0;
const RE = /isOwner|IsOwner|ownerEmail|OWNER_EMAIL|owner_email|may_\('(?:owner|admin)'|\b(?:v|u|USER)\.owner\b|owner: *!!/g;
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
  /* the site's settings task, made by POWN and shared with PSHR; the old address row names POTH, which must decide nothing. */
  mk('things', [V.HEAD.things, P('POWN'), P('PSHR'), P('POTH'), row('S1', 'setting', { key: 'owner_email', value: 'poth@example.com' })]);
  mk('items', [V.HEAD.items]); mk('events_log', [V.HEAD.events_log]);
  if (code) B.$(code);
  const $ = c => B.$('(() => {' + c + '})()');
  const made = $('const me = read(TAB.people).rows.find(x => x.person_id === "POWN"); const o = itemWrite_({ kind: "task", item: { task_id: SITE_TASK, title: "Site settings", person_id: "PSHR" } }, itemViewer_(me)); return o && o.error ? S(o.error) : "";');
  const holds = JSON.parse($('clearCache(); const o = {}; read(TAB.people).rows.forEach(r => { o[r.person_id] = [holdsSite_(r), itemViewer_(r).site].join("/"); }); return JSON.stringify(o);'));
  const job = () => $('clearCache(); try { return S(migrate_(Object.assign(ownerAddressGoneJob_(), { backup: "backup_owner_address_gone_12dec" }))); } catch (e) { return "threw: " + e.message; }');
  const cut = [job(), job()], proof = $('clearCache(); return proofOwnerAddressGone_();');
  return { made, holds, cut, proof };
}
function run(text, tracked, plant) {
  const P = plant || {}, out = [], at = count(text, P.files), n = Object.keys(at).reduce((s, f) => s + at[f], 0);
  const where = Object.keys(at).sort((a, b) => at[b] - at[a]).slice(0, 6).map(f => f + ' ' + at[f]).join(', ');
  if (n > ALLOW) out.push(n + ' owner special case(s), more than the ' + ALLOW + ' allowed (' + where + '): ask whether the person can see the site\'s settings task instead');
  if (!P.files && n < ALLOW) out.push('only ' + n + ' owner special case(s) left: lower ALLOW in tools/checks/owner-ratchet.js from ' + ALLOW + ' to ' + n);
  if (P.files) return out;
  let r; try { r = job(P.code); } catch (e) { return out.concat(['the made-up book does not run: ' + e.message]); }
  if (r.made) out.push('the settings task could not be saved on a made-up book: ' + r.made);
  if (r.proof || !/^1 old owner address row/.test(r.cut[0]) || r.cut[1] !== 'nothing to do') out.push('owner-address-gone-12dec did not cut the old address row once (' + r.cut.join(' then ') + '; ' + (r.proof || 'proven') + ')');
  const want = { POWN: 'true/true', PSHR: 'true/true', POTH: 'false/false' };
  Object.keys(want).forEach(p => { if (r.holds[p] !== want[p]) out.push(p + ' holds the site\'s settings ' + r.holds[p] + ', not ' + want[p] + ' (only its maker and those it is shared with do)'); });
  return out;
}
module.exports = { run,
  breaks: [
    { what: 'a new owner check', files: { 'backend/x-owner.gs': 'const a = r => isOwner_(r);'.repeat(ALLOW + 1) } },
    { what: 'the owner known by his address again', code: 'holdsSite_ = r => !!r && norm(S(r.email)) === norm(S(config().owner_email));' },
    { what: 'sharing ignored, the maker alone', code: 'siteHolders_ = () => ["pown"];' },
    { what: 'the address row left', code: 'ownerAddressGoneRows_ = t => [];' }],
  fail: 'an account is special by its email or id, or the count of owner special cases went up',
  pass: 'owner special cases only go down, and the site\'s settings are held by whoever their task is made by or shared with, never by an address' };
