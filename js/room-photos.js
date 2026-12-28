// @lazy (loaded when a room organiser card is first drawn: tools/files-order.js, js/shell.js lazyJs_)
/* THE ROOM ORGANISER'S OWN PHOTOS (owner, 27 Dec; NO AI, owner 28 Dec). Each photo taken on the room card is made small (the long side
   ROOM_PHOTO_.side px, a JPEG), kept by the file door like any task file, and its id remembered in one's own Docket cell (`roomPhotos`), so
   photos from any visit add up. Nothing reads them: no photo is sent to any service to be looked at, and recognising objects from photos is
   not built (the card says so). tools/checks/no-ai.js */
const ROOM_PHOTO_ = SHARED_SETTINGS.roomPhotos.photo; /* settings.json roomPhotos.photo: the long side and JPEG quality */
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
/* HOW MANY PHOTOS ARE KEPT, said past a repaint (the card is drawn again after each save; js/view.js roomTask_ reads it) */
let ROOM_BUILT_ = '';
const roomBuilt_ = (f, t) => { ROOM_BUILT_ = t || ''; document.querySelectorAll('.room-built').forEach(o => { o.hidden = !ROOM_BUILT_; o.textContent = ROOM_BUILT_; }); };
