/* @family. — tools/checks/guest-no-hidden.js NOTHING ON A GUEST'S PAGE CARRIES MORE THAN ITS CARD SHOWS (live, 26 Dec: a person's card said
   "Halex" while its hidden key said the full name; owner: a guest is told a first name only). On the guest's made-up page, every screen from home two steps deep (tools/lib/
   site-browser.js), a person whose record also holds a surname is drawn on the Person screen, and no part of the page (attributes, keys,
   ids, titles, aria) holds that surname: cards are keyed by personId (js/shell.js pickKey_); and the backend tells a guest a first name only
   (backend/get-people.gs personPublic_). Planted: a card keyed by its full name. because: should.private */
'use strict';
const KEY = '(x.id || x.person_id || x.personId ||';
/* every guest screen the Finder offers from home, two steps deep (the path walk's ground), each painted after every person's record is given a surname */
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '', ready: () => window.PAYLOAD_IN === true, timeout: 90000, settle: 6000, js: plant ? t => t.replace(KEY, '(x.full_name || x.id || x.person_id || x.personId ||') : undefined });
  try { return await pg.evaluate(async () => { const wait = ms => new Promise(r => setTimeout(r, ms)), SUR = 'Quuxleyfield';
      const mark = () => { DETAIL_PAINT_++; stuffTasksBuild_().filter(x => x.personId || x.person_id || x.kind === kindSay_({ kind: 'person' }) || x.kind === 'person').forEach(x => { x.last_name = SUR; x.full_name = (x.first_name || x.title || 'A') + ' ' + SUR; }); };
      const seen = new Set(), hits = []; let n = 0, people = 0;
      const look = async base => { STUFF.base = base; STUFF.filters = base.slice(); mark(); paintPath_(); await wait(150); n++;
        people += stuffTasksBuild_().filter(x => x.full_name && x.full_name.indexOf(SUR) !== -1).length;
        const shown = kept_(stuffTasksBuild_()).map(x => card_(x)).join(''); /* every card the screen holds, drawn */
        const html = document.documentElement.outerHTML + shown; if (html.indexOf(SUR) !== -1) hits.push(location.hash || '(home)');
        return [...document.querySelectorAll('#s-stuff [data-do="filter"]:not([data-any])')].map(b => ({ detail: b.dataset.f, value: b.dataset.v })); };
      const top = await look([]);
      for (const a of top.slice(0, 12)) { const b1 = [a]; const k = JSON.stringify(b1); if (seen.has(k)) continue; seen.add(k);
        const next = await look(b1); for (const c of next.slice(0, 6)) await look([a, c]); }
      return { n, people, hits: hits.slice(0, 5) }; });
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'name' }])[plant ? 1 : 0], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.people) out.push('no person on any guest screen to check');
  if (g.hits && g.hits.length) out.push('a guest\'s page carries a surname no card shows, at ' + g.hits.join(', ') + ' (' + g.n + ' screens walked)');
  const B = require('fs').readFileSync(require('path').join(__dirname, '../../backend/get-people.gs'), 'utf8');
  if (!/title: guest \? kidFirst_\(r\)/.test(B) || !/personPublic_\(r, true\)/.test(B)) out.push('the backend tells a guest more than a first name (backend/get-people.gs personPublic_)');
  return out;
}
module.exports = { fail: 'a guest\'s page carries a fact its card does not show', pass: 'a guest\'s page carries nothing beyond what its cards show',
  run: (t, tr, p) => faults(!!(p && p.p)), breaks: [{ what: 'a card keyed by its full name', p: 'name' }] };
if (process.argv.includes('--page')) { let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); })); }
