/* @family. — tools/checks/guest-no-photo.js A GUEST'S PAGE NEVER ASKS FOR A PERSON'S OR A PLACE'S PHOTO (live walk, 26 Dec: venue photos at
   #type=Person asked Drive, which sent a guest to a Google sign-in; owner: private unless shared). On the guest's made-up page (tools/lib/
   site-browser.js), every person and place given a Drive photo, the Person screen's cards draw no image from Drive (js/shell.js card_ `face`),
   and the backend sends a guest no place photo (backend/get-people.gs). Planted: the guest's guard taken out. because: should.private */
'use strict';
const DRIVE_RE = /(?:drive|docs)\.google\.com|googleusercontent/g; /* any address of Google's that asks a sign-in (also tools/checks/photo-signed-in.js) */
const GUARD = "(typeof USER === 'undefined' || USER) && /^https:", KEPT = "if (!id || !USER || !USER.token) return '';"; /* both guards: the address's and the backend ask's (js/shell.js photoKept_) */
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Person', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 6000, js: plant ? t => t.replace(GUARD, '/^https:').replace(KEPT, 'if (!id) return t;') : undefined });
  try { return await pg.evaluate(async () => { const U = 'https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWxYz012345/view';
      DETAIL_PAINT_++; const all = stuffTasksBuild_().filter(x => !!cardNameRule_(x) && [].concat(cardRule_(x).photo || []).length); /* the records drawn with a photo */
      all.forEach(x => { x.image = U; x.photos = U; x.photo = U; });
      const html = all.map(x => card_(x)).join(''); return { n: all.length, html }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'open' }])[plant ? 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.n) out.push('no person or place card with a photo to check');
  const drive = ((g.html || '').match(DRIVE_RE) || []).length;
  if (drive) out.push(drive + ' Drive photo address(es) drawn on a guest\'s cards');
  const B = require('fs').readFileSync(require('path').join(__dirname, '../../backend/get-people.gs'), 'utf8');
  if (!/image: meAsked \? S\(r\.photo\) : ''/.test(B)) out.push('the backend sends a guest a place\'s photo (backend/get-people.gs venues `image`)');
  return out;
}
module.exports = { DRIVE_RE, fail: 'a guest\'s page asks for a person\'s or place\'s photo', pass: 'a guest\'s page asks for no person\'s or place\'s photo',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'the guest\'s guard taken out', p: 'open' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
