/* @family. — backend/videos-drive.gs VIDEO TASKS FROM ONE DRIVE FOLDER (owner, 7 Dec), the same pattern as the papers' folder (papers-drive.gs).
   Each video file under ONE folder (the Ledger's config tab row key `videos_folder`, CONFIG_PRIVATE: never sent to a phone, never in the
   repository) is a task of kind `video` (kinds.json), every detail derived from the file: its title and year from its name, its type (the subfolder it is in: owner, 7 Dec),
   its length, and its type (settings.json `videos`). WHO SEES IT is the row's own `see`, read by the one set rule (tasks.gs taskMaySee_):
   a file under a folder named in `videos.shared` is the owner's own or freely licensed, so `signedIn`; every other file `owner` (a commercial
   film he downloaded may not be shared). A guest is never sent one: the action needs a signed-in viewer. Drive's own sharing follows the same
   rule (videoShareSync_): a shared file is readable by link, so its player plays for any signed-in viewer; any other file is made private
   again if it was open by link. Read-only otherwise: it never moves, renames or deletes a file. */

/* THE PLAYER'S ADDRESS for a Drive file (its own preview player, which streams). */
/* PLAYED IN DRIVE ITSELF, NEVER EMBEDDED (owner, 13 Dec, iPhone: Drive's player in a frame asks for its cookies and, even when allowed,
   iOS keeps them from it, so it never plays): the card shows the file's picture and a tap opens its own page (/view), which on an iPhone
   opens the Drive app or Drive's page in a tab of its own, where its cookies are first-party and it streams. */
const videoPlayUrl_ = id => DRIVE_FILE_URL_ + id + '/view';

/* ONE FILE AS ITS ROW (pure: the file as Drive's v3 API lists it, the folder names from the root down to it, settings.json `videos`). */
function videoRowOf_(f, path, V) {
  const name = String(f.name || ''), base = name.replace(/\.[A-Za-z0-9]{2,4}$/, '');
  const yr = (base.match(/(?:^|[^0-9])((?:19|20)[0-9]{2})(?![0-9])/) || [])[1] || '';
  /* AN EPISODE (owner, 13 Dec: "3 1" said nothing): a name that is a season and an episode ("3.1", "S03E01", "3x01", with or without the
     show's name before it) is its `season` and `episode`, and its title says them in words; the show is the folder it is in. */
  /* A SEASON'S FOLDER ("s2", "Season 2", "Series 2") is the season, never a show: the show is the folder above it; a file in it named
     only its episode ("1", "E01") is that episode. */
  const sf = path.length ? /^(?:s|season|series)[\s._-]*(\d{1,2})$/i.exec(String(path[path.length - 1]).trim()) : null;
  const shows = sf ? path.slice(0, -1) : path, eOnly = sf && /^(?:.*?[\s._-])?(?:[Ee](?:p(?:isode)?)?[\s._-]*)?(\d{1,3})$/.exec(base.trim());
  const ep = videoEpisodeOf_(base) || (sf && eOnly && Number(eOnly[1]) ? { season: Number(sf[1]), episode: Number(eOnly[1]) } : null);
  /* A TITLE NEVER SAYS AGAIN A DETAIL THE TASK HAS (owner, 11 Dec: "Leviathan", not "Watch: Leviathan"): the year, which is its videoYear,
     taken out wherever the name has it ("Some.Film.1999", "Film (1999)"). tools/checks/plain-titles.js */
  const tidy = t => t.replace(/[._]+/g, ' ').replace(/\s{2,}/g, ' ').trim(), bare = tidy(base.replace(/[([]\s*(?:19|20)[0-9]{2}\s*[)\]]/g, ' '));
  const title = ep ? videoEpisodeSay_(ep) : tidy(yr ? bare.replace(new RegExp('(^|[^0-9])' + yr + '(?![0-9])', 'g'), '$1 ') : bare) || bare || name; /* a film named only its year ("1917") keeps it */
  const M = f.videoMediaMetadata || {}, w = Number(M.width) || 0, h = Number(M.height) || 0, min = Math.round((Number(M.durationMillis) || 0) / 6e4);
  const low = path.map(p => String(p).trim().toLowerCase());
  const named = Object.keys(V.types || {}).find(t => low.some(p => V.types[t].indexOf(p) !== -1));
  /* AN EPISODE IS NEVER A MOVIE (owner, 13 Dec: one card under Breaking Bad): by length alone a 47-minute episode was a Movie and went under
     Film, leaving only the shorter ones under Video; every episode of a show stays together, as `other`, under its show. */
  const type = named || (w && h > w ? 'Reel' : ep ? V.other : min >= V.movieMinutes ? 'Movie' : V.other);
  const shared = low.some(p => (V.shared || []).indexOf(p) !== -1);
  return { id: 'video-' + f.id, kind: 'task', activity: 'video', title, videoType: type, videoYear: yr, videoCategory: shows.length ? String(shows[shows.length - 1]) : '',
    length: min, see: shared ? 'signedIn' : 'owner', play: videoPlayUrl_(f.id), file: f.id,
    season: ep ? ep.season : '', episode: ep ? ep.episode : '', show: ep && shows.length ? String(shows[shows.length - 1]) : '' };
}

/* A NAME'S SEASON AND EPISODE, or null: "3.1", "3x01", "S3E1", "S03 E01", after any words (the show's name). */
function videoEpisodeOf_(base) {
  const m = /^(?:.*?[\s._-])?(?:[Ss](\d{1,2})[\s._-]*[Ee](\d{1,3})|(\d{1,2})[.xX](\d{1,3}))(?![0-9])(?:[\s._-].*)?$/.exec(String(base).trim());
  if (!m) return null;
  const season = Number(m[1] || m[3]), episode = Number(m[2] || m[4]);
  return season && episode ? { season, episode } : null;
}
const videoEpisodeSay_ = ep => 'Season ' + ep.season + ' \u00b7 Episode ' + ep.episode;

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
      const res = urlFetch_(url, { headers: { Authorization: 'Bearer ' + token }, muteHttpExceptions: true });
      let r = {};
      try { r = urlFetchOk_(res.getResponseCode()) ? JSON.parse(res.getContentText()) : {}; } catch (err) { r = {}; }
      if (!urlFetchOk_(res.getResponseCode())) Logger.log('videos: a folder was not listed (' + res.getResponseCode() + ')');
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
      urlFetch_(at + '?supportsAllDrives=true', { method: 'post', contentType: 'application/json',
        headers: { Authorization: 'Bearer ' + token }, payload: JSON.stringify({ type: 'anyone', role: 'reader' }) });
    }
    if (row.see !== 'signedIn') open.forEach(p => urlFetch_(at + '/' + p.id + '?supportsAllDrives=true', { method: 'delete', headers: { Authorization: 'Bearer ' + token } }));
  } catch (err) { Logger.log('videos: sharing not changed for ' + f.id + ': ' + err); }
}

let VIDEOS_LAST_OK_ = false, VIDEOS_COLD_ = false;
/* IS THE SHORT COPY STILL KEPT? (25 Dec: the daily UrlFetch quota ran out; keepWarm walked the whole Drive tree every 5 minutes, one fetch
   per folder, 288 walks a day): keepWarm walks again only once it has lapsed, so Drive is walked once per `keepMinutes`. */
function videosKept_() {
  const cfg = config(), roots = [S(cfg[VIDEOS_FOLDER_KEY] || '').trim(), S(cfg[REELS_FOLDER_KEY] || '').trim()].filter(r => DRIVE_ID_RE.test(r));
  return !roots.length || !!cacheGet_('videos:' + roots.join('+'));
}
/* EVERY ROW, kept a few minutes (settings.json videos.keepMinutes) so a page load does not walk Drive. */
function videosAll_(fresh) {
  /* HIS REELS (owner, 13 Dec): a second folder (config `reels_folder`, private) walked the same way, each file under it as if in a folder
     named `reels`, so the one type rule makes it a Reel (settings.json videos.types) and the one set rule decides who sees it. */
  const cfg = config(), root = S(cfg[VIDEOS_FOLDER_KEY] || '').trim(), reels = S(cfg[REELS_FOLDER_KEY] || '').trim();
  const roots = [[root, []], [reels, ['reels']]].filter(r => DRIVE_ID_RE.test(r[0]));
  if (!roots.length) return [];
  /* KEPT IN THE ONE CHUNKED CACHE (core.gs cachePut_): a few hundred films are more than one cache value holds (100 KB), and the old
     single put silently kept nothing, so every open walked the whole tree again. */
  const V = SHARED_SETTINGS.videos, key = 'videos:' + roots.map(r => r[0]).join('+');
  const kept = fresh ? null : cacheGet_(key); /* fresh: the keep-awake walks it before it lapses, so no sign-in walks Drive (live 25 Dec: video:fetch 3.7 s of a 12 s sign-in) */
  if (kept) { try { return JSON.parse(kept); } catch (err) { /* read again */ } }
  /* THE LAST WALK, KEPT LONGER, FOR THE SIGN-IN (live 25 Dec: a sign-in waited 9.7 s of its 15 s on video:fetch walking Drive, the short copy
     lapsed): the sign-in's own asks (doget.gs getAsks_ sets VIDEOS_LAST_OK_) take the last walk while keepWarm walks again; with none kept
     the sign-in carries no videos (VIDEOS_COLD_: that answer is not kept) and never walks Drive (live 25 Dec, run 51844149826: still 9.7 s). */
  const last = !fresh && VIDEOS_LAST_OK_ ? cacheGet_(key + ':last') : null;
  if (last) { try { return JSON.parse(last); } catch (err) { /* read again */ } }
  if (!fresh && VIDEOS_LAST_OK_) { VIDEOS_COLD_ = true; return []; }
  const rows = [].concat(...roots.map(([id, pre]) => videosDriveList_(id).map(e => ({ f: e.f, path: pre.concat(e.path) }))))
    .map(e => { const r = videoRowOf_(e.f, e.path, V); videoShareSync_(e.f, r); return r; });
  if (rows.length) { const j = JSON.stringify(rows); cachePut_(key, j, Math.max(1, Number(V.keepMinutes) || 1) * 60); cachePut_(key + ':last', j, CORE_.cacheS); }
  return rows;
}

/* INACTIVE FILMS (owner, 22 Dec: a film no topic uses is made inactive, not deleted; access-job-filmsInactive22Dec.gs made them): each a row
   of the Ledger tab videos_inactive (its Drive file id first); its file untouched; deleting the row brings it back. */
const VIDEOS_INACTIVE_TAB_ = 'videos_inactive';
/* THE INACTIVE FILE IDS, as the tab holds them (no tab, none). */
function videosInactive_() {
  try { const sh = tabSheet_(VIDEOS_INACTIVE_TAB_); if (!sh || sh.getLastRow() < 2) return new Set();
    return new Set(tabRows_(sh, 2, sh.getLastRow() - 1, 1).map(r => S(r[0]).trim()).filter(Boolean)); } catch (err) { return new Set(); }
}
/* THE ROWS THIS VIEWER MAY SEE (the one set rule, each row's own `see`); a guest none. */
function videosFor_(viewerRow, rows) {
  if (!viewerRow) return [];
  const v = taskViewer_(viewerRow), own = v.site ? v.id : videosOwner_(); /* the owner asking is himself, no second read */
  /* A FILE NOT SHARED IS THE OWNER'S (his Drive): made by him, so plain sharing sends it to him alone (owner, 9 Dec: no role sees more). */
  /* AN INACTIVE FILM IS NOT SENT (owner, 22 Dec: no topic uses it; access-job-filmsInactive22Dec.gs): kept, recoverable by its tab row. */
  const off = videosInactive_();
  return (rows || videosAll_()).filter(r => !off.has(S(r.file))).filter(r => taskMaySee_({ see: { who: r.see }, sheet: {} }, r.see === 'owner' ? Object.assign({ [colName_('madeBy')]: own }, r) : r, v));
}
function videosOwner_() {
  try { const r = siteHolderRow_(); return r ? pidOf_(r) : ''; } catch (err) { return ''; }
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
