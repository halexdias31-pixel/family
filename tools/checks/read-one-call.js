/* @family. — tools/checks/read-one-call.js A TAB IS READ IN ONE CALL (instant feel, 29 Dec: live, a sign-in's payload read facts, rooms and
   claude notes at about 200 ms each, each three trips to the sheet: its last row, its last column, then its cells): on a book(), read() of a
   tab of its own (not the store's) asks the sheet one thing, its data range's cells, and answers every row under its header; an empty tab is
   no rows. Planted: the three-trip read back. because: should.now */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), calls = [];
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, deleteProperty() {} }) } } });
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  const tab = $('return Object.keys(TAB).map(k => TAB[k]).filter(t => !storeMoved_(t) && typeof t === "string").sort()[0] || "";');
  if (!tab) return ['no tab of its own to read (every tab is in the store)'];
  const mk = rows => { const s = bk.sheet(tab, rows); s.getName = () => tab; bk.tabs[tab] = s;
    ['getLastRow', 'getLastColumn', 'getDataRange'].forEach(f => { const o = s[f].bind(s); s[f] = (...a) => { calls.push(f); return o(...a); }; });
    const gr = s.getRange.bind(s); s.getRange = (...a) => { const g = gr(...a), gv = g.getValues; g.getValues = () => { calls.push('getValues'); return gv(); }; return g; }; };
  bk.ss.getSheets = () => Object.values(bk.tabs);
  const out = [];
  mk([['a', 'b'], ['1', 'x'], ['2', 'y']]);
  const got = $('clearCache(); const t = read(' + JSON.stringify(tab) + '); return t.rows.map(r => r.a + r.b).join();');
  const trips = calls.filter(c => c !== 'getDataRange'); /* getDataRange itself is a handle; its getValues is the trip */
  if (trips.length !== 1) out.push('read() of ' + tab + ' asked the sheet ' + trips.length + ' things (' + calls.join(', ') + '), not 1');
  if (got !== '1x,2y') out.push('read() of ' + tab + ' answered ' + JSON.stringify(got) + ', not its two rows');
  calls.length = 0; mk([]);
  const none = $('clearCache(); const t = read(' + JSON.stringify(tab) + '); return t.rows.length + ":" + t.headers.length;');
  if (none !== '0:0') out.push('an empty tab answered ' + none + ' (rows:headers), not none');
  return out;
}
module.exports = { fail: 'a tab read takes more than one trip to the sheet', pass: 'a tab is read in one call, its rows under its header; an empty tab is none',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the three-trip read back', code: 'tabAll_ = sh => { const r = sh.getLastRow(), c = sh.getLastColumn(); return r && c ? tabRows_(sh, 1, r, c) : []; };' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('read-one-call: ' + x));
  const miss = module.exports.breaks.filter(b => !faults(b).length); miss.forEach(b => console.error('read-one-call: a planted break was not caught: ' + b.what));
  console.log('read-one-call: ' + (f.length || miss.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || miss.length ? 1 : 0); }
