/* @family. — tools/checks/store-layer.js ONE STORE LAYER (owner direction, 9 Dec: one Ledger table of tasks plus details, eventually): every
   read and write of the Ledger goes through the store layer (STORE_LAYER below: core.gs read/write, the store-*.gs row<->item mapping, setup.gs
   making the tabs, and the generated constants), and a tab is known only by kinds.json (`sheet.tab`), asked by kind (core.gs readKind_).
   So a one-table move changes only that layer. Counted outside it: a tab named through TAB, a sheet opened by name, a kind's tab written as a
   quoted word. The count may only fall (tools/store-ratchet.json `max`); lower `max` as places move. because: should.once */
'use strict';
const STORE_LAYER = ['core.gs', 'constants.gs', 'cards-gen.gs', 'setup.gs', 'store-tasks.gs', 'store-docket.gs', 'store-places.gs', 'store-shapes.gs', 'store-patch.gs' /* the kept image patched by a write (30 Dec) */];
/* THE ONE-OFF MIGRATIONS (backend/access-job-*.gs): proven moves of the Ledger, each due to go with the cleanup job (14 Dec); allowed as they are. */
const ALLOWED_ = f => /^access-job-/.test(f);
/* A RAW COLUMN NAME: a Ledger column of kinds.json `ledger.columns` in snake case (person_id, date_of_birth), as `.name` or a quoted word.
   Counted on its own ratchet (`columns`): the row<->item mapping moves them into the layer one by one. */
function columns(read, list) {
  const K = JSON.parse(require('../lib/kinds-text.js').text(read)), cols = new Set();
  Object.values((K.ledger || {}).columns || {}).forEach(l => [].concat(l || []).forEach(c => { if (/^[a-z]+(_[a-z0-9]+)+$/.test(c)) cols.add(c); }));
  const re = new RegExp("(?:\\.|['\"])(" + [...cols].join('|') + ")\\b", 'g'), out = [];
  list.filter(f => /^backend\/[^/]+\.gs$/.test(f) && STORE_LAYER.indexOf(f.slice(8)) === -1 && !ALLOWED_(f.slice(8)))
    .forEach(f => read(f).split('\n').forEach((l, i) => { if (/^\s*(\/\*|\*|\/\/)/.test(l)) return; /* a comment's words are not code */ (l.match(re) || []).forEach(() => out.push(f + ':' + (i + 1))); }));
  return out;
}
function places(read, list, plant) {
  const K = JSON.parse(require('../lib/kinds-text.js').text(read)), tabs = new Set();
  ['kinds', 'stored'].forEach(s => Object.values(K[s] || {}).forEach(v => { const t = v && v.sheet && v.sheet.tab; if (t) tabs.add(t); }));
  /* a tab's name only where the store is asked for it (a read, a sheet, an image): `=== 'events'` (stored as events) or a payload key is a word, not a tab */
  const quoted = new RegExp("\\b(?:read|readCols_|storeImg_|getSheetByName|findSheet_|sheetFor_|tabSheet_|insertSheet)\\(\\s*['\"](" + [...tabs].filter(t => /^\w+$/.test(t)).join('|') + ")['\"]", 'g');
  const out = [];
  list.filter(f => /^backend\/[^/]+\.gs$/.test(f) && STORE_LAYER.indexOf(f.slice(8)) === -1 && !ALLOWED_(f.slice(8))).forEach(f => {
    let s = read(f); if (plant === 'named' && f === 'backend/items.gs') s += "\nfunction plantedRead_() { return read(TAB.people); }\n";
    s.split('\n').forEach((l, i) => { const n = (l.match(/\bTAB\.\w+/g) || []).length + (l.match(/getSheetByName\(/g) || []).length + (l.match(quoted) || []).length;
      for (let k = 0; k < n; k++) out.push(f + ':' + (i + 1)); }); });
  return out;
}
function faults(read, list, plant) {
  const got = places(read, list, plant), R = JSON.parse(read('tools/store-ratchet.json')), max = R.max, out = [];
  const cs = columns(read, plant === 'column' ? list.concat('backend/planted.gs') : list, plant);
  if (cs.length > R.columns) out.push('a raw Ledger column is named outside the store layer (' + cs.length + ' places, allowed ' + R.columns + '): map the row to an item in the layer');
  return got.length > max ? out.concat(['a tab is named outside the store layer (' + got.length + ' places, allowed ' + max + '): read it by kind (core.gs readKind_), its tab only in kinds.json; first new places: ' + got.slice(-3).join(', ')]) : out;
}
module.exports = {
  fail: 'a backend file outside the store layer names a Ledger tab', pass: 'tabs are named only in the store layer and kinds.json (outside it, no more places than the ratchet allows)',
  run: (read, tr, b) => faults(b && b.p === 'column' ? (f => (f === 'backend/planted.gs' ? 'r.date_of_birth' : read(f))) : read, tr, b && b.p), places, columns,
  breaks: [{ what: 'a file outside the store layer reads a tab by name', p: 'named' }, { what: 'a raw column named outside the store layer', p: 'column' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const tr = require('child_process').execSync('git ls-files backend', { cwd: path.join(__dirname, '..', '..') }).toString().split('\n').filter(Boolean);
  if (process.argv[2] === '--count') { console.log(places(R, tr).length, columns(R, tr).length); process.exit(0); }
  const f = faults(R, tr); f.forEach(x => console.error('store-layer: ' + x)); console.log('store-layer: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
