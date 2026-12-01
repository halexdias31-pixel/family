/* VENUE PHOTOS KEPT, NOT HOT-LINKED (owner, 30 Nov): each venue whose `photo` is an outside address has the picture fetched once,
   kept in the photo folder (driveKeep_, shared by link) and its cell set to the Drive address. Backup tab first (venue row, old address),
   read back; a photo already on Drive or blank is left, so a re-run is a no-op. A picture that will not fetch is named and the rest go on. */
const VENUE_PHOTO_BACKUP = 'backup_venue_photos_30nov';
function venuePhotosIn30NovRun_() {
  const t = read(TAB.venues), outside = u => /^https?:\/\//i.test(u) && !/(?:drive|docs)\.google\.com|googleusercontent\.com/i.test(u);
  const want = (t.rows || []).filter(r => outside(S(r.photo)));
  if (!want.length) return 'nothing to do';
  const ss = t.sheet.getParent(), bk = ss.getSheetByName(VENUE_PHOTO_BACKUP) || ss.insertSheet(VENUE_PHOTO_BACKUP), left = [];
  let n = 0;
  want.forEach(r => {
    const old = S(r.photo);
    bk.appendRow([new Date(), r._row, old]);
    if (S(bk.getRange(bk.getLastRow(), 3).getValue()) !== old) throw new Error('the backup did not read back - nothing changed');
    try {
      const res = UrlFetchApp.fetch(old, { muteHttpExceptions: true, followRedirects: true });
      const type = S(res.getHeaders()['Content-Type'] || res.getHeaders()['content-type']).split(';')[0];
      if (res.getResponseCode() !== 200 || !/^image\//i.test(type)) { left.push('row ' + r._row + ': ' + res.getResponseCode()); return; }
      const url = driveKeep_(propFolder_(PHOTO_FOLDER_PROP, PHOTO_FOLDER_NAME), 'data:' + type + ';base64,' + Utilities.base64Encode(res.getContent()), 'venue-' + r._row);
      if (url && setCell(t, r, 'photo', url)) n++;
    } catch (e) { left.push('row ' + r._row + ': ' + S(e && e.message || e)); }
  });
  clearCache();
  return n + ' venue photo(s) kept on Drive (the old addresses in ' + VENUE_PHOTO_BACKUP + ')' + (left.length ? '; not fetched: ' + left.join(' / ') : '');
}
