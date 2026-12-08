/* @family. — tools/checks/owner-taxdocs.js THE OWNER'S TAX PAPERS, PROVEN ON A BOOK() FIRST (owner, 6 Dec): backend/access-job-ownerTaxDocs6Dec.gs
   run through migrate_ on an in-memory Ledger with a made-up todo cell: backup first, only the owner's cell changed, the Info dump idea retitled
   on its first line (its note kept), the HSBC and PayPal one-offs added last, every other item as it was, on rows the docket header's ~n the
   task count, and a re-run "nothing to do". because: should.safe */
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
  const OLD = 'Tool: Info dump: lecture summariser, uni overview, outside-organisation info and notepad in one';
  const NEW = 'Tool: Info dump: lecture summariser, uni overview, outside-organisation info, notepad and tax (income, costs, statements) in one';
  const HSBC = 'Tax: get HSBC statements: Kinetic (closed, call HSBC) and personal (app/online), Apr 2024 – Apr 2026';
  const PP = 'Tax: download PayPal activity (Apr 2024 – now) and send to Claude';
  const start = [{ title: 'Book dentist' }, { title: OLD + '\nnote' }, { title: 'Philosophise', every: 1, minutes: 15 }];
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', { v: 1, lists: [{ name: 'Docket', items: start }] }), person('B', 'POTHER', other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  if (plant && plant.rows) { const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  if (plant && plant.pure) $('ownerTaxDocsPure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-taxdocs-6dec", backup: "backup_owner_taxdocs_6dec" }, ownerTaxDocsJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const items = ((cellOf('POWN') || {}).lists || [{}])[0].items || [];
  const want = [{ title: 'Book dentist' }, { title: NEW + '\nnote' }, { title: 'Philosophise', every: 1, minutes: 15 }, { title: HSBC }, { title: PP }];
  const norm = a => JSON.stringify(a.map(x => Object.keys(x).sort().reduce((o, k) => (o[k] = x[k], o), {})));
  if (norm(items) !== norm(want)) out.push('the tasks after the job: ' + JSON.stringify(items));
  if (plant && plant.rows) { /* the docket header row's ~n is the owner's task-row count */
    const rows = bk.tabs.things.v.slice(1).map(r => { let f = {}; try { f = JSON.parse(r[6] || '{}'); } catch (e) { f = {}; } return { id: String(r[0]), kind: r[1], f }; })
      .filter(r => (r.kind === 'docket' && r.id === 'POWN') || (r.kind === 'task' && r.id.indexOf('docket-POWN-') === 0));
    const head = rows.find(r => r.kind === 'docket'), tasks = rows.filter(r => r.kind === 'task').length;
    const hi = head && head.f.cell && head.f.cell.lists && head.f.cell.lists[0].items, n = Array.isArray(hi) && !hi.length ? tasks : hi && hi['~n']; /* refactor 3f: a one-list header holds no count, its rows are its items */
    if (n !== 5 || tasks !== 5) out.push('the docket header ~n (' + n + ') and task rows (' + tasks + ') are not 5');
  }
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_owner_taxdocs_6dec || bk.tabs.backup_owner_taxdocs_6dec.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerTaxDocs_();') !== '') out.push('the proof does not hold after the job');
  return out;
}
module.exports = { run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)), breaks: [{ what: 'nothing changed', pure: 'got => null' }] };
if (require.main === module) {
  const f = faults().concat(faults({ rows: true }).map(x => 'on rows: ' + x)); f.forEach(x => console.error('owner-taxdocs: ' + x));
  console.log('owner-taxdocs: ' + (f.length ? 'FAIL' : 'Info dump retitled, HSBC and PayPal added on a book(), backup first, ~n kept, re-run nothing to do'));
  process.exit(f.length ? 1 : 0);
}
