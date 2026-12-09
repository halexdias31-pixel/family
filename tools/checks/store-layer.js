/* @family. — tools/checks/store-layer.js ONE STORE LAYER (owner direction, 9 Dec: one Ledger table of tasks plus details, eventually): every
   read and write of the Ledger goes through the store layer (STORE_LAYER below: core.gs read/write, the store-*.gs row<->item mapping, setup.gs
   making the tabs, and the generated constants), and a tab is known only by kinds.json (`sheet.tab`), asked by kind (core.gs readKind_).
   So a one-table move changes only that layer. Counted outside it: a tab named through TAB, a sheet opened by name, a kind's tab written as a
   quoted word. The count may only fall (tools/store-ratchet.json `max`); lower `max` as places move. because: should.once */
'use strict';
const STORE_LAYER = ['core.gs', 'constants.gs', 'cards-gen.gs', 'setup.gs', 'store-things.gs', 'store-docket.gs', 'store-lessons.gs'];
function places(read, list, plant) {
  const K = JSON.parse(read('data/settings/kinds.json')), tabs = new Set();
  ['kinds', 'stored'].forEach(s => Object.values(K[s] || {}).forEach(v => { const t = v && v.sheet && v.sheet.tab; if (t) tabs.add(t); }));
  const quoted = new RegExp("['\"](" + [...tabs].map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ")['\"]", 'g');
  const out = [];
  list.filter(f => /^backend\/[^/]+\.gs$/.test(f) && STORE_LAYER.indexOf(f.slice(8)) === -1).forEach(f => {
    let s = read(f); if (plant && f === 'backend/items.gs') s += "\nfunction plantedRead_() { return read(TAB.people); }\n";
    s.split('\n').forEach((l, i) => { const n = (l.match(/\bTAB\.\w+/g) || []).length + (l.match(/getSheetByName\(/g) || []).length + (l.match(quoted) || []).length;
      for (let k = 0; k < n; k++) out.push(f + ':' + (i + 1)); }); });
  return out;
}
function faults(read, list, plant) {
  const got = places(read, list, plant), max = JSON.parse(read('tools/store-ratchet.json')).max;
  return got.length > max ? ['a tab is named outside the store layer (' + got.length + ' places, allowed ' + max + '): read it by kind (core.gs readKind_), its tab only in kinds.json; first new places: ' + got.slice(-3).join(', ')] : [];
}
module.exports = {
  fail: 'a backend file outside the store layer names a Ledger tab', pass: 'tabs are named only in the store layer and kinds.json (outside it, no more places than the ratchet allows)',
  run: (read, tr, b) => faults(read, tr, b && b.p), places,
  breaks: [{ what: 'a file outside the store layer reads a tab by name', p: 'named' }],
};
if (require.main === module) { const fs = require('fs'), path = require('path'), R = f => fs.readFileSync(path.join(__dirname, '..', '..', f), 'utf8');
  const tr = require('child_process').execSync('git ls-files backend', { cwd: path.join(__dirname, '..', '..') }).toString().split('\n').filter(Boolean);
  if (process.argv[2] === '--count') { console.log(places(R, tr).length); process.exit(0); }
  const f = faults(R, tr); f.forEach(x => console.error('store-layer: ' + x)); console.log('store-layer: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
