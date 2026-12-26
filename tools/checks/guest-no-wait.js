/* @family. — tools/checks/guest-no-wait.js A GUEST'S LIBRARY NEVER WAITS ON THE BACKEND (owner, 13 Dec: a guest at Questions › Maths waited 7 s
   on the backend's cold start, the library hidden meanwhile because no permissions row yet opened it to anyone). On a made-up page (jsdom,
   tools/lib/site-browser.js) with the backend never answering, a guest at Questions › Maths is offered the library's own choices (its
   question sets' makers, under KS4: since 25 Dec its info cards sit under Questions too, so key stage is asked first) from the site's static files alone. Planted: the permissions put in hand only with the payload. because: should.now */
'use strict';
const PLANT = t => t.replace("keep_('permissions', permsOf_(p));", "void 0;");
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', stall: true, at: '#type=Task&category=Answer&subject=Maths&keyStage=KS4', js: plant ? PLANT : undefined, ready: false, settle: 4000, timeout: 120000 });
  const r = await pg.evaluate(() => ({ text: document.getElementById('s-stuff').innerText.replace(/\s+/g, ' ').slice(0, 200), hash: location.hash, payload: !!window.PAYLOAD_IN }));
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'late'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function faults(plant) {
  const g = got(plant); if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (g.payload) return ['the backend answered, so nothing was proven (it must be stalled)'];
  if (!/subject=Maths/.test(g.hash)) return ['the address lost Questions › Maths: the library was not in hand, so the door stepped back: ' + g.hash];
  return /@family/.test(g.text) ? [] : ['with the backend not answering, a guest at Questions › Maths is not offered the library\'s choices: ' + g.text];
}
module.exports = { fail: 'a guest\'s library waits on the backend', pass: 'a guest at Questions › Maths is offered the library\'s choices with the backend not answering',
  run: (read, tracked, plant) => faults(plant && plant.p), breaks: [{ what: 'the permissions only with the payload', p: 'late' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('guest-no-wait: ' + x)); console.log('guest-no-wait: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
