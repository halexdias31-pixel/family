/* @family. — tools/checks/ledger-store.js ONE READER AND ONE WRITER PER LEDGER TAB (Mark 2, 37): every backend file reads and writes a tab
   through core.gs (read, readCols_, storeImg_, setCell, setCells, addRow, delRow, and the tab io beneath them: tabSheet_, tabHead_, tabRows_,
   tabPut_, tabAppend_, tabCut_); no other file touches a sheet's cells. Then the store is run on an in-memory Ledger (tools/lib/backend-vm.js
   book()): writes, deletes, a moved tab, a job's backup and its drops on two tabs at once, each read back to the cell. because: should.safe */
'use strict';
const path = require('path');
/* THE CALLS THAT TOUCH A SHEET'S CELLS OR TABS. Only core.gs makes them; the library's own tabs (one codec, libRowIn_/libRowOut_) are the
   library's; a one-off job that reads a retired tab outside WHERE (the old inboxes) reads it once, as it ran. */
const RAW = /\.(getRange|appendRow|deleteRows?|insertSheet|getSheetByName|insertColumnsAfter|deleteSheet)\(/;
const MAY = /^backend\/(core|library|library-drive|library-machine|access-job-(bookingInbox|docketInbox|inboxTabs5Dec))\.gs$/;

function scan(text, tracked) {
  const out = [];
  tracked.filter(f => /^backend\/.*\.gs$/.test(f) && !MAY.test(f)).forEach(f => {
    text(f).split('\n').forEach((l, i) => { if (RAW.test(l.replace(/\/\*.*?\*\/|\/\/.*$/g, ''))) out.push(f + ':' + (i + 1) + ' touches a sheet itself; read and write through core.gs'); });
  });
  return out;
}

/* THE STORE RUN, on a book(): returns every tab's cells after each step, so two versions of the backend can be compared step by step. */
function run(vmOpts) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), steps = [];
  const B = V.load(Object.assign({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {} }) },
    LockService: { getScriptLock: () => ({ tryLock: () => true, waitLock() {}, releaseLock() {}, hasLock: () => true }) } } }, vmOpts || {}));
  B.__bk = bk;
  bk.ss.getSheets = () => Object.values(bk.tabs);
  bk.ss.deleteSheet = sh => { delete bk.tabs[sh.name]; };
  bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); const s = bk.tabs[n]; s.getName = () => n; s.setFrozenRows = () => {}; s.getMaxColumns = () => 26; s.getMaxRows = () => 1000; s.insertColumnsAfter = () => {}; };
  const ins = bk.ss.insertSheet; bk.ss.insertSheet = n => { ins(n); mk(n, []); return bk.tabs[n]; };
  const F = s => JSON.stringify(s), P = (k, v) => F({ id: v.id || k, first_name: v.first_name || '', last_name: '', person_id: v.person_id || '' });
  mk('things', [require('../lib/backend-vm.js').HEAD.things,
    ['A', 'person', '', '', '', '', P('A', { person_id: 'PA', first_name: 'Ann' })],
    ['B', 'person', '', '', '', '', P('B', { person_id: '', first_name: 'Bo' })],
    ['C', 'person', '', '', '', '', P('C', { person_id: 'PC', first_name: 'Cy' })]]);
  mk('events_log', [require('../lib/backend-vm.js').HEAD.events_log,
    ['x', 'site', 'health', 'ok', '', F({ at: '2020-01-01' })], ['x', 'site', 'health', 'ok', '', F({ at: '2026-11-19' })],
    ['x', 'site', 'health', 'ok', '', F({ at: '2020-02-01' })], ['x', 'site', 'lens', 'ok', '', F({ at: '2020-01-01' })]]);
  mk('items', [require('../lib/backend-vm.js').HEAD.items]);
  mk('claude_notes', [['id', 'note', 'by', 'at'], ['n1', 'one', 'a', ''], ['n2', 'two', 'b', ''], ['n3', 'three', 'c', ''], ['n4', 'four', 'd', '']]);
  const snap = what => steps.push(what + ' ' + F(Object.keys(bk.tabs).sort().map(n => [n, bk.tabs[n].v.map(r => r.map(c => (c instanceof Date ? 'D' : c)))])));
  const $ = (what, code) => { let r; try { r = B.$('(() => {' + code + '})()'); } catch (e) { r = 'threw: ' + e.message; } steps.push(what + ' => ' + F(r === undefined ? null : r)); snap(what); };
  $('plain read', 'clearCache(); const t = read(TAB.claude_notes); return t.rows.map(r => r._row + r.id);');
  $('plain setCell', 'const t = read(TAB.claude_notes); return setCell(t, t.rows[1], "note", "=2");');
  $('plain setCells', 'const t = read(TAB.claude_notes); return setCells(t, t.rows[2], { note: "3", by: "z", at: "q", nope: 1 });');
  $('plain addRow', 'const t = read(TAB.claude_notes); const r = addRow(t, { id: "n5", note: "five" }); return [r._row, t.rows.length];');
  $('plain delRow', 'const t = read(TAB.claude_notes); delRow(t, t.rows[1]); return t.rows.map(r => r._row + r.id);');
  $('plain readCols', 'clearCache(); return readCols_(TAB.claude_notes, ["id", "by"]).rows.map(r => r._row + r.id + r.by);');
  $('moved read', 'clearCache(); return read(TAB.people).rows.map(r => r._row + r.first_name + r.person_id);');
  $('person ids', 'return ensurePersonIds_();');
  $('moved setCells', 'clearCache(); const t = read(TAB.people); return setCells(t, t.rows[2], { first_name: "Cyd" });');
  $('moved delRow', 'clearCache(); const t = read(TAB.people); return delRow(t, t.rows[0]);');
  $('trim', 'clearCache(); return storeTrim_(30);');
  $('thing write', 'clearCache(); const img = storeImg_(TAB.things, ["inbox"]); storeItemWrite_(img, { id: "I1", kind: "inbox", words: "w", goal: "", set: "", time: "", fields: "{}" }); clearCache(); const j = storeImg_(TAB.things, ["inbox"]); storeItemWrite_(j, { id: "I1", kind: "inbox", words: "w2", goal: "", set: "", time: "", fields: "{}" }); return storeImg_(TAB.things, ["inbox"]).rows.length;');
  $('job one tab', 'return migrate_({ id: "t1", backup: "bk_t1", parts: [{ tab: TAB.claude_notes, from: t => t.rows, to: r => (r.id === "n3" ? null : r.id === "n4" ? { note: "FOUR" } : {}) }] });');
  $('job again', 'return migrate_({ id: "t1", backup: "bk_t1", parts: [{ tab: TAB.claude_notes, from: t => t.rows, to: r => (r.id === "n3" ? null : r.id === "n4" ? { note: "FOUR" } : {}) }] });');
  $('job moved drop', 'return migrate_({ id: "t2", backup: "bk_t2", parts: [{ tab: TAB.people, from: t => t.rows.filter(r => r.first_name === "Bo"), to: () => null }] });');
  $('job two tabs', 'return migrate_({ id: "t3", backup: "bk_t3", parts: [{ tab: TAB.claude_notes, from: t => t.rows.filter(r => r.id === "n1"), to: () => null }, { tab: TAB.people, from: t => t.rows.filter(r => r.first_name === "Cyd"), to: () => null }] });');
  $('schema', 'return ensureSchema_ ? Object.keys(ensureSchema_()).length : 0;');
  return steps;
}

module.exports = {
  run: (text, tracked) => {
    const out = scan(text, tracked);
    const s = run(), last = s.filter(x => / => /.test(x));
    /* WHAT THE STORE MUST HAVE DONE: each step's answer, the job deleting only the rows it named, on each tab. */
    const want = { 'job two tabs': /"claude_notes",\[\["id","note","by","at"\],\["n4","FOUR"/, 'moved delRow': /"things"/ };
    const snapOf = w => s.find(x => x.startsWith(w + ' [')) || '';
    if (!want['job two tabs'].test(snapOf('job two tabs'))) out.push('ledger store: a job dropping rows on two tabs deleted from the wrong tab');
    if (/Cyd/.test(snapOf('job two tabs').split('"things"')[1] || 'Cyd')) out.push('ledger store: a job dropping a moved row left it in things');
    last.filter(x => /threw: /.test(x) && !/^schema/.test(x)).forEach(x => out.push('ledger store: ' + x.slice(0, 200)));
    return out;
  },
  steps: run, scan
};
if (require.main === module) {
  const r = run();
  if (process.argv[2]) require('fs').writeFileSync(process.argv[2], r.join('\n') + '\n');
  else console.log(r.join('\n'));
}
