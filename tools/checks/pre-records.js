/* @family. — tools/checks/pre-records.js BEFORE ANY RECORD, A FEW ROUND TRIPS (owner, 6 Dec: 2.4-3.0 s went before the first record was
   read): on a book(), the steps every page load runs first (backend/doget.gs getCatchUp_, then config, options and pricing, each kept in
   CacheService under the settings' generation) ask the property store at most MAX times and open the Ledger at most once; and a required tab
   is seen to be there by its name, never read whole for it (doget.gs tabsMissing_). because: should.now */
'use strict';
const MAX_PROPS = 2, MAX_OPENS = 1;
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), cnt = { prop: 0, opens: 0 }, props = { LEDGER_ID: 'BOOK', SCHEMA_VERSION: 'x', SETTINGS_GEN: '7' };
  const P = { getProperty: k => { cnt.prop++; return props[k] || null; }, getProperties: () => { cnt.prop++; return Object.assign({}, props); }, setProperty: (k, v) => { props[k] = v; }, deleteProperty() {} };
  const kept = {};
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => { cnt.opens++; return bk.ss; }, getActive: () => bk.ss }, PropertiesService: { getScriptProperties: () => P },
    CacheService: { getScriptCache: () => ({ get: k => kept[k] || null, getAll: ks => Object.fromEntries(ks.filter(k => kept[k]).map(k => [k, kept[k]])), put: (k, v) => { kept[k] = v; }, putAll: o => Object.assign(kept, o), remove() {}, removeAll() {} }) } } });
  bk.ss.getSheets = () => Object.values(bk.tabs); bk.ss.getName = () => 'book';
  const mk = (n, rows) => { bk.tabs[n] = bk.sheet(n, rows.map(r => r.slice())); bk.tabs[n].getName = () => n; };
  mk('config', [['key', 'value'], ['brand', 'x']]); mk('options', [['key', 'value']]); mk('pricing', [['key', 'value']]);
  /* the things tab, big: the events log is kept in it (booking_event), required only to be there */
  mk('things', [['id', 'kind', 'words', 'goal', 'set', 'time', 'fields']].concat(Array.from({ length: 500 }, (_, i) => ['E' + i, 'booking_event', '', '', '', '', '{}'])));
  const ev = bk.tabs.things, gr = ev.getRange; ev.getRange = (...a) => { const g = gr(...a), gv = g.getValues; g.getValues = () => { cnt.evRead = (cnt.evRead || 0) + 1; return gv(); }; return g; };
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  /* a warm request: the settings already kept by an earlier one */
  $('SETTINGS_KEPT_ON_ = true; clearCache(); config(); allOptions(); surcharges();');
  cnt.prop = 0; cnt.opens = 0;
  $('clearCache(); getCatchUp_({}, () => null); config(); allOptions(); surcharges();');
  cnt.evRead = 0; const missing = $('return JSON.stringify(tabsMissing_(["events"], {}));');
  const out = [];
  if (missing !== '[]') out.push('a tab that is there was said missing: ' + missing);
  if (cnt.evRead) out.push('a required tab was read whole only to see it was there');
  if (cnt.prop > MAX_PROPS) out.push('the steps before any record asked the property store ' + cnt.prop + ' times (at most ' + MAX_PROPS + ')');
  if (cnt.opens > MAX_OPENS) out.push('the steps before any record opened the Ledger ' + cnt.opens + ' times (at most ' + MAX_OPENS + ')');
  return out;
}
module.exports = {
  fail: 'a page load makes too many round trips before its first record', pass: 'before any record: the property store asked at most twice, the Ledger opened at most once',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a required tab read whole', code: 'tabsMissing_ = (names, kept) => names.filter(n => !read(n).sheet);' }, { what: 'the settings generation asked for each tab', code: 'settingsGen_ = () => PropertiesService.getScriptProperties().getProperty("SETTINGS_GEN") || "0";' }],
};
if (require.main === module) { const f = faults(); f.forEach(x => console.error('pre-records: ' + x)); console.log('pre-records: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
