/* @family. — tools/checks/no-roles.js NO ROLES (owner, 9 Dec: every account is the same; who sees or changes a row is its sharing alone).
   Run in the backend as it runs (tools/lib/backend-vm.js), on a made-up book: an admin, a teacher, a child and a parent (each as the old
   records said it: a role cell, a family link, a listed teacher, a child's birth date, and the flags the role code once read on a viewer)
   and the owner, each asked about rows of every stored kind that nothing shares with them, answer exactly as a plain account does at the
   item door's see (taskMaySee_), its write (taskMayWrite_) and doPost's gate (accessDenied, the door's taskMay_). And no role or relation
   reader is left in js/ or backend/ outside the jobs' own files (access-job-*.gs). Each break is planted and must be caught. because: should.private+persons */
'use strict';
const SITE_TASK_ = require('../../data/settings/settings.json').siteTask.value; /* the site's settings task (settings.json siteTask) */
const BANNED = ['hasRole(', 'whoMay_(', 'isChild_(', 'acceptedParents', 'rankAtLeast_', 'mayWord_(', 'rankTier_('];
function backend(code) {
  const V = require('../lib/backend-vm.js'), bk = V.book();
  const B = V.load({ at: true, console: { log() {}, warn() {}, error() {} }, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const row = (id, kind, f) => [id, kind, '', '', '', '', JSON.stringify(f)];
  const P = (pid, extra) => row(pid, 'person', Object.assign({ person_id: pid, first_name: 'Made' + pid, last_name: 'Up', handle: 'h' + pid, email: pid.toLowerCase() + '@example.com', date_of_birth: '1990-01-01', made_by: 'POWN' }, extra));
  mk('things', [V.HEAD.things,
    P('POWN', { role: 'owner' }), P('PADM', { role: 'owner, teacher' }), P('PTUT', { role: 'teacher', listed: 'TRUE' }),
    P('PKID', { role: 'child', date_of_birth: '2016-01-01' }), P('PPAR', { role: 'carer' }), P('PPLN', {}), P('POTH', {}),
    row('F1', 'family_link', { link_id: 'F1', parent_id: 'PPAR', child_id: 'PKID', state: 'accepted' }),
    row(SITE_TASK_, 'task', { task_id: SITE_TASK_, title: 'Site settings', made_by: 'POWN' })]); /* POWN holds the site's settings (holdsSite_) */
  mk('items', [V.HEAD.items]); mk('events_log', [V.HEAD.events_log]);
  if (code) B.$(code);
  return B;
}
function faults(text, plant) {
  const out = [], P = plant || {};
  const B = backend(P.code);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  /* THE VIEWERS: a plain account, and each the role code once set apart, with every flag it read on a viewer. */
  const who = { PPLN: '{}', POWN: '{}', PADM: '{ admin: true, tier: "admin", rank: "admin", role: "admin", staff: true }',
    PTUT: '{ tier: "member", rank: "staff", role: "tutor", staff: true, teaches: ["PKID"] }', PKID: '{ tier: "child", rank: "student", role: "student", child: true }',
    PPAR: '{ tier: "member", rank: "client", role: "client", family: ["PKID"], children: ["PKID"], reach: { PKID: ["family"] } }' };
  const ask = (pid, body) => JSON.parse($(`clearCache(); const me = read(TAB.people).rows.find(x => x.person_id === '${pid}');
    const v = Object.assign(taskViewer_(me), ${who[pid]}); const o = {};
    Object.keys(ITEM_STORE_KINDS.kinds).forEach(k => { const spec = taskKind_(k); if (!spec || !spec.sheet || spec.sheet.to === 'events') return;
      /* a row of this kind made by another, nothing shared, about another (every id column names POTH) */
      const d = { made_by: 'POTH', person_id: 'POTH', learner_id: 'POTH' }; [].concat(spec.sheet.owner || []).forEach(c => { d[c] = 'POTH'; });
      o[k] = [taskMaySee_(spec, d, v), taskMayWrite_(k, spec, v)].join('/'); });
    authWhoIs_ = t => (t === 'TOK' ? me : null);
    Object.keys(PERMISSIONS).forEach(a => { o['gate ' + a] = accessDenied(a, { token: 'TOK', personId: '${pid}' }) || 'ok'; });
    Object.keys(taskDoors_()).forEach(kv => { const [i, vb] = kv.split(':'); o['door ' + kv] = String(taskMay_(i, vb, readItemsRole_(me))); });
    return JSON.stringify(o);`));
  let plain;
  try { plain = ask('PPLN'); } catch (e) { return ['the made-up book does not run: ' + e.message]; }
  if (!Object.keys(plain).length) out.push('no kind was asked');
  const name = { POWN: 'the owner', PADM: 'an admin', PTUT: 'a teacher', PKID: 'a child', PPAR: 'a parent' };
  Object.keys(name).forEach(pid => {
    let got; try { got = ask(pid); } catch (e) { out.push(name[pid] + ': ' + e.message); return; }
    const diff = Object.keys(plain).filter(k => plain[k] !== got[k]);
    if (diff.length) out.push(name[pid] + ' is answered otherwise than a plain account (' + diff.length + '): ' + diff.slice(0, 4).map(k => k + ' ' + got[k] + ' not ' + plain[k]).join('; '));
  });
  /* NO ROLE READER LEFT (the jobs' own files may name the old words they rewrite). */
  const files = P.files || Object.fromEntries(require('../lib/gen.js').srcFiles('js', /\.js$/).concat(require('../lib/gen.js').srcFiles('backend', /\.gs$/))
    .filter(f => f.indexOf('backend/access-job-') !== 0).map(f => [f, text(f)]));
  Object.keys(files).forEach(f => BANNED.forEach(w => { if (files[f].indexOf(w) !== -1) out.push(f + ': reads a role or relation (' + w + ')'); }));
  return out;
}
module.exports = {
  fail: 'a role or relation decides what somebody sees, changes or is let do',
  pass: 'an admin, a teacher, a child, a parent and the owner each see, write and pass the gate exactly as a plain account on rows nothing shares with them; no role reader left',
  run: (text, tracked, plant) => faults(text, plant),
  breaks: [
    { what: 'an admin sees everything', code: 'taskMaySee_ = (f => function (spec, data, v) { if (v.admin) return true; return f(spec, data, v); })(taskMaySee_);' },
    { what: 'the owner sees an unshared row', code: 'taskMaySee_ = (f => function (spec, data, v) { if (v.site) return true; return f(spec, data, v); })(taskMaySee_);' },
    { what: 'a child may not write', code: 'taskMayWrite_ = (f => function (k, spec, v) { if (v.child) return false; return f(k, spec, v); })(taskMayWrite_);' },
    { what: 'the gate asks a role', code: 'accessDenied = (f => function (a, b) { const w = authWhoIs_(b.token); if (w && /child/.test(w.role)) return "no"; return f(a, b); })(accessDenied);' },
    { what: 'a role reader comes back', files: { 'backend/items.gs': 'if (hasRole(me, "admin")) return true;' } }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const f = faults(R); f.forEach(x => console.error('no-roles: ' + x)); console.log('no-roles: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
