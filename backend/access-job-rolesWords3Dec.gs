/* THE ROLE CELLS IN THE FACTS' OWN WORDS (owner, 3 Dec): each people row's role cell, where it holds an old id word (admin, tutor, client,
   student, contact), rewritten as roleCell_ gives it (keeper, teacher, carer, child, person); the old cell kept first, read back. */
const ROLES_WORDS_BACKUP = 'backup_people_role_3dec';
const rolesWordsTodo_ = () => read(TAB.people).rows.filter(r => S(r.role).split(/[,\n]/).map(x => norm(x)).some(x => ROLE_IDS.indexOf(x) !== -1 && !ROLE_BY_WORD_[x]));
/* a backup tab of two columns (person_id, role), as profileDrop30NovRun_; nothing changed until it reads back. because: should.safe */
function rolesWords3DecRun_(todo, backup) {
  todo = todo || rolesWordsTodo_; backup = backup || ROLES_WORDS_BACKUP;
  clearCache();
  const t = read(TAB.people), has = todo(); // because: should.true (the site derives all that follows from the facts; a change after which it does not is not made)
  if (!t.sheet || !has.length) return 'nothing to do';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(backup) || ss.insertSheet(backup);
  /* because: should.safe (the old cell kept whole first) */
  const rows = has.map(r => [S(r.person_id), S(r.role)]);
  const n = bk.getLastRow(), J = v => v.map(S).join('\u0001'), old = n > 1 ? bk.getRange(2, 1, n - 1, 2).getValues().map(J) : [];
  if (!n) bk.getRange(1, 1, 1, 2).setValues([['person_id', 'role']]);
  const add = rows.filter(v => old.indexOf(J(v)) === -1);
  /* because: should.safe (nothing changed until the backup reads back) */
  if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, 2).setValues(add);
  const now = bk.getRange(2, 1, bk.getLastRow() - 1, 2).getValues().map(J);
  if (!rows.every(v => now.indexOf(J(v)) !== -1)) throw new Error('the backup did not read back - nothing was changed');
  has.forEach(r => { setCell(t, r, 'role', roleCell_(rolesOf(r))); });
  POST_WROTE = true;
  clearCache();
  return has.length + ' role cell(s) kept in ' + backup + ' and written in the facts\' words';
}
/* THE CARER'S WORD (owner, 3 Dec): a role cell the job above wrote as "look after" (no name) rewritten "carer", the old cell kept first. */
const ROLES_CARER_BACKUP = 'backup_people_role_carer_3dec';
const rolesCarerTodo_ = () => read(TAB.people).rows.filter(r => S(r.role).split(/[,\n]/).map(x => norm(x)).some(x => ROLE_WORD_WAS_[x] && !ROLE_BY_WORD_[x]));
