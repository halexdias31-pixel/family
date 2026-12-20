/* @family. — tools/checks/videos.js VIDEO TASKS (owner, 7 Dec): a video in the Drive folder is an item like any task (kinds.json `video`,
   backend/videos-drive.gs). Proven: (1) its fields are derived from the file (title and year from the name, a tall picture a Reel, a long one a
   Movie, a folder named for a type that type, a file under `shared` seen by anyone signed in and every other by the owner alone); (2) the one set
   rule sends a non-shared video to the owner only, never to another account, and a guest nothing; (3) on a made-up child's page (jsdom,
   tools/lib/site-browser.js) a video draws through the one card_ with its player and its answer pill, the Finder narrows Task › Video to Reel, and
   Submit with 1 marks it done. Planted: the type rule turned round, the set rule skipped, the player dropped from the card, Submit not saving, the reels folder (owner, 13 Dec) not typed Reel. because: should.private+should.once */
'use strict';
/* a list detail's values, the one reader both sides run (js/shared-cells.js listOf_) */
const listOf_ = () => { const c = require('vm').createContext({}); require('vm').runInContext(require('fs').readFileSync(require('path').join(__dirname, '../../js/shared-cells.js'), 'utf8') + ';this.listOf_ = listOf_;', c); return c.listOf_; };
const vm = require('vm');
const REEL = { id: 'video-r1', kind: 'task', activity: 'video', title: 'Sunset walk', videoType: 'Reel', videoYear: '2024', videoCategory: 'Reels', length: 1, see: 'signedIn', play: 'https://drive.google.com/file/d/r1abcdefghij/preview' };
const MOVIE = { id: 'video-m1', kind: 'task', activity: 'video', title: 'Home movie', videoType: 'Movie', videoYear: '2019', videoCategory: 'shared', length: 52, see: 'signedIn', play: 'https://drive.google.com/file/d/m1abcdefghij/preview' };
const PLANTS = {
  tall: t => t.replace("w && h > w ? 'Reel'", "w && h < w ? 'Reel'"),
  leak: t => t.replace('.filter(r => taskMaySee_(', '.filter(r => true || taskMaySee_('),
  noplay: t => t.replace('const play = [].concat(C.play || [])', 'const play = [].concat([])'),
  nosubmit: t => t.replace("if (TASK_RIGHT_(v) ? !done : done && !v) {", 'if (false) {'),
  noreels: t => t.replace("[reels, ['reels']]", "[reels, []]"),
};
/* THE BACKEND'S OWN CODE, in a box: videos-drive.gs and the one set rule (items.gs taskMaySee_). */
function backend(read, plant) {
  const out = [], P = PLANTS[plant] || (t => t), items = read('backend/items.gs');
  const { SEE_CONSTS, SEE_FNS } = require('./per-task.js');
  const rule = SEE_CONSTS.map(n => (items.match(new RegExp('^const ' + n + ' = .*$', 'm')) || [''])[0]).join('\n') + '\n' +
    SEE_FNS.map(n => (items.match(new RegExp('^function ' + n + '\\([\\s\\S]*?\\n\\}', 'm')) || [''])[0]).join('\n');
  const people = [{ person_id: 'P000', owner: true }, { person_id: 'P001' }, { person_id: 'P-E1' }];
  const box = { listOf_: listOf_(), S: x => (x == null ? '' : String(x)), norm: x => String(x == null ? '' : x).trim().toLowerCase(), colName_: require('../lib/names.js').colName,
    readKind_: () => ({ rows: people }), holdsSite_: r => !!r && !!r.owner, pidOf_: r => (r && r.person_id) || '',
    taskViewer_: row => ({ row, id: row.person_id, admin: !!row.admin, site: !!row.owner }) };
  try { vm.runInNewContext(rule + '\n' + P(read('backend/videos-drive.gs')) + '\n' + require('../lib/url-fetch-src.js')(read) + '\nthis.row = videoRowOf_; this.for_ = videosFor_;', box); } catch (e) { return ['backend/videos-drive.gs does not load: ' + e.message]; }
  const V = JSON.parse(read('data/settings/settings.json')).videos;
  const a = box.row({ id: 'AAAAAAAAAA1', name: 'Sunset_walk (2024).mp4', videoMediaMetadata: { width: 1080, height: 1920, durationMillis: 45000 } }, ['shared'], V);
  const b = box.row({ id: 'BBBBBBBBBB2', name: 'Some.Film.1999.mkv', videoMediaMetadata: { width: 1920, height: 1080, durationMillis: 7.2e6 } }, [], V);
  const c = box.row({ id: 'CCCCCCCCCC3', name: 'clip.mov', videoMediaMetadata: { width: 1920, height: 1080, durationMillis: 3e5 } }, ['shared', 'Reels'], V);
  const want = (r, f, v) => { if (r[f] !== v) out.push('a video\'s ' + f + ' is "' + r[f] + '", not "' + v + '" (' + JSON.stringify(r).slice(0, 160) + ')'); };
  want(a, 'title', 'Sunset walk'); want(a, 'videoYear', '2024'); want(a, 'videoType', 'Reel'); want(a, 'see', 'signedIn'); want(a, 'kind', 'task'); want(a, 'activity', 'video');
  want(b, 'videoType', 'Movie'); want(b, 'category', 'film'); want(b, 'videoYear', '1999'); want(b, 'see', 'owner');
  /* AN EPISODE (owner, 13 Dec): "3.1" in a show's folder is Season 3, Episode 1, said in words; a film's year is never an episode. */
  const e = box.row({ id: 'EEEEEEEEEE4', name: '3.1.mkv', videoMediaMetadata: { width: 1920, height: 1080, durationMillis: 2.8e6 } }, ['Shows', 'A Show'], V);
  const s2 = box.row({ id: 'FFFFFFFFFF5', name: '2.1.mkv', videoMediaMetadata: {} }, ['Shows', 'B Show', 's2'], V), s3 = box.row({ id: 'GGGGGGGGGG6', name: 'E04.mp4', videoMediaMetadata: {} }, ['B Show', 'Season 3'], V);
  want(s2, 'videoCategory', 'B Show'); want(s2, 'show', 'B Show'); want(s2, 'season', 2); want(s3, 'title', 'Season 3 \u00b7 Episode 4'); want(s3, 'videoCategory', 'B Show');
  want(e, 'title', 'Season 3 \u00b7 Episode 1'); want(e, 'season', 3); want(e, 'episode', 1); want(e, 'show', 'A Show'); want(e, 'videoType', 'Other'); want(b, 'season', '');
  if (!/\/view$/.test(a.play)) out.push('a video plays in a frame (' + a.play + '), which an iPhone will not play: it opens Drive\'s own page');
  want(c, 'videoType', 'Reel'); want(c, 'videoCategory', 'Reels'); want(a, 'videoCategory', 'shared');
  const rows = [a, b, c], ids = rs => rs.map(r => r.id).sort().join();
  if (ids(box.for_(null, rows))) out.push('a guest is sent videos: ' + ids(box.for_(null, rows)));
  const other = box.for_({ person_id: 'P-E1' }, rows), admin = box.for_({ person_id: 'P001', admin: true }, rows), owner = box.for_({ person_id: 'P000', admin: true, owner: true }, rows);
  if (other.some(r => r.see !== 'signedIn')) out.push('a video not shared reaches another account: ' + ids(other));
  if (admin.some(r => r.see !== 'signedIn')) out.push('a video not shared reaches an admin who is not the owner: ' + ids(admin));
  if (ids(other) !== ids([a, c])) out.push('a signed-in account is not sent the shared videos: ' + ids(other));
  if (ids(owner) !== ids(rows)) out.push('the owner is not sent every video: ' + ids(owner));
  return out.concat(nested(rule, P(read('backend/videos-drive.gs')) + '\n' + require('../lib/url-fetch-src.js')(read), V));
}
/* A FILM SEVERAL FOLDERS DEEP IS LISTED (owner, 9 Dec: his films sit inside category folders, a few levels down): a made-up Drive of three
   categories, one film four folders under the root and enough films that the list is more than one cache value, walked by the real
   videosDriveList_ and videosAll_ against a fake Drive; the film is listed, typed Movie by its folder, owner-only, kept, and sent to the owner. */
function nested(rule, src, V) {
  const out = [], tree = { root: [['f', 'A1', 'Notflix adults'], ['f', 'K1', 'Notflix kids'], ['f', 'D1', 'documentaries']],
    A1: [['f', 'A2', 'Films']], A2: [['f', 'A3', 'Drama']], A3: [['f', 'A4', 'Old']], A4: [['v', 'DEEPFILM01', 'Deep.Film.1987.mkv']], K1: [], D1: [], REELROOT: [['v', 'WIDECLIP01', 'Beach day.mp4']] };
  for (let i = 0; i < 600; i++) tree.D1.push(['v', 'DOC' + String(i).padStart(8, '0'), 'A rather long documentary title number ' + i + ' (2001).mp4']);
  const kept = {}, people = [{ person_id: 'P000', owner: true }, { person_id: 'P-E1' }];
  const box = { listOf_: listOf_(), S: x => (x == null ? '' : String(x)), norm: x => String(x == null ? '' : x).trim().toLowerCase(), colName_: require('../lib/names.js').colName,
    readKind_: () => ({ rows: people }), holdsSite_: r => !!r && !!r.owner, pidOf_: r => (r && r.person_id) || '', Logger: { log: () => {} },
    taskViewer_: row => ({ row, id: row.person_id, admin: !!row.owner, site: !!row.owner }), LIB_DRIVE_WALK_FOLDERS: 20, DRIVE_FILES_API: 'https://drive/files',
    DRIVE_ID_RE: /^[A-Za-z0-9_-]{4,}$/, config: () => ({ videos_folder: 'root', reels_folder: 'REELROOT' }), VIDEOS_FOLDER_KEY: 'videos_folder', REELS_FOLDER_KEY: 'reels_folder', SHARED_SETTINGS: { videos: V },
    ScriptApp: { getOAuthToken: () => 't' }, cacheGet_: k => kept[k] || '', cachePut_: (k, b) => { kept[k] = b; },
    CacheService: { getScriptCache: () => ({ get: () => null, put: (k, b) => { if (b.length > 100000) throw new Error('Argument too large'); } }) },
    UrlFetchApp: { fetch: u => { const id = (decodeURIComponent(u).match(/'([^']+)' in parents/) || [])[1];
      const files = (tree[id] || []).map(([t, fid, name]) => (t === 'f' ? { id: fid, name, mimeType: 'application/vnd.google-apps.folder' } : { id: fid, name, mimeType: 'video/x-matroska', permissions: [] }));
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ files }) }; } } };
  try { require('vm').runInNewContext(rule + '\n' + src + '\nthis.all = videosAll_; this.for_ = videosFor_;', box); } catch (e) { return ['backend/videos-drive.gs does not load: ' + e.message]; }
  const rows = box.all(), deep = rows.find(r => r.id === 'video-DEEPFILM01');
  if (!deep) return ['a film four folders under the root is not listed (' + rows.length + ' videos listed)'];
  if (deep.videoType !== 'Movie' || deep.see !== 'owner' || deep.videoCategory !== 'Old') out.push('the deep film is not an owner-only Movie in its own folder: ' + JSON.stringify(deep));
  /* HIS REELS (owner, 13 Dec): a video under the reels folder is a Reel task, even one wider than tall, seen by the owner alone. */
  const reel = rows.find(r => r.id === 'video-WIDECLIP01');
  if (!reel) out.push('a video in the reels folder is not listed'); else if (reel.videoType !== 'Reel' || reel.category !== 'reel' || reel.see !== 'owner') out.push('a video in the reels folder is not an owner-only Reel: ' + JSON.stringify(reel));
  if (!Object.keys(kept).length) out.push('a list of ' + rows.length + ' videos is not kept between opens, so every open walks Drive again');
  if (!box.for_(people[0]).some(r => r.id === 'video-DEEPFILM01')) out.push('the owner is not sent his deep film');
  if (box.for_(people[1]).some(r => r.id === 'video-DEEPFILM01')) out.push('another account is sent the owner\'s film');
  return out;
}
async function page(plant) {
  const SB = require('../lib/site-browser.js'), js = PLANTS[plant] ? PLANTS[plant] : undefined;
  const pg = await SB.open({ as: 'child', at: '#type=Task&category=Videos&videoType=Reel', js, answer: q => ((/^(item|task)$/.test(q.action) && q.item + ':' + q.door === 'video:fetch') ? { success: true, videos: [REEL, MOVIE] } : null),
    ready: () => !!document.querySelector('#s-stuff') && typeof ASKS_ === 'object' && !!ASKS_.rows.video, timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const xs = stuffTasksBuild_().filter(x => libAct_(x) === 'video' && /^video-/.test(x.id)), x = xs.find(y => y.id === 'video-r1');
    const html = x ? card_(x, null, false, xs, [x]) /* alone: on a list the pill shows only when due today (owner, 13 Dec card spec) */ : '', cards = [...document.querySelectorAll('#s-stuff article.card')].map(c => c.textContent);
    const k = x && learnKeyOf_(x), box = [...document.querySelectorAll('#s-stuff input[data-task]')].find(b => b.dataset.k === k);
    if (box) { box.value = 'done'; learnSubmit_(box); }
    const y = stuffTasksBuild_().find(z => z.id === 'video-r1');
    return { n: xs.length, html, cards, k, box: !!box, done: !!(k && LEARN.tried[k]), got: y ? learnDone_(y, k) : 0 };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'noplay', 'nosubmit'];
function faults(read, plant) {
  if (plant === 'tall' || plant === 'leak') return backend(read, plant);
  const out = plant ? [] : backend(read, '');
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return out.concat('the page did not open: ' + ((g && g.error) || ''));
  if (g.n !== 2) out.push('the child\'s page holds ' + g.n + ' videos, not the 2 the backend sent');
  if (!require('../lib/patterns.js').CARD_START.test(g.html) || !/<a class="play"[^>]*href="https:\/\/drive\.google\.com\/file\/d\/r1abcdefghij\/view"/.test(g.html)) out.push('a video does not draw through the one card_ with its player: ' + g.html.slice(0, 200));
  if (!/data-task="1"/.test(g.html)) out.push('a video\'s card has no answer pill');
  if (g.cards.length !== 1 || !/Sunset walk/.test(g.cards[0] || '')) out.push('the Finder at Task › Video › Reel does not narrow to the one reel: ' + JSON.stringify(g.cards.map(c => c.slice(0, 60))));
  if (!g.box || !g.done || !(g.got >= 1)) out.push('Submit with 1 does not mark a video done (box ' + g.box + ', saved ' + g.done + ', done ' + g.got + ')');
  return out;
}
module.exports = {
  REEL,
  fail: 'a video is not an item like any task',
  pass: 'a video\'s fields are derived, a non-shared one reaches the owner alone, it draws through card_ with its player, the Finder narrows to reels, and Submit done marks it done',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the type rule turned round', p: 'tall' }, { what: 'the set rule skipped', p: 'leak' }, { what: 'the player dropped from the card', p: 'noplay' }, { what: 'Submit not saving', p: 'nosubmit' }, { what: 'the reels folder not typed Reel', p: 'noreels' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('videos: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('videos: a planted break was not caught');
  console.log('videos: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
