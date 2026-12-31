/* @family. — tools/checks/event-append.js AN EVENT IS APPENDED BY ITS HEADER (6 Dec: the sign-in event read the whole log's kind column,
   0.6 s on every sign-in): on a book() whose events_log has 3,000 rows, recordEvent_ reads the sheet at most once and appends one row with
   its fields under their headers. because: should.now */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), cnt = { get: 0 };
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k === 'LEDGER_ID' ? 'BOOK' : null), getProperties: () => ({}), setProperty() {}, deleteProperty() {} }) } } });
  const H = V.HEAD.events_log.slice();
  bk.tabs.events_log = bk.sheet('events_log', [H].concat(Array.from({ length: 3000 }, (_, i) => [new Date(0), 'P1', 'booking_event', 'x', 'I' + i, '{}'])));
  const s = bk.tabs.events_log; s.getName = () => 'events_log';
  const gr = s.getRange; s.getRange = (...a) => { const g = gr(...a), gv = g.getValues; g.getValues = () => { cnt.get++; return gv(); }; return g; };
  bk.ss.getSheets = () => Object.values(bk.tabs);
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  const before = s.getLastRow();
  $('clearCache(); recordEvent_("P9", "sign-in", "handle", "people:P9", {});');
  const out = [], after = s.getLastRow();
  if (cnt.get > 1) out.push('recordEvent_ read the events log ' + cnt.get + ' times (at most 1: its header)');
  if (after !== before + 1) out.push('recordEvent_ appended ' + (after - before) + ' rows, not 1');
  else { const row = gr(after, 1, 1, H.length).getValues()[0]; if (row[1] !== 'P9' || row[2] !== 'sign-in' || row[4] !== 'people:P9') out.push('the appended row is not the event: ' + JSON.stringify(row)); }
  return out;
}
module.exports = { fail: 'an event append reads more of the log than its header', pass: 'an event is appended by its header alone, one row, its fields in place',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'the event append reading the whole log', code: 'const r0 = recordEvent_; recordEvent_ = function () { const sh = findSheet_(sheetFor_(TAB.events_log)); tabRows_(sh, 2, sh.getLastRow() - 1, 1, 3); return r0.apply(null, arguments); };' } /* (31 Dec: the kind column read by hand; storeImg_ now reads who, kind and the header row in one call) */] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('event-append: ' + x)); console.log('event-append: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
