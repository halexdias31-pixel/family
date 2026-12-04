/* ONE KIND OF PLACE (owner, 4 Dec): a place is one thing with an address, a link, or both; online is a place with a link and no address,
   never a name. The venues row named Online gets the Meet link of the keeper's own Online place (a lessons cell's `places`) and loses its
   "N/A" postcode (no address). The row is kept whole in a backup tab first and read back; the new cells read back; already done is
   nothing to do.
   because: site.holds+world */
const ONLINE_PLACE_BACKUP = 'backup_online_place_4dec';
/* the Meet link of the private Online place, else ''. */
function onlinePlaceMeet_() {
  const p = allPlaces_().find(x => S(x.meet) && !S(x.address) && !S(x.postcode) && !S(x.learnerId)) || allPlaces_().find(x => S(x.meet));
  return p ? S(p.meet) : '';
}
/* the venues rows still online by name only: named Online, with no link or a non-address postcode. */
function onlinePlaceTodo_(rows) {
  return (rows || read(TAB.venues).rows).filter(r => key(r.name) === key('Online') && (!S(r.link) || S(r.postcode)));
}
function proofOnlinePlace_() { const n = onlinePlaceTodo_().length; return n ? n + ' venues row(s) online by name, without their link' : ''; }
function onlinePlace4DecRun_() {
  const t = read(TAB.venues), todo = onlinePlaceTodo_(t.rows);
  // because: persons
  if (!todo.length) return 'nothing to do';
  const meet = onlinePlaceMeet_();
  // because: persons
  if (!meet) throw new Error('no private place holds a Meet link - nothing changed');
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(ONLINE_PLACE_BACKUP) || ss.insertSheet(ONLINE_PLACE_BACKUP);
  todo.forEach(r => {
    const was = JSON.stringify(r);
    // because: persons
    bk.appendRow([new Date(), S(r.venue_id), was]);
    // because: persons
    if (S(bk.getRange(bk.getLastRow(), 3).getValue()) !== was) throw new Error('the backup did not read back - nothing changed');
    // because: persons
    if (!S(r.link) && !setCell(t, r, 'link', meet)) throw new Error('the venues tab has no link column - nothing was saved');
    // because: persons
    if (S(r.postcode) && !setCell(t, r, 'postcode', '')) throw new Error('the venues tab has no postcode column - nothing was saved');
  });
  clearCache();
  // because: persons
  if (onlinePlaceTodo_().length) throw new Error('the Online row did not read back');
  // because: persons
  return todo.length + ' Online row(s) given their link, no address (old rows in ' + ONLINE_PLACE_BACKUP + ')';
}
