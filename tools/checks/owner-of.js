/* @family. — tools/checks/owner-of.js A JOB FINDS THE OWNER (7 Dec: lasts-7dec stopped live with "no owner found"): on a book() where holdsSite_
   finds nobody (nobody holds the site's settings task), the owner's job still runs on the one person whose Docket runs on the owner's day
   (cycle "owner"), and only on him; with two such people it stops with nothing changed, and its words say counts only, no one's name or
   cell. backend/access-job-ownerTodo.gs ownerOf_, ownerWhy_. Planted: the lookup by holdsSite_ alone. because: should.safe */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant, twins) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  const own = { v: 1, cycle: 'owner', lists: [{ name: 'Docket', items: [{ title: 'Laundry', every: 6, runs: 90 }] }] }, other = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Tidy', runs: 5 }] }] };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Secretname', person_id: pid, todo: JSON.stringify(todo) })];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', own), person('B', 'POTHER', twins ? own : other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  { const _f = require('../lib/docket-rows.js').on($); if (_f) return [_f]; } /* ONE STORE (9 Dec): the Docket is rows; each planted cell becomes its person's rows first */
  if (plant && plant.code) $(plant.code);
  if ($('return String(read(TAB.people).rows.some(r => holdsSite_(r)));') !== 'false') return ['the book has an owner holdsSite_ finds, so it proves nothing'];
  const said = $('return migrate_(Object.assign({ id: "lasts-7dec", backup: "backup_lasts_7dec" }, lastsJob_()));');
  const cell = pid => JSON.parse(JSON.parse($('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '"));')).todo);
  if (twins) {
    if (!/threw: no owner found \(\d+ people, \d+ holding the site's settings task\)/.test(said)) out.push('with two owner days the job said ' + said);
    if (/Secretname|Laundry/.test(said)) out.push('the job\'s words name someone\'s things: ' + said);
    return out;
  }
  if (/threw/.test(said)) return ['the job stopped: ' + said];
  if (cell('POWN').lists[0].items[0].lasts !== 90) out.push('the owner\'s item was not changed: ' + JSON.stringify(cell('POWN')));
  const srt = v => (Array.isArray(v) ? v.map(srt) : v && typeof v === 'object' ? Object.keys(v).sort().reduce((o, k) => (o[k] = srt(v[k]), o), {}) : v); /* key order aside: the Docket is rows */
  if (JSON.stringify(srt(cell('POTHER'))) !== JSON.stringify(srt(other))) out.push('another person\'s cell changed');
  return out;
}
module.exports = { fail: 'an owner job cannot find the owner, or picks the wrong person', pass: 'the owner found by his day when holdsSite_ finds nobody; two such stop the job, counts only',
  run: (t, tr, p) => faults(p).concat(faults(p, true).map(x => 'twins: ' + x)), breaks: [{ what: 'holdsSite_ alone', code: 'ownerOf_ = rows => rows.find(r => holdsSite_(r)) || null;' }] };
if (require.main === module) { const f = faults().concat(faults(null, true).map(x => 'twins: ' + x)); f.forEach(x => console.error('owner-of: ' + x)); console.log('owner-of: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
