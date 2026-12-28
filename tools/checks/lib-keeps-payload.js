/* @family. — tools/checks/lib-keeps-payload.js AN IMPORT KEEPS THE KEPT PAYLOADS (owner, 28 Dec: the Ledger stamp moved after every import's
   rows, so every returning sign-in rebuilt). backend/library-drive.gs: both lock doors keep the payload and say the write as the backend's own;
   backend/doget.gs payloadWithFresh_ lays the library generation on fresh, so a kept payload never carries an old one. On stand-ins.
   Planted: the tools' push marking the payload written; the generation not laid on fresh. because: should.now */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.join(__dirname, '../..');
const fnOf = (b, name) => { const i = b.indexOf('function ' + name + '('), j = b.indexOf('\n}', i); return i < 0 ? '' : b.slice(i, b.indexOf('\n', j + 1) + 1 || undefined); };
function faults(plant) {
  let d = fs.readFileSync(path.join(ROOT, 'backend/library-drive.gs'), 'utf8'), g = fs.readFileSync(path.join(ROOT, 'backend/doget.gs'), 'utf8'); const out = [];
  if (plant === 'push') d = d.replace('function libRowsLockedPush_(fn) { return libRowsLocked_(fn); }', 'function libRowsLockedPush_(fn) { return withWriteLock_(fn, { block: true, yield: true }); }');
  if (plant === 'gen') g = g.replace(/\n\s*\+ ',"libGen":'[^\n]*/, '');
  const lines = d.split('\n').filter(l => /^function libRowsLocked(Push)?_\(/.test(l)).join('\n');
  const said = [], C = { POST_WROTE: false, ledgerOwnWrite_: () => said.push(1),
    withWriteLock_: (fn, o) => { const w = C.POST_WROTE; const r = fn(); if (o && o.keepPayload && C.POST_WROTE && !w) C.POST_WROTE = false; return r; } };
  vm.runInNewContext(lines + '\nthis.a = libRowsLocked_; this.b = libRowsLockedPush_;', C);
  ['a', 'b'].forEach(k => { C.POST_WROTE = false; said.length = 0; C[k](() => { C.POST_WROTE = true; });
    if (C.POST_WROTE) out.push((k === 'a' ? 'a Drive import' : "the tools' push") + ' marks the kept payloads written');
    if (!said.length) out.push((k === 'a' ? 'a Drive import' : "the tools' push") + " is not said as the backend's own write (the stamp moves)"); });
  const P = { libGen_: () => 'NEW', entrysWire_: x => x, S: x => String(x == null ? '' : x) };
  try { vm.runInNewContext(fnOf(g, 'payloadWithFresh_') + '\nthis.f = payloadWithFresh_;', P);
    const r = JSON.parse(P.f('{"libGen":"OLD"}', {}, true)); if (r.libGen !== 'NEW') out.push('a kept payload carries its old library generation'); }
  catch (e) { out.push('backend/doget.gs payloadWithFresh_ did not run: ' + e.message); }
  return out;
}
module.exports = { run: (t, tr, b) => faults(b && b.plant), fail: 'a library import throws every kept payload away', pass: 'an import keeps the kept payloads; the library generation laid on fresh',
  breaks: [{ what: "the tools' push marks the payload written", plant: 'push' }, { what: 'the generation not laid on fresh', plant: 'gen' }] };
if (require.main === module) { const f = faults(); f.forEach(x => console.error('lib-keeps-payload: ' + x));
  module.exports.breaks.forEach(b => { if (!faults(b.plant).length) { console.error('lib-keeps-payload: break not caught: ' + b.what); process.exitCode = 1; } });
  console.log('lib-keeps-payload: ' + (f.length ? 'FAIL' : 'ok')); if (f.length) process.exit(1); }
