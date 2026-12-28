/* @family. — tools/checks/drive-props.js A SCRIPT PROPERTY FROM A DRIVE FILE (owner, 27 Dec). backend/access-job-driveProps27Dec.gs run as the
   backend runs it, Drive stubbed: an allow-listed file sets its property and goes to the trash; a name off the list is never read; a value of
   the wrong shape is not set; the value is never in what the job returns. Planted: the file not trashed; a name off the list accepted. because: owner+should.private */
'use strict';
function faults(read, plant) {
  const out = [], props = {}, VAL = 'made.up@example.invalid';
  const mk = (name, text) => ({ name, text, trashed: false, read: 0 });
  const files = [mk('family-prop-EPSON_PRINT_EMAIL.txt', '  ' + VAL + '\n'), mk('family-prop-OTHER_KEY.txt', 'x@y.zz')];
  const google = {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null), setProperty: (k, v) => { props[k] = String(v); } }) },
    DriveApp: { getFilesByName: n => { const l = files.filter(f => f.name === n).map(f => ({ isTrashed: () => f.trashed, setTrashed: b => { f.trashed = !!b; },
      getBlob: () => ({ getDataAsString: () => { f.read++; return f.text; } }) })); let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] }; } } };
  const B = require('../lib/backend-vm.js').load({ at: true, google });
  const $ = c => { try { return B.$('(() => {' + c + '})()'); } catch (e) { return 'threw: ' + e.message; } };
  if (plant && plant.code) $(plant.code);
  const r = String($('return dpRun_();'));
  if (props.EPSON_PRINT_EMAIL !== VAL) out.push('the allow-listed property was not set to the trimmed text');
  if (!files[0].trashed) out.push('the file was not moved to the trash');
  if (r.indexOf(VAL) >= 0) out.push('the value is in what the job returns');
  if ('OTHER_KEY' in props || files[1].read || files[1].trashed) out.push('a name off the allow-list was read or set');
  if ($('return proofDriveProps_();') !== '') out.push('the proof still finds a file waiting');
  delete props.EPSON_PRINT_EMAIL; files[0].trashed = false; files[0].text = 'not an address';
  $('dpRun_();');
  if ('EPSON_PRINT_EMAIL' in props) out.push('a value of the wrong shape was set');
  return out;
}
module.exports = { run: (read, tracked, plant) => faults(read, plant),
  fail: 'the Drive-file property job leaks, keeps the file, or reads a name off its allow-list', pass: 'allow-listed properties are set from their Drive file, which is trashed, the value never said',
  breaks: [{ what: 'the file is not trashed', code: "dpRun_ = function () { const P = PropertiesService.getScriptProperties(); dpWaiting_().forEach(w => P.setProperty(w.name, S(w.file.getBlob().getDataAsString()).trim())); return ''; };" },
    { what: 'a name off the allow-list is accepted', code: "DP_.allow.OTHER_KEY = /./;" }] };
