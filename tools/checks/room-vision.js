/* @family. — tools/checks/room-vision.js THE ROOM BUILT FROM ONE'S OWN PHOTOS (owner, 27 Dec; backend/room-vision.gs). Run in the backend
   (tools/lib/backend-vm.js), the vision service stood in by a fake that answers canned JSON (nothing leaves this process): two photos of the
   same shelf are one shelf, two shelves in one photo are two, the same laptop in three photos is one laptop, more photos make a surface surer,
   and with enough photos a object only one saw is let go; with ANTHROPIC_KEY missing or PASTE_HERE it answers "Add ANTHROPIC_KEY in Script
   Properties." and fetches nothing; a Drive file outside the task-files folder is never sent. Made-up values only. Planted: every sighting a
   new shelf; no key check. because: owner+should.safe */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const shelf = (w, objs) => ({ kind: 'shelves', w, d: 35, top: 180, shelves: 4 });
const PHOTOS = [ /* the fake's canned answers: one shelf (sizes a little apart, as estimates are) with a laptop; then the same; then the same plus a desk */
  { surfaces: [shelf(80)], objects: [{ kind: 'laptop', w: 35, d: 25, h: 3, on: 0 }] },
  { surfaces: [shelf(84)], objects: [{ kind: 'laptop', w: 33, d: 24, h: 3, on: 0 }] },
  { surfaces: [shelf(78), { kind: 'desk', w: 120, d: 60, top: 75, shelves: 0 }], objects: [{ kind: 'laptop', w: 36, d: 25, h: 3, on: 0 }, { kind: 'box', w: 20, d: 20, h: 20, on: 1 }] }];
function back(src, props, folderOf) {
  const calls = [];
  const B = require('../lib/backend-vm.js').load({ at: true, src: src || {}, google: {
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in props ? props[k] : null) }) },
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) },
    UrlFetchApp: { fetchAll: reqs => reqs.map((r, i) => { calls.push(r); const j = JSON.parse(r.payload);
      if (!j.output_config || !j.output_config.format || j.messages[0].content[0].type !== 'image') return { getResponseCode: () => 400, getContentText: () => '{}' };
      return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(PHOTOS[i % PHOTOS.length]) }] }) }; }) },
    Utilities: { base64Encode: () => 'AAAA' },
    DriveApp: { getFileById: id => { const p = [{ getId: () => folderOf(id) }]; return { getParents: () => ({ hasNext: () => p.length > 0, next: () => p.shift() }), getBlob: () => ({ getContentType: () => 'image/jpeg', getBytes: () => [] }) }; } } } });
  B.$("quotaUse_ = () => {}; propFolder_ = () => ({ getId: () => 'FOLDER' });");
  return { B, calls };
}
function faults(p) {
  const out = [], src = p && p.src ? p.src() : null, me = { row: { person_id: 'P-K' }, id: 'P-K' };
  const M = back(src, {}, () => 'FOLDER').B.$('roomMerge_'), opts = { same: 0.3, keepFrom: 3 };
  const two = M([PHOTOS[0], PHOTOS[1]], opts);
  if (two.surfaces.length !== 1) out.push('two photos of the same shelf made ' + two.surfaces.length + ' shelves');
  if ((two.objects.filter(o => o.kind === 'laptop')[0] || {}).n !== 1) out.push('the same laptop in two photos is not one laptop: ' + JSON.stringify(two.objects));
  const side = M([{ surfaces: [shelf(80), shelf(80)], objects: [] }], opts);
  if (side.surfaces.length !== 2) out.push('two shelves in one photo were merged into ' + side.surfaces.length);
  const three = M(PHOTOS, opts), sh = three.surfaces.find(s => s.kind === 'shelves');
  if (!sh || sh.seen !== 3 || !(sh.sure > M([PHOTOS[0], { surfaces: [], objects: [] }], { same: 0.3, keepFrom: 9 }).surfaces[0].sure)) out.push('more photos agreeing do not make the shelf surer');
  if (three.surfaces.some(s => s.kind === 'desk')) out.push('with three photos, a desk only one saw was kept');
  if (sh && (sh.w !== 80)) out.push('the merged shelf is not the middle of the sightings (80): ' + sh.w);
  /* no key: a clear answer, nothing fetched */
  [null, 'PASTE_HERE'].forEach(val => { const props = val ? { ANTHROPIC_KEY: val } : {}, s = back(src, props, () => 'FOLDER'); let r;
    try { r = s.B.$('roomAnswer_')({ files: ['f'.repeat(20)], kinds: ['laptop'] }, me); } catch (e) { r = { threw: e.message }; }
    if (!r || r.error !== 'Add ANTHROPIC_KEY in Script Properties.' || s.calls.length) out.push('with ANTHROPIC_KEY ' + (val || 'missing') + ' it does not say to add it: ' + JSON.stringify(r)); });
  /* the whole mode with the fake service */
  const s = back(src, { ANTHROPIC_KEY: 'madeup' }, () => 'FOLDER'); let r;
  try { r = s.B.$('roomAnswer_')({ files: ['a'.repeat(20), 'b'.repeat(20), 'c'.repeat(20)], kinds: ['laptop'] }, me); } catch (e) { r = { threw: e.message }; }
  if (!r || !r.success || !r.room || r.room.photos !== 3 || s.calls.length !== 3) out.push('three photos with the key set did not build one room: ' + JSON.stringify(r));
  else if (s.calls.some(c => c.headers['x-api-key'] !== 'madeup')) out.push('the key was not sent in its header');
  const o = back(src, { ANTHROPIC_KEY: 'madeup' }, () => 'ELSEWHERE'); let q;
  try { q = o.B.$('roomAnswer_')({ files: ['a'.repeat(20)], kinds: [] }, me); } catch (e) { q = { threw: e.message }; }
  if (o.calls.length) out.push('a Drive file outside the task-files folder was sent');
  const rf = back(src, {}, () => 'FOLDER'); let g; try { g = rf.B.$('roomAnswer_')({ files: ['a'.repeat(20)] }, { row: null }); } catch (e) { g = {}; }
  if (!g || !g.error) out.push('a signed-out visitor can build a room');
  if (/sk-ant-[\w-]{10,}/.test(fs.readFileSync(path.join(ROOT, 'backend', 'room-vision.gs'), 'utf8'))) out.push('an Anthropic key is written in the code');
  return out;
}
const RV = () => fs.readFileSync(path.join(ROOT, 'backend', 'room-vision.gs'), 'utf8');
const BREAKS = [
  { what: 'every sighting a new shelf', src: () => ({ 'room-vision.gs': RV().replace('let ci = C.findIndex(c => c.photos.indexOf(pi) < 0 && rvSameSurface_(c, s, f));', 'let ci = -1;') }) },
  { what: 'no key check', src: () => ({ 'room-vision.gs': RV().replace('const k = rvKeys_(A); if (k.off)', 'const k = { got: { ANTHROPIC_KEY: \'\' } }; if (k.off)') }) }];
module.exports = { fail: 'the room from photos counts one object seen twice as two, or runs without its key', pass: 'the room from photos merges what several photos saw, and waits for ANTHROPIC_KEY',
  run: (t, tr, p) => faults(p), breaks: BREAKS };
if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('room-vision: ' + x));
  const missed = BREAKS.filter(b => !faults(b).length); missed.forEach(b => console.error('room-vision: planted break not caught: ' + b.what));
  console.log('room-vision: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0);
}
