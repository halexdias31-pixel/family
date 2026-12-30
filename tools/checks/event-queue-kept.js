/* @family. — tools/checks/event-queue-kept.js NO QUEUED EVENT IS LOST (30 Dec: live, the queue's flushing clocks were gone, so it sat at the
   property's cap and every new sign-in pushed the oldest row out; backend/core.gs recordEvent_ `later`): on a book() with an events_log and a
   made-up property store, 300 queued events end either in the log or in the queue, every one, and the queue never passes the cap. Planted:
   a full queue trimmed, never written. because: should.safe */
'use strict';
function faults(plant) {
  const V = require('../lib/backend-vm.js'), bk = V.book(), store = { LEDGER_ID: 'BOOK' }, lock = { tryLock: () => true, waitLock: () => {}, releaseLock: () => {}, hasLock: () => true };
  const P = { getProperty: k => (k in store ? store[k] : null), getProperties: () => Object.assign({}, store), setProperty: (k, v) => { store[k] = v; }, setProperties: o => Object.assign(store, o), deleteProperty: k => { delete store[k]; }, getKeys: () => Object.keys(store) };
  const B = V.load({ at: true, google: { SpreadsheetApp: { openById: () => bk.ss, getActive: () => bk.ss }, LockService: { getScriptLock: () => lock }, Utilities: { newBlob: t => ({ getBytes: () => Buffer.from(String(t)) }), getUuid: () => 'u' },
    PropertiesService: { getScriptProperties: () => P, getUserProperties: () => P } } });
  bk.tabs.events_log = bk.sheet('events_log', [V.HEAD.events_log.slice()]); const s = bk.tabs.events_log; s.getName = () => 'events_log';
  bk.ss.getSheets = () => Object.values(bk.tabs);
  const $ = c => B.$('(() => {' + c + '})()');
  if (plant && plant.code) $(plant.code);
  const N = 300, out = [];
  $('for (let i = 0; i < ' + N + '; i++) { requestFresh_(); recordEvent_("P" + i, "sign-in", "handle", "people:P" + i, {}, true); } return "";');
  const inLog = s.getLastRow() - 1, queued = JSON.parse(store.EVENT_QUEUE || '[]').length, cap = $('return SHARED_SETTINGS.safety.google.propertyValueBytes;');
  if (inLog + queued !== N) out.push(N + ' queued events: ' + inLog + ' in the log and ' + queued + ' still queued, so ' + (N - inLog - queued) + ' lost');
  if (Buffer.byteLength(store.EVENT_QUEUE || '') > cap) out.push('the queue passed the property cap');
  if (!inLog) out.push('a full queue was never written to the log');
  return out;
}
module.exports = { fail: 'a queued event is lost', pass: 'every queued event ends in the log or the queue, the queue under its cap',
  run: (text, tracked, plant) => faults(plant),
  breaks: [{ what: 'a full queue trimmed, never written', code: 'eventQueueFlush_ = () => 0;' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('event-queue-kept: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b).length) { console.error('event-queue-kept: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('event-queue-kept: ' + (f.length ? 'FAIL' : module.exports.pass)); if (f.length) process.exit(1); }
