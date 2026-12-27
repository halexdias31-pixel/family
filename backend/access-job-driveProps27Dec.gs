/* @family. — access-job-driveProps27Dec.gs A SCRIPT PROPERTY FROM A DRIVE FILE (owner, 27 Dec: the project has more than 50 properties, so
   Apps Script's settings page is read-only and he cannot add EPSON_PRINT_EMAIL). For each NAME on the fixed allow-list, a private file in
   the owner's Drive titled "family-prop-<NAME>.txt" is read, its trimmed text checked against that name's shape, set as the Script Property
   NAME, then the file moved to Drive's trash. The value is never logged, returned or said; a name off the list is never read. Future keys
   join DP_.allow. because: owner+should.private */
const DP_ = { prefix: 'family-prop-', allow: { EPSON_PRINT_EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ } };
/* THE FILES STILL WAITING: allow-listed names only, files not in the trash. */
function dpWaiting_() {
  const out = [];
  Object.keys(DP_.allow).forEach(name => {
    const it = DriveApp.getFilesByName(DP_.prefix + name + '.txt');
    while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) out.push({ name, file: f }); }
  });
  return out;
}
/* ONE RUN: each waiting file set and trashed; a value of the wrong shape left alone and named (the name only). */
function dpRun_() {
  const P = PropertiesService.getScriptProperties(), set = [], bad = [];
  dpWaiting_().forEach(w => {
    const v = S(w.file.getBlob().getDataAsString()).trim();
    if (!DP_.allow[w.name].test(v)) { bad.push(w.name); return; }
    P.setProperty(w.name, v);
    w.file.setTrashed(true);
    set.push(w.name);
  });
  return 'set: ' + (set.join(', ') || 'none') + (bad.length ? '; not the right shape: ' + bad.join(', ') : '');
}
function proofDriveProps_() { const w = dpWaiting_().map(x => x.name); return w.length ? 'still waiting: ' + w.join(', ') : ''; }
