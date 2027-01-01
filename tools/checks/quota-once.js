/* @family. — tools/checks/quota-once.js THE QUOTA COUNT WRITTEN ONCE A REQUEST (live, 1 Jan, debugTiming: a cold get wrote the QUOTA_USE
   property once a picture fetch, 0.2-0.9 s each). backend/nightly.gs in the backend's vm, the properties stubbed: five uses held in a request
   write nothing until its end, then once, the counts all kept; outside a request each writes at once; and doPost and doGet hold and flush.
   Planted: a held use written at once. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..', '..');
function run(t, tracked, plant) {
  const out = [], P = {}, c = { sets: 0 };
  const props = { getProperty: k => (k in P ? P[k] : null), setProperty: (k, v) => { c.sets++; P[k] = v; }, getProperties: () => P, setProperties: o => Object.assign(P, o), deleteProperty: k => { delete P[k]; } };
  const B = require('../lib/backend-vm.js').load({ at: true, console: { log() {}, warn() {}, error() {} }, google: { PropertiesService: { getScriptProperties: () => props, getUserProperties: () => props, getDocumentProperties: () => props } } });
  if (plant) B.$("quotaUse_ = eval('(' + String(quotaUse_).split('return; }').join('quotaWrite_({ [kind]: Number(n) || 0 }); return; }') + ')');");
  B.$('quotaHold_(); for (let i = 0; i < 5; i++) quotaUse_("fetches", 2);'); const held = c.sets;
  B.$('quotaFlush_();'); const flushed = c.sets - held;
  const u = JSON.parse(P.QUOTA_USE || '{}'), day = Object.keys(u)[0], n = day != null ? u[day].fetches : 0;
  if (held !== 0) out.push('five uses in a request wrote the property ' + held + ' time(s) before its end');
  if (flushed !== 1) out.push("a request's end wrote the property " + flushed + ' time(s), not once');
  if (n !== 10) out.push('the held counts came to ' + n + ', not 10');
  const s0 = c.sets; B.$('quotaUse_("fetches", 1);'); if (c.sets - s0 !== 1) out.push("outside a request a use was not written at once (a trigger's job)");
  const dp = fs.readFileSync(path.join(ROOT, 'backend/dopost.gs'), 'utf8'), dg = fs.readFileSync(path.join(ROOT, 'backend/doget.gs'), 'utf8');
  if (!/requestFresh_\(\); quotaHold_\(\);[\s\S]*finally \{[^\n]*quotaFlush_\(\);/.test(dp)) out.push('doPost does not hold the counts and write them at its end');
  if (!/quotaHold_\(\);[\s\S]*finally \{[^\n]*quotaFlush_\(\);/.test(dg)) out.push('doGet does not hold the counts and write them at its end');
  return out;
}
module.exports = { run, fail: 'the quota count is written once a fetch', pass: 'the quota count is written once a request',
  breaks: [{ what: 'a held use written at once' }] };
if (require.main === module) { const o = run(); o.forEach(x => console.error('quota-once: ' + x)); console.log(module.exports.breaks.map(b => b.what + ': ' + run(null, null, b).length).join('; ')); process.exit(o.length ? 1 : 0); }
