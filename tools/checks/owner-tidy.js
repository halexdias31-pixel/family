/* @family. — tools/checks/owner-tidy.js THE OWNER'S DOCKET TIDY, PROVEN ON A BOOK() FIRST (owner, 5 Dec): backend/access-job-ownerTidy5Dec.gs
   run as the backend runs it (tools/lib/backend-vm.js), on a made-up todo cell shaped like his (made-up words, no real data): through
   migrate_ on an in-memory Ledger, the backup written first, only the owner's todo cell changed, every asked change made and nothing else,
   a re-run "nothing to do", and a cell missing one asked title stops the job with nothing changed. because: should.safe */
'use strict';
const ownerTidyHeadJs = t => String(t || '').split('\n')[0].trim();
const V = () => require('../lib/backend-vm.js');
const CELL = () => ({ v: 1, plans: [{ id: 'bible-year', from: '2026-12-05', parts: [['a', 1, 2]] }, { id: 'wisdom', from: '2026-12-05' }, { id: 'fathers', from: '2026-12-05' }],
  lists: [{ name: 'Docket', items: [
    { title: 'Minox', every: 1 }, { title: 'Laundry', date: '2026-12-05', time: '21:00', minutes: 5 },
    { title: 'Shopping\nOnly what is needed next\n\nonly what is missing; breakfast first', date: '2026-12-05', time: '22:00' },
    { title: 'Reply to Alex (babysitting)', doneOn: '2026-12-04' }, { title: 'Buy Christmas presents for cousins' }, { title: 'Write out business plan and all things involved lego circuit. lego contraptions' },
    { title: 'Fix the site' }, { title: 'Portfolio Part 1: Reference focus\nCourse XYZ1234' }, { title: 'Portfolio Part 2: Essay\nCourse XYZ1234' }, { title: 'Portfolio Part 2: Essay', link: 'https://x.invalid/' },
    { title: 'Essay: one' }, { title: 'Essay: two' }, { title: 'Essay: three' }, { title: 'Reply to Sam' }, { title: 'Book Brazil flights for January (London → Goiânia)\nreturn in May' },
    { title: 'Use ai for organising bedroom, and organising todos' }, { title: 'Book dentist' }, { title: 'Read a book' }, { title: 'Stock up: rice' }, { title: 'Check all four tyre pressures against the door-frame sticker' }, { title: 'Look at each tyre for bulges, cuts or uneven wear' },
    { title: 'Uni assignment', date: '2027-01-07', time: '23:59' }, { title: 'Pay bills' }, { title: 'Pay rent' }, { title: 'Build the 3D printer' }, { title: 'Tool: an old idea' }] }] });
function faults(plant) {
  const out = [], bk = V().book();
  const B = V().load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const person = (id, pid, todo) => [id, 'person', '', '', '', '', JSON.stringify({ id, first_name: 'Made', person_id: pid, todo: JSON.stringify(todo) })];
  const other = { v: 1, lists: [{ name: 'Docket', items: [{ title: 'Fix the site' }] }] };
  mk('things', [require('../lib/backend-vm.js').HEAD.things, person('A', 'POWN', plant && plant.cell ? plant.cell : CELL()), person('B', 'POTHER', other)]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log]); mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  $('isOwner_ = r => String(r && r.person_id) === "POWN";');
  if (plant && plant.rows) { const f = require('../lib/docket-rows.js').on($); if (f) { out.push(f); return out; } }
  /* the made-up replies' hashes in place of the real ones (whose titles name people, never written here) */
  $('ownerTidyHashes_ = () => ({ dropReply: ownerTidyHash_("Reply to Alex (babysitting)"), renameReply: ownerTidyHash_("Reply to Sam") });');
  if (plant && plant.pure) $('ownerTidyPure_ = ' + plant.pure + ';');
  const cellOf = pid => { const r = $('clearCache(); return JSON.stringify(read(TAB.people).rows.find(r => r.person_id === "' + pid + '") || {});'); try { return JSON.parse(JSON.parse(r).todo || 'null'); } catch (e) { return null; } };
  const run = () => $('return migrate_(Object.assign({ id: "owner-tidy-5dec-d", backup: "backup_owner_tidy_5dec_d" }, ownerTidyJob_()));');
  const said = run();
  if (/threw/.test(String(said))) { out.push('the job stopped: ' + said); return out; }
  const g = cellOf('POWN'), titles = [].concat(...((g && g.lists) || []).map(L => L.items.map(x => L.name + '/' + x.title)));
  const want = ['Docket/Minoxidil', 'Docket/Laundry', 'Docket/Shopping\nOnly what is needed next\n\nonly what is missing; breakfast first', 
    'Docket/Book Brazil flights for April (London \u2192 Goi\u00e2nia)\nreturn in May',
    'Docket/Tool: AI bedroom and to-do organiser', 'Docket/Book dentist', 'Docket/Read a book', 'Docket/Stock up: rice',
    'Docket/Uni assignment', 'Docket/Pay bills', 'Docket/Pay rent', 'Docket/Build the 3D printer', 'Docket/Tool: an old idea',
    'Docket/Tool: compile information from an outside organisation (e.g. a university) into one place', 'Docket/Lego circuit', 'Docket/Catechumen class\nJoin link: in Gmail that morning', "Docket/Tell T. I've pumped up the car tyres", 'Docket/Tool: send past papers by post (print-and-post service)'];
  if (JSON.stringify(titles) !== JSON.stringify(want)) out.push('the titles after the job: ' + JSON.stringify(titles));
  const P = n => ((g && g.plans) || []).find(p => p.id === n) || {};
  if (P('bible-year').from !== '2026-12-04' || P('wisdom').from !== '2026-12-05' || P('fathers').from !== '2026-12-05') out.push('the plans: ' + JSON.stringify(g && g.plans));
  const it = t => (((g && g.lists) || [])[0].items || []).find(x => ownerTidyHeadJs(x.title) === t) || {};
  ['Laundry', 'Shopping'].forEach(t => { if (it(t).time || it(t).every !== 1) out.push(t + ' not in the cycle: ' + JSON.stringify(it(t))); });
  if (it('Laundry').minutes !== 5 || it('Minoxidil').every !== 1) out.push('a field other than asked changed');
  if (JSON.stringify(cellOf('POTHER')) !== JSON.stringify(other)) out.push('another person\'s cell changed');
  if (!bk.tabs.backup_owner_tidy_5dec_d || bk.tabs.backup_owner_tidy_5dec_d.v.length < 2) out.push('no backup written');
  if (run() !== 'nothing to do') out.push('a re-run was not "nothing to do"');
  if ($('return proofOwnerTidy_();') !== '') out.push('the proof does not hold after the job');
  /* a cell missing an asked title: the job stops and nothing changes. */
  const cl = it('Catechumen class'); if (cl.rrule !== 'FREQ=WEEKLY;BYDAY=TU' || !/T19:30$/.test(cl.start || '')) out.push('the class not weekly Tuesday 19:30: ' + JSON.stringify(cl));
  /* a cell where the rest of the tidy is already in place (-b or -c ran, the reply renamed): only the class added and the reply deleted. */
  if (!plant) { const half = g; half.lists[0].items = half.lists[0].items.filter(x => !/^Catechumen/.test(x.title)); half.lists[0].items = half.lists[0].items.filter(x => !/^(Tell T\.|Tool: send past)/.test(x.title)); half.lists[0].items.push({ title: 'Reply to Sam to meet up' }); ["Check all four tyre pressures against the door-frame sticker", "Look at each tyre for bulges, cuts or uneven wear"].forEach(t => half.lists[0].items.push({ title: t }));
    const f = faults({ cell: half, quiet: true, only: true }); f.forEach(x => out.push('after -b: ' + x)); }
  if (plant && plant.only) return out;
  if (!plant) { const bad = CELL(); bad.lists[0].items = bad.lists[0].items.filter(x => x.title !== 'Fix the site');
    const f = faults({ cell: bad, quiet: true }); if (!f.some(x => /the job stopped/.test(x))) out.push('a missing title did not stop the job: ' + JSON.stringify(f)); }
  return out;
}
module.exports = {
  run: (text, tracked, plant) => faults(plant).concat(faults(Object.assign({}, plant, { rows: true })).map(x => 'on rows: ' + x)),
  breaks: [{ what: 'the tidy skipped', pure: 'got => null' }],
};
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('owner-tidy: ' + x));
  console.log('owner-tidy: ' + (f.length ? 'FAIL' : 'the job proven on a book(): every asked change made, nothing else, backup first, a re-run nothing to do'));
  process.exit(f.length ? 1 : 0);
}
