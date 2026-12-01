
/* THE PEOPLE'S `availability` CELLS, BACKED UP (person_id and the cell) AND READ BACK, THEN CLEARED FROM EACH PERSON'S STORED DATA. The people
   live in the items tab (a moved kind): a person's fields are one JSON cell, so the field is dropped from it, never a sheet column deleted. */
function peopleAvail30NovRun_() {
  clearCache();
  const t = read(TAB.people), has = t.rows.filter(r => r.availability !== undefined && r.availability !== '');
  if (!t.sheet || !has.length) return 'nothing to do';
  const ss = t.sheet.getParent(), name = 'backup_people_availability_30nov', bk = ss.getSheetByName(name) || ss.insertSheet(name);
  const rows = [['person_id', 'availability']].concat(has.map(r => [S(r.person_id), S(r.availability)]));
  const n = bk.getLastRow(), old = n > 1 ? bk.getRange(2, 1, n - 1, 2).getValues().map(v => v.map(S).join('\u0001')) : [];
  const add = rows.slice(1).filter(v => old.indexOf(v.join('\u0001')) === -1);
  if (!n) bk.getRange(1, 1, 1, 2).setValues([rows[0]]);
  if (add.length) bk.getRange(bk.getLastRow() + 1, 1, add.length, 2).setValues(add);
  const now = bk.getRange(2, 1, bk.getLastRow() - 1, 2).getValues().map(v => v.map(S).join('\u0001'));
  if (!rows.slice(1).every(v => now.indexOf(v.join('\u0001')) !== -1)) throw new Error('the backup did not read back - nothing was cleared');
  has.forEach(r => { delete r.availability; storeSave_(t, r); });
  POST_WROTE = true;
  clearCache();
  return has.length + ' availability cell(s) kept in ' + name + ' and cleared';
}
