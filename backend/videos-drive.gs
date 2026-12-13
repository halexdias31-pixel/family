/* @family. — backend/videos-drive.gs VIDEO TASKS FROM ONE DRIVE FOLDER (owner, 7 Dec), the same pattern as the papers' folder (papers-drive.gs).
   Each video file under ONE folder (the Ledger's config tab row key `videos_folder`, CONFIG_PRIVATE: never sent to a phone, never in the
   repository) is an item of kind `video` (kinds.json), every field derived from the file: its title and year from its name, its category (the subfolder it is in: owner, 7 Dec),
   its length, and its type (settings.json `videos`). WHO SEES IT is the row's own `see`, read by the one set rule (items.gs itemMaySee_):
   a file under a folder named in `videos.shared` is the owner's own or freely licensed, so `signedIn`; every other file `owner` (a commercial
   film he downloaded may not be shared). A guest is never sent one: the action needs a signed-in viewer. Drive's own sharing follows the same
   rule (videoShareSync_): a shared file is readable by link, so its player plays for any signed-in viewer; any other file is made private
   again if it was open by link. Read-only otherwise: it never moves, renames or deletes a file. */

/* THE PLAYER'S ADDRESS for a Drive file (its own preview player, which streams). */
const videoPlayUrl_ = id => DRIVE_FILE_URL_ + id + '/preview';

/* ONE FILE AS ITS ROW (pure: the file as Drive's v3 API lists it, the folder names from the root down to it, settings.json `videos`). */
function videoRowOf_(f, path, V) {
  const name = String(f.name || ''), base = name.replace(/\.[A-Za-z0-9]{2,4}$/, '');
  const yr = (base.match(/(?:^|[^0-9])((?:19|20)[0-9]{2})(?![0-9])/) || [])[1] || '';
  const title = base.replace(/[([]\s*(?:19|20)[0-9]{2}\s*[)\]]/g, ' ').replace(/[._]+/g, ' ').replace(/\s{2,}/g, ' ').trim() || name;
  const M = f.videoMediaMetadata || {}, w = Number(M.width) || 0, h = Number(M.height) || 0, min = Math.round((Number(M.durationMillis) || 0) / 60000);
  const low = path.map(p => String(p).trim().toLowerCase());
  const named = Object.keys(V.types || {}).find(t => low.some(p => V.types[t].indexOf(p) !== -1));
  const type = named || (w && h > w ? 'Reel' : min >= V.movieMinutes ? 'Movie' : V.other);
  const shared = low.some(p => (V.shared || []).indexOf(p) !== -1);
  return { id: 'video-' + f.id, kind: 'task', activity: 'video', title, category: (V.category || {})[type] || String(type).toLowerCase(), videoType: type, videoYear: yr, videoCategory: path.length ? String(path[path.length - 1]) : '',
    minutes: min, see: shared ? 'signedIn' : 'owner', play: videoPlayUrl_(f.id), file: f.id };
}

/* EVERY VIDEO UNDER THE ROOT, any depth (Drive's v3 API, for each file's length and picture size), as [{ f, path }]. */
function videosDriveList_(root) {
  const out = [], token = ScriptApp.getOAuthToken(), queue = [{ id: root, path: [] }];
  let folders = 0;
  while (queue.length && folders++ < LIB_DRIVE_WALK_FOLDERS * 5) {
    const d = queue.shift();
    let page = '';
    do {
      const url = DRIVE_FILES_API + '?pageSize=1000&supportsAllDrives=true&includeItemsFromAllDrives=true'
        + '&q=' + encodeURIComponent("'" + d.id + "' in parents and trashed = false")
        + '&fields=' + encodeURIComponent('nextPageToken,files(id,name,mimeType,videoMediaMetadata,permissions(id,type))')
        + (page ? '&pageToken=' + encodeURIComponent(page) : '');
      /* ONE FOLDER DRIVE WILL NOT LIST IS SKIPPED AND LOGGED, never the whole list lost with it. */
      const res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
      let r = {};
      try { r = res.getResponseCode() === 200 ? JSON.parse(res.getContentText()) : {}; } catch (err) { r = {}; }
      if (res.getResponseCode() !== 200) Logger.log('videos: a folder was not listed (' + res.getResponseCode() + ')');
      (r.files || []).forEach(f => {
        if (f.mimeType === 'application/vnd.google-apps.folder') queue.push({ id: f.id, path: d.path.concat(f.name) });
        else if (/^video\//i.test(f.mimeType || '')) out.push({ f, path: d.path });
      });
      page = r.nextPageToken || '';
    } while (page);
  }
  return out;
}

/* DRIVE'S SHARING FOLLOWS THE ROW'S `see`: a shared file readable by link (so its player plays for a signed-in viewer, who alone is sent its
   address); any other file never open by link. A failure is logged; the row's `see` still decides who is sent it. */
function videoShareSync_(f, row) {
  try {
    const token = ScriptApp.getOAuthToken(), at = DRIVE_FILES_API + '/' + f.id + '/permissions';
    const open = (f.permissions || []).filter(p => p.type === 'anyone');
    if (row.see === 'signedIn' && !open.length) {
      UrlFetchApp.fetch(at + '?supportsAllDrives=true', { method: 'post', contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + token }, payload: JSON.stringify({ type: 'anyone', role: 'reader' }) });
    }
    if (row.see !== 'signedIn') open.forEach(p => UrlFetchApp.fetch(at + '/' + p.id + '?supportsAllDrives=true', { method: 'delete', headers: { Authorization: 'Bearer ' + token } }));
  } catch (err) { Logger.log('videos: sharing not changed for ' + f.id + ': ' + err); }
}

/* EVERY ROW, kept a few minutes (settings.json videos.keepMinutes) so a page load does not walk Drive. */
function videosAll_() {
  const root = S(config()[VIDEOS_FOLDER_KEY] || '').trim();
  if (!DRIVE_ID_RE.test(root)) return [];
  /* KEPT IN THE ONE CHUNKED CACHE (core.gs cachePut_): a few hundred films are more than one cache value holds (100 KB), and the old
     single put silently kept nothing, so every open walked the whole tree again. */
  const V = SHARED_SETTINGS.videos, key = 'videos:' + root;
  const kept = cacheGet_(key);
  if (kept) { try { return JSON.parse(kept); } catch (err) { /* read again */ } }
  const rows = videosDriveList_(root).map(e => { const r = videoRowOf_(e.f, e.path, V); videoShareSync_(e.f, r); return r; });
  if (rows.length) cachePut_(key, JSON.stringify(rows), Math.max(1, Number(V.keepMinutes) || 1) * 60);
  return rows;
}

/* THE ROWS THIS VIEWER MAY SEE (the one set rule, each row's own `see`); a guest none. */
function videosFor_(viewerRow, rows) {
  if (!viewerRow) return [];
  const v = itemViewer_(viewerRow), own = v.site ? v.id : videosOwner_(); /* the owner asking is himself, no second read */
  /* A FILE NOT SHARED IS THE OWNER'S (his Drive): made by him, so plain sharing sends it to him alone (owner, 9 Dec: no role sees more). */
  return (rows || videosAll_()).filter(r => itemMaySee_({ see: { who: r.see }, sheet: {} }, r.see === 'owner' ? Object.assign({ [colName_('madeBy')]: own }, r) : r, v));
}
function videosOwner_() {
  try { const r = readKind_('person').rows.find(x => holdsSite_(x)); return r ? pidOf_(r) : ''; } catch (err) { return ''; }
}

/* THE ACTION `videos` (kinds.json posts: signed in only; js/view.js kindAsks_ asks it for the kind's `ask`). */
function postVideos_(body) {
  return jsonTry_(() => {
    const me = findPerson('', S(body.personId));
    if (!me) return { error: 'refused' };
    return { success: true, videos: videosFor_(me) };
  });
}

/* A DRIVE FILE'S PAGE, said once (its /view and /preview). */
const DRIVE_FILE_URL_ = 'https://drive.google.com/file/d/';
