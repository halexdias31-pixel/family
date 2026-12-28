/* @family. — access-job-driveTidyTwo28Dec.gs THE OWNER'S DRIVE TIDIED AGAIN, INSIDE ITS FOLDERS TOO (owner, 28 Dec: "organise ALLLLLL",
   inside the folders as well). The plan (ids, folder paths, new titles) is never in the repository: it is a private file in the owner's Drive
   titled "family-drive-plan-2.json" ({keep:[{id}], renames:[{id, newTitle}], moves:[{id, to:'A/B/C'}]}). Each rename is applied first; then
   each listed entry is moved into its path, every step of which is found by its exact name under the one before (from My Drive's root) or made
   there; then the plan file alone goes to the trash. A kept id, anything titled "@family…", or a path with an "@family…" step is refused.
   Move and rename only: nothing else is deleted or trashed. Returns counts only, never a name. Idempotent: what is already in place counts as
   such. because: owner */
const DT2_ = { plan: 'family-drive-plan-2.json', mark: 'DRIVE_TIDY_2_28DEC', site: '@family' };
function dt2PlanFile_() {
  const it = DriveApp.getFilesByName(DT2_.plan);
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; }
  return null;
}
function dt2Entry_(id) { try { return DriveApp.getFileById(id); } catch (e) { return DriveApp.getFolderById(id); } }
function dt2Child_(parent, name, c) {
  const it = parent.getFoldersByName(name);
  while (it.hasNext()) { const f = it.next(); if (!f.isTrashed() && f.getName() === name) return f; }
  c.folders++;
  return parent.createFolder(name);
}
function dt2Path_(root, to, c, made) {
  if (made[to]) return made[to];
  const steps = S(to).split('/').map(s => s.trim());
  if (!steps.length || steps.some(s => !s || s.indexOf(DT2_.site) === 0)) return null;
  let at = root;
  steps.forEach(s => { at = dt2Child_(at, s, c); });
  return (made[to] = at);
}
function dt2Run_() {
  const file = dt2PlanFile_();
  if (!file) return scriptProps_().getProperty(DT2_.mark) ? 'already done' : 'no plan file yet';
  const plan = JSON.parse(S(file.getBlob().getDataAsString()));
  const keep = {}; (plan.keep || []).forEach(k => { keep[S(k && k.id)] = true; });
  const c = { folders: 0, moved: 0, inPlace: 0, renamed: 0, named: 0, refused: 0, failed: 0 };
  const refuse = (id, entry) => keep[id] || S(entry.getName()).indexOf(DT2_.site) === 0;
  (plan.renames || []).forEach(r => {
    const id = S(r && r.id), title = S(r && r.newTitle).trim();
    try {
      const entry = dt2Entry_(id);
      if (!title || refuse(id, entry) || title.indexOf(DT2_.site) === 0) { c.refused++; return; }
      if (entry.getName() === title) { c.named++; return; }
      entry.setName(title); c.renamed++;
    } catch (e) { c.failed++; }
  });
  const root = DriveApp.getRootFolder(), made = {};
  (plan.moves || []).forEach(m => {
    const id = S(m && m.id);
    try {
      const entry = dt2Entry_(id);
      if (refuse(id, entry)) { c.refused++; return; }
      const to = dt2Path_(root, m && m.to, c, made);
      if (!to || to.getId() === id) { c.refused++; return; }
      const ps = entry.getParents(); let there = false;
      while (ps.hasNext()) { if (ps.next().getId() === to.getId()) there = true; }
      if (there) { c.inPlace++; return; }
      entry.moveTo(to); c.moved++;
    } catch (e) { c.failed++; }
  });
  file.setTrashed(true);
  scriptProps_().setProperty(DT2_.mark, new Date().toISOString());
  return Object.keys(c).map(k => k + ': ' + c[k]).join(', ');
}
function proofDriveTidyTwo_() {
  if (dt2PlanFile_()) return 'the plan file is still waiting';
  return scriptProps_().getProperty(DT2_.mark) ? '' : 'not run yet';
}
