





/* NO TYPED LEAD (owner, 29 Nov: a place's minutes to get there are worked out, booking.gs placeLeadsPure_): `lead` removed from every lessons
   cell's places and every todo cell's Docket items; nothing else touched. Backup tab first (each old cell), read back; none to change is
   "nothing to do", so a re-run is a no-op. tools/place-lead.js. */
const PLACE_LEAD_BACKUP = 'backup_place_lead_29nov';
function placeLead29NovRun_() {
  const t = read(TAB.people), parse = v => { try { return JSON.parse(S(v)); } catch (e) { return null; } }, want = [];
  t.rows.forEach(r => {
    const c = parse(r.lessons);
    if (c && Array.isArray(c.places) && c.places.some(p => p && 'lead' in p)) { c.places.forEach(p => { if (p) delete p.lead; }); want.push([r, 'lessons', JSON.stringify(c)]); }
    const d = parse(r.todo), items = d && Array.isArray(d.lists) ? [].concat(...d.lists.map(L => (L && Array.isArray(L.items) ? L.items : []))) : [];
    if (items.some(it => it && 'lead' in it)) { items.forEach(it => { if (it) delete it.lead; }); want.push([r, 'todo', JSON.stringify(d)]); }
  });
  if (!want.length) return 'nothing to do';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(PLACE_LEAD_BACKUP) || ss.insertSheet(PLACE_LEAD_BACKUP);
  want.forEach(([r, col]) => { bk.appendRow([new Date(), S(r.person_id), col, S(r[col])]);
    if (S(bk.getRange(bk.getLastRow(), 4).getValue()) !== S(r[col])) throw new Error('the backup did not read back - nothing changed'); });
  want.forEach(([r, col, cell]) => { if (!setCell(t, r, col, cell)) throw new Error('the people tab has no ' + col + ' column'); });
  clearCache();
  return want.length + ' cell(s) without a typed lead (the old cells in ' + PLACE_LEAD_BACKUP + ')';
}
