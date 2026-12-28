/* @family. — access-job-driveTidy28Dec.gs THE OWNER'S DRIVE TIDIED (owner, 28 Dec: "organize all of my files"). The plan (ids, folder names,
   new titles) is never in the repository: it is a private file in the owner's Drive titled "family-drive-plan.json" ({keep:[{id}], folders:
   [{name, moves:[{id}]}], renames:[{id, newTitle}]}). Each folder is found by name in My Drive's root or made there; each listed id moved into
   it; each rename applied; then the plan file alone goes to the trash. An id on the keep list, or anything titled "@family…", is refused.
   Move and rename only: nothing else is deleted or trashed. Returns counts only, never a name. Idempotent: what is already in place counts as such. because: owner */
const DT_ = { plan: 'family-drive-plan.json', mark: 'DRIVE_TIDY_28DEC', site: '@family' };
function dtPlanFile_() {
  const it = DriveApp.getFilesByName(DT_.plan);
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}
function dtEntry_(id) { try { return DriveApp.getFileById(id); } catch (e) { return DriveApp.getFolderById(id); } }
function dtFolder_(root, name, c) {
  const it = root.getFoldersByName(name);
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; }
  c.folders++;
  return root.createFolder(name);
}
function dtRun_() {
  const file = dtPlanFile_();
  if (!file) return PropertiesService.getScriptProperties().getProperty(DT_.mark) ? 'already done' : 'no plan file yet';
  const plan = JSON.parse(S(file.getBlob().getDataAsString()));
  const keep = {}; (plan.keep || []).forEach(k => { keep[S(k && k.id)] = true; });
  const c = { folders: 0, moved: 0, inPlace: 0, renamed: 0, named: 0, refused: 0, failed: 0 };
  const refuse = (id, entry) => keep[id] || S(entry.getName()).indexOf(DT_.site) === 0;
  const root = DriveApp.getRootFolder();
  (plan.folders || []).forEach(g => {
    const name = S(g && g.name).trim();
    if (!name || name.indexOf(DT_.site) === 0) { c.refused += (g && g.moves || []).length; return; }
    const to = dtFolder_(root, name, c);
    (g.moves || []).forEach(m => {
      const id = S(m && m.id);
      try {
        const entry = dtEntry_(id);
        if (refuse(id, entry)) { c.refused++; return; }
        const ps = entry.getParents(); let there = false;
        while (ps.hasNext()) { if (ps.next().getId() === to.getId()) there = true; }
        if (there) { c.inPlace++; return; }
        entry.moveTo(to); c.moved++;
      } catch (e) { c.failed++; }
    });
  });
  (plan.renames || []).forEach(r => {
    const id = S(r && r.id), title = S(r && r.newTitle).trim();
    try {
      const entry = dtEntry_(id);
      if (!title || refuse(id, entry) || title.indexOf(DT_.site) === 0) { c.refused++; return; }
      if (entry.getName() === title) { c.named++; return; }
      entry.setName(title); c.renamed++;
    } catch (e) { c.failed++; }
  });
  file.setTrashed(true);
  PropertiesService.getScriptProperties().setProperty(DT_.mark, new Date().toISOString());
  return Object.keys(c).map(k => k + ': ' + c[k]).join(', ');
}
function proofDriveTidy_() {
  if (dtPlanFile_()) return 'the plan file is still waiting';
  return PropertiesService.getScriptProperties().getProperty(DT_.mark) ? '' : 'not run yet';
}
