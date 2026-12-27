// @lazy (loaded when a room organiser card is first drawn: tools/files-order.js, js/shell.js lazyJs_)
/* THE ROOM ORGANISER FROM ONE'S OWN PHOTOS (owner, 27 Dec: "the more pictures I take, the more accurate"). Each photo taken on the room card
   is made small enough for the vision service (the long side ROOM_PHOTO_.side px, a JPEG), kept by the file door like any task file, and its
   id remembered in one's own Docket cell (`roomPhotos`), so photos from any visit add up. The camera-to-house tag sends every remembered photo
   to backend/room-vision.gs (mode `room`), which looks at each and merges them into one room; the merged room becomes one's own room, the
   same plain numbers the add tags change (js/view.js roomText_, the Docket cell `room`), and the organiser arranges and draws it. No words
   typed: the example room's own names number each shelf and surface, its own kinds name each object, anything else a box.
   tools/checks/room-vision.js */
const ROOM_PHOTO_ = SHARED_SETTINGS.roomVision.photo; /* settings.json roomVision.photo: the long side, JPEG quality, the most of a kind */
let ROOM_PHOTO_IDS_ = null;
const roomPhotoIds_ = () => { if (ROOM_PHOTO_IDS_ == null) { const D = KIND_ANSWER_['docket:fetch'] || {}, c = (USER && D.todo && cellOf_(D.todo)) || {}; ROOM_PHOTO_IDS_ = Array.isArray(c.roomPhotos) ? c.roomPhotos.slice() : []; } return ROOM_PHOTO_IDS_; };
/* one photo as a small JPEG's base64, or as it was when it cannot be drawn */
const roomShrink_ = (file, side) => new Promise(ok => { /* side: the long side in px (the LEGO check keeps its own, js/lego-check.js K.maxSide) */ const rd = new FileReader(); rd.onload = () => { const src = String(rd.result), img = new Image();
  img.onload = () => { const k = Math.min(1, (side || ROOM_PHOTO_.side) / Math.max(img.width || 1, img.height || 1)), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); const g = c.getContext && c.getContext('2d');
    if (!g) return ok(src.split(',')[1] || ''); g.drawImage(img, 0, 0, c.width, c.height); ok((c.toDataURL('image/jpeg', ROOM_PHOTO_.jpeg).split(',')[1]) || ''); };
  img.onerror = () => ok(src.split(',')[1] || ''); img.src = src; }; rd.readAsDataURL(file); });
function roomPhotosTaken_(f, fs) {
  const at = f.querySelector('.photo-at'); let n = 0;
  if (!USER || !switchOn_('taskCreate')) return roomBuilt_(f, sayRaw_({ w: 'err-sign-in-first' }));
  return fs.reduce((p, file) => p.then(() => roomShrink_(file)).then(data => { n += 1; if (at) { at.hidden = false; at.textContent = sayRaw_({ w: 'photo-n-of', vars: { n, m: fs.length } }); }
    return asked_(() => api({ action: 'task', door: 'save', what: 'file', personId: USER.personId || '', task: '', name: String(file.name || 'photo').replace(/\.[^.]*$/, '') + '.jpg', mime: 'image/jpeg', data }))
      .then(d => { if (d && d.file && roomPhotoIds_().indexOf(d.file) < 0) roomPhotoIds_().push(d.file); }, () => {}); }), Promise.resolve())
    .then(() => { const ids = roomPhotoIds_().slice(); docketCellSave_(c => { c.roomPhotos = ids; return c; }); roomBuilt_(f, '\u{1F4F7} ' + ids.length); });
}
/* WHAT THE LAST BUILD SAID, kept past a repaint (the card is drawn again after each save; js/view.js roomTask_ reads it) */
let ROOM_BUILT_ = '';
const roomBuilt_ = (f, t) => { ROOM_BUILT_ = t || ''; document.querySelectorAll('.room-built').forEach(o => { o.hidden = !ROOM_BUILT_; o.textContent = ROOM_BUILT_; }); };
/* THE MERGED ROOM AS ONE'S OWN ROOM'S NUMBERS (pure): shelves as sets of shelves named as the example's first set, numbered; a desk and a floor
   patch as the example's own surface of that kind; each object as the example's object of its kind at the measured size, as many as were seen
   (at most ROOM_PHOTO_.most), anything else a box. */
function roomFromSeen_(M, R) {
  const D = R.defaults || {}, U = (R.units || [])[0] || { name: '' }, top = (R.surfaces || []).find(s => s.top > 0) || (R.surfaces || [])[0] || { name: '' }, low = (R.surfaces || []).find(s => !s.top) || top;
  const kgs = Object.keys(R.kg || {}), uses = Object.keys(R.uses || {}), r = { units: [], surfaces: [], objects: [] };
  (M.surfaces || []).forEach(s => {
    if (s.kind === 'shelves') { const n = Math.max(1, Math.min(MEASURE_.roomShelvesMax, s.shelves || 1)), base = D.base || 0, h = Math.max(s.top, base + n * (R.minGap || 1));
      r.units.push({ name: U.name + ' ' + (r.units.length + 1), base, height: h, shelves: Array.from({ length: n }, () => ({ w: s.w, d: s.d, gap: (h - base) / n, adjustable: true, maxKg: D.shelfKg })) }); }
    else { const E = s.kind === 'desk' ? top : low; r.surfaces.push({ name: E.name + ' ' + (r.surfaces.length + 1), w: s.w, d: s.d, top: s.kind === 'desk' ? s.top : 0, gap: D.clear, maxKg: D.surfaceKg }); } });
  (M.objects || []).forEach(o => { const E = (R.objects || []).find(x => x.name.toLowerCase() === o.kind);
    for (let i = 0; i < Math.min(ROOM_PHOTO_.most, o.n || 1); i++) r.objects.push({ name: E ? E.name : 'box', w: o.w, d: o.d, h: o.h, weight: E ? E.weight : kgs[Math.floor(kgs.length / 2)], use: E ? E.use : uses[uses.length - 1], group: E ? E.group : 'box', on: null }); });
  return r;
}
document.addEventListener('click', e => { const b = e.target && e.target.closest && e.target.closest('[data-room-photos]'); if (!b) return; e.preventDefault();
  const f = b.closest('form'); if (!USER) return roomBuilt_(f, sayRaw_({ w: 'err-sign-in-first' }));
  const ids = roomPhotoIds_().slice(); if (!ids.length) { const p = f.querySelector('.task-photos'); if (p) p.click(); return; } /* no photos yet: the camera */
  roomBuilt_(f, '\u{1F4F7} ' + ids.length + ' \u2026'); b.disabled = true;
  roomRoom_().then(R => asked_(() => api({ action: 'task', mode: 'room', files: ids, kinds: (R.objects || []).map(o => o.name) })).then(d => {
    b.disabled = false;
    if (!d || !d.success || !d.room) return roomBuilt_(f, (d && d.error) || sayRaw_({ w: 'not-saved' }));
    roomBuilt_(f, '\u{1F4F7} ' + d.room.photos + ' \u2192 \u{1F3E0}'); ROOM_SEL_ = null; roomSet_(f, roomText_(roomFromSeen_(d.room, R)));
  }, () => { b.disabled = false; roomBuilt_(f, sayRaw_({ w: 'not-saved' })); })); });
