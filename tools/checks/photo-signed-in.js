/* @family. — tools/checks/photo-signed-in.js A SIGNED-IN PAGE SHOWS A PHOTO THROUGH THE BACKEND, NEVER BY DRIVE'S ADDRESS (owner, 26 Dec:
   private unless shared; Drive's own address sent a phone to a Google sign-in). On the made-up page signed in as a family (tools/lib/site-
   browser.js), every person and place given a Drive photo, the Person screen's cards draw no Drive address, ask backend/photo-drive.gs
   (`photo:fetch`) for each photo, and draw the picture it sends. The backend (run on stand-ins) sends a photo only to a signed-in viewer whose
   own payload holds it on a card, and to no one else, without touching Drive. Planted: the page drawing Drive's address again; the backend
   sending any photo asked. because: should.private */
'use strict';
const ID = '1AbCdEfGhIjKlMnOpQrStUvWxYz012345', FILE = id => 'https://' + 'drive.google.com/file/d/' + id + '/view'; /* the same made-up file id and picture inside the page (its function is sent as text) */
const PLANTS = { drive: t => t.replace('return PHOTO_KEPT_[id]; };', 'return t; };') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'family', at: '#type=Person', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 6000, js: PLANTS[plant] });
  try { return await pg.evaluate(async () => { const ID = '1AbCdEfGhIjKlMnOpQrStUvWxYz012345', PIC = 'data:image/png;base64,iVBORw0KGgo=', U = 'https://' + 'drive.google.com/file/d/' + ID + '/view', asked = [];
      const was = api; api = b => { if (b && b.what === 'photo') { asked.push(b); return Promise.resolve({ success: true, src: PIC }); } return was(b); }; // eslint-disable-line no-global-assign
      DETAIL_PAINT_++; const all = stuffTasksBuild_().filter(x => !!cardNameRule_(x) && [].concat(cardRule_(x).photo || []).length);
      all.forEach(x => { x.image = U; x.photos = U; x.photo = U; });
      const first = all.map(x => card_(x)).join(''); await new Promise(r => setTimeout(r, 300));
      const then = all.map(x => card_(x)).join('');
      return { n: all.length, html: first + then, asked: asked.map(b => b.file), drawn: then.indexOf(PIC) !== -1 }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
/* THE BACKEND ON STAND-INS: a viewer's payload (doGet) holds one photo on a card; that one is sent, any other, a guest's or a token-less ask refused. */
function backend(read, plant) {
  const vm = require('vm'), out = [], touched = [];
  let gs = read('backend/photo-drive.gs'); if (plant === 'any') gs = gs.replace('|| !photoSeen_(body, id)', '');
  const pay = { P1: { familyFor: 'P1', tutors: [{ title: 'Made-up', image: FILE(ID) }] }, G: { familyFor: '', tutors: [{ image: FILE(ID) }] } };
  const C = { PAYLOAD_TTL: 1, CORE_: { cacheChunk: 90000 }, S: v => (v == null ? '' : String(v)), jsonTry_: f => f(), Utilities: { base64Encode: () => 'AQ==' },
    doGet: e => ({ getContent: () => JSON.stringify(pay[e.parameter.person] || { error: 'no' }) }),
    CacheService: { getScriptCache: () => ({ get: () => null, put: () => {} }) }, rowCache_: () => ({ get: () => null, put: () => {} }),
    DriveApp: { getFileById: id => { touched.push(id); return { getThumbnail: () => ({ getContentType: () => 'image/png', getBytes: () => [1] }) }; } } };
  vm.createContext(C); vm.runInContext(gs + '\nthis.postPhoto_ = postPhoto_;', C);
  const ok = C.postPhoto_({ personId: 'P1', token: 't', file: ID });
  if (!ok || !ok.success || !String(ok.src || '').startsWith('data:image/')) out.push('a signed-in viewer is not sent a photo on their own card: ' + JSON.stringify(ok));
  touched.length = 0;
  [{ personId: 'P1', token: 't', file: 'ZzOtherFileId0123456' }, { personId: 'G', token: 't', file: ID }, { personId: 'P1', file: ID }, { file: ID }].forEach(b => {
    const r = C.postPhoto_(b); if (!r || r.success || r.src) out.push('the backend sent a photo it should not have (' + JSON.stringify(b) + ')'); });
  if (touched.length) out.push('the backend opened a Drive file for a viewer who may not see it');
  return out;
}
function faults(read, plant) {
  const out0 = backend(read, plant); if (out0.length || plant === 'any') return out0;
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'drive' }])[plant === 'drive' ? 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.n) out.push('no person or place card with a photo to check');
  const drive = (g.html || '').match(require('./guest-no-photo.js').DRIVE_RE) || [];
  if (drive.length) out.push(drive.length + ' Drive photo address(es) drawn on a signed-in page');
  if (!g.asked.length || g.asked.some(f => f !== ID)) out.push('the page did not ask the backend for the photo (' + g.asked.join() + ')');
  if (!g.drawn) out.push('the picture the backend sent is not drawn on the card');
  return out;
}
module.exports = { fail: 'a signed-in page shows a photo by Drive\'s address, or the backend sends a photo to who may not see it',
  pass: 'a signed-in page shows each photo the backend sends, only to who may see its card',
  run: (read, tr, p) => faults(read, p && p.p), breaks: [{ what: 'the page drawing Drive\'s address again', p: 'drive' }, { what: 'the backend sending any photo asked', p: 'any' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
