/* @family. — tools/checks/store-patch.js A STORE WRITE PATCHES THE KEPT IMAGE, NEVER LEAVES IT STALE (30 Dec; backend/store-patch.gs): on a
   book() with a script cache, after an image is kept, each write (a cell written in place, a row added, rows cut, two writes in one hold) is
   followed by a request that must answer from the kept image (no sheet read) with exactly the rows a fresh sheet read gives. Planted: the
   written rows not read back (a stale read); the image dropped at every write; cut rows not renumbered. because: should.now */
'use strict';
const fs = require('fs'), path = require('path');
const SRC = () => fs.readFileSync(path.join(__dirname, '../../backend/store-patch.gs'), 'utf8');
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), m = new Map(), out = [];
  const cache = { get: k => (m.has(k) ? m.get(k) : null), getAll: ks => Object.fromEntries(ks.filter(k => m.has(k)).map(k => [k, m.get(k)])), put: (k, v) => { m.set(k, v); },
    putAll: o => Object.entries(o).forEach(([k, v]) => m.set(k, v)), remove: k => m.delete(k), removeAll: ks => ks.forEach(k => m.delete(k)) };
  const lock = { tryLock: () => true, waitLock: () => {}, releaseLock: () => {}, hasLock: () => true };
  let u = 0;
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss }, CacheService: { getScriptCache: () => cache, getUserCache: () => cache },
    LockService: { getScriptLock: () => lock }, Utilities: { getUuid: () => 'u' + (++u) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, setProperties() {}, deleteProperty() {} }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.src) B.$(plant.src.replace(/^const storeIs_ = [^\n]*/m, ''));
  const tasks = $('return TAB.tasks;'); let gets = 0;
  const EX = V.HEAD.tasks.indexOf('extras') + 1, row = (id, ex, kind) => V.HEAD.tasks.map(h => (h === 'id' ? id : h === 'kind' ? (kind || 'note') : h === 'extras' ? ex : ''));
  const s = bk.sheet(tasks, [V.HEAD.tasks, row('a', '1'), row('b', '2'), row('x', '0', 'other'), row('c', '3'), row('d', '4')]); s.getName = () => tasks; bk.tabs[tasks] = s;
  const gr = s.getRange.bind(s); s.getRange = (...a) => { const g = gr(...a), gv = g.getValues; g.getValues = () => { gets++; return gv(); }; return g; };
  bk.ss.getSheets = () => Object.values(bk.tabs);
  const req = body => { gets = 0; return $('requestFresh_(); STORE_WHOLE_ = true; let r; try { r = (() => { ' + body + ' })(); } finally { storeImgKeep_(); } return r;'); };
  const rows = 'return storeImg_(TAB.tasks, ["note"]).rows.filter(r => r.kind === "note").map(r => r._row + ":" + r.id + "=" + r.extras).join(" ");';
  const truth = () => { const keep = new Map(m); m.clear(); const t = req(rows); m.clear(); keep.forEach((v, k) => m.set(k, v)); return t; };
  const SH = 'SpreadsheetApp.openById("BOOK").getSheetByName(TAB.tasks)';
  req(rows); req(rows);
  const steps = [['a cell written in place', 'tabPut_(' + SH + ', 3, ' + EX + ', [["22"]]);'],
    ['a row added', 'tabAppend_(' + SH + ', [' + JSON.stringify(row('e', '5')) + ']);'],
    ['rows cut', 'tabCut_(' + SH + ', [2, 4]);'],
    ['two writes in one hold', 'tabPut_(' + SH + ', 2, ' + EX + ', [["33"]]); tabAppend_(' + SH + ', [' + JSON.stringify(row('f', '6')) + ']);']];
  for (const [what, w] of steps) {
    req('withWriteLock_(() => { ' + w + ' }, { block: true }); return "";');
    const got = req(rows), calls = gets, want = truth();
    if (calls) out.push('after ' + what + ' the next request read the sheet (' + calls + ' calls): the kept image was dropped');
    if (got !== want) { out.push('after ' + what + ' the kept image answered ' + JSON.stringify(got) + ', the sheet ' + JSON.stringify(want)); break; }
  }
  return out;
}
module.exports = { fail: 'a store write left the kept image stale, or dropped it', pass: 'each store write patches the kept image: the next request answers from it, as the sheet is',
  run: (t, tr, p) => faults(p),
  breaks: [{ what: 'the written rows not read back (stale)', src: SRC().replace("const r = need[a] + j; if (!dirty[r]) return;", "const r = need[a] + j; return;") },
    { what: 'the image dropped at every write', src: SRC().replace('try { ok = storeImgPatch_(ops); }', 'try { ok = false; }') },
    { what: 'cut rows not renumbered', src: SRC().replace('if (Array.isArray(o[x])) o[x][0] = x - 1; n[x - 1] = o[x];', 'n[x] = o[x];') }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('store-patch: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('store-patch: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('store-patch: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
