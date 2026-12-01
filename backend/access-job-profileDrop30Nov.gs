
/* THE PROFILE FIELDS NO BOOKING DECISION USES, and the people who still have one. */
const PROFILE_DROPPED = ['headline', 'adjective_1', 'adjective_2', 'adjective_3', 'years_experience'];
const PROFILE_DROP_BACKUP = 'backup_people_profile_30nov';
const profileDropTodo_ = () => read(TAB.people).rows.filter(r => PROFILE_DROPPED.some(f => r[f] !== undefined && S(r[f]) !== ''));
/* BACKED UP (person_id, field, value) AND READ BACK, THEN DROPPED FROM EACH PERSON'S STORED DATA, as peopleAvail30NovRun_. */
function profileDrop30NovRun_() {
  clearCache();
  const t = read(TAB.people), has = profileDropTodo_();
  if (!t.sheet || !has.length) return 'nothing to do';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(PROFILE_DROP_BACKUP) || ss.insertSheet(PROFILE_DROP_BACKUP);
  const rows = [].concat(...has.map(r => PROFILE_DROPPED.filter(f => r[f] !== undefined && S(r[f]) !== '').map(f => [S(r.person_id), f, S(r[f])])));
  const n = bk.getLastRow(), J = v => v.map(S).join('\u0001'), old = n > 1 ? bk.getRange(2, 1, n - 1, 3).getValues().map(J) : [];
  if (!n) bk.getRange(1, 1, 1, 3).setValues([['person_id', 'field', 'value']]);
  const add = rows.filter(v => old.indexOf(J(v)) === -1);
  if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, 3).setValues(add);
  const now = bk.getRange(2, 1, bk.getLastRow() - 1, 3).getValues().map(J);
  if (!rows.every(v => now.indexOf(J(v)) !== -1)) throw new Error('the backup did not read back - nothing was cleared');
  has.forEach(r => { PROFILE_DROPPED.forEach(f => { delete r[f]; }); storeSave_(t, r); });
  POST_WROTE = true;
  clearCache();
  return rows.length + ' cell(s) of ' + has.length + ' person(s) kept in ' + PROFILE_DROP_BACKUP + ' and cleared';
}
