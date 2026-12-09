/* @family. — tools/checks/owner-tax.js THE OWNER'S TWO SELF ASSESSMENT TASKS, PROVEN ON A BOOK() FIRST (owner, 5 Dec): backend/access-job-ownerTax5Dec.gs
   run through migrate_ on an in-memory Ledger with a made-up todo cell holding one of the two already (a second line under the title): backup
   first, only the owner's cell changed, the missing one added and the present one kept (first-line match), a re-run "nothing to do". because: should.safe+word:time */
'use strict';
const V = () => require('../lib/backend-vm.js');
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const other = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Walk' }] }] };
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Book dentist' }, { title: 'Self Assessment: gather 2025/26 income and costs (Apr 2025–Apr 2026)\nalready here' }] }] }), person('B', 'POTHER', other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  { /* ONE STORE (9 Dec): the Docket is rows, always */ const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('ownerTaxPure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-tax-5dec", backup: "backup_owner_tax_5dec" }, ownerTaxJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const g = cellOf('POWN'), items = (g && g.lists && g.lists[0].items) || [];
  const F = 'Self Assessment: file 2025/26 tax return and pay (HMRC online)', G = 'Self Assessment: gather 2025/26 income and costs (Apr 2025–Apr 2026)';
  if (JSON.stringify(items.map(x => x.title)) !== JSON.stringify(['Book dentist', G + '\nalready here', F, 'Delete the LinkedIn account that keeps emailing (uni email)', 'Delete Facebook account'])) out.push('the tasks after the job: ' + JSON.stringify(items.map(x => x.title)));
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_owner_tax_5dec || bk.tabs.backup_owner_tax_5dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerTax_();') !== '') out.push('the proof does not hold after the job');
  const f = items.find(i => i.title === F) || {};
  items.filter(i => /^Delete /.test(i.title)).forEach(i => { if (Object.keys(i).join() !== 'title') out.push('not a one-off with no date: ' + JSON.stringify(i)); });
  if (f.date + 'T' + f.time !== '2027-01-31T23:59') out.push('the filing task is not due 2027-01-31 23:59: ' + JSON.stringify(f));
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)), breaks: [{ what: 'nothing added', pure: 'got => null' }] };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('owner-tax: ' + x));
  console.log('owner-tax: ' + (f.length ? 'FAIL' : 'the four tasks added on a book(), backup first, first-line match, filing due 2027-01-31 23:59'));
  process.exit(f.length ? 1 : 0);
}
