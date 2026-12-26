/* @family. — tools/checks/guest-no-hidden.js NOTHING ON A GUEST'S PAGE CARRIES MORE THAN ITS CARD SHOWS (live, 26 Dec: a person's card said
   "Halex" while its hidden key said the full name; owner: a guest is told a first name only). On the guest's made-up page (tools/lib/
   site-browser.js), a person whose record also holds a surname is drawn on the Person screen, and no part of the page (attributes, keys,
   ids, titles, aria) holds that surname: cards are keyed by personId (js/shell.js pickKey_); and the backend tells a guest a first name only
   (backend/get-people.gs personPublic_). Planted: a card keyed by its full name. because: should.private */
'use strict';
const KEY = '(x.id || x.person_id || x.personId ||';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Person', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 6000, js: plant ? t => t.replace(KEY, '(x.full_name || x.id || x.person_id || x.personId ||') : undefined });
  try { return await pg.evaluate(() => { DETAIL_PAINT_++; const all = stuffTasksBuild_().filter(x => !!cardNameRule_(x) && x.personId);
      all.forEach(x => { x.last_name = 'Quuxleyfield'; x.full_name = (x.first_name || x.title) + ' Quuxleyfield'; });
      const html = all.map(x => card_(x)).join(''); return { n: all.length, leak: (html.match(/Quuxleyfield/g) || []).length }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'name' }])[plant ? 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.n) out.push('no person card on a guest\'s Person screen to check');
  if (g.leak) out.push('a guest\'s page carries a surname its card does not show (' + g.leak + ' time(s))');
  const B = require('fs').readFileSync(require('path').join(__dirname, '../../backend/get-people.gs'), 'utf8');
  if (!/title: guest \? kidFirst_\(r\)/.test(B) || !/personPublic_\(r, true\)/.test(B)) out.push('the backend tells a guest more than a first name (backend/get-people.gs personPublic_)');
  return out;
}
module.exports = { fail: 'a guest\'s page carries a fact its card does not show', pass: 'a guest\'s page carries nothing beyond what its cards show',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'a card keyed by its full name', p: 'name' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
