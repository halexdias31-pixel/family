/* @family. — tools/checks/build-once.js THE RECORDS ARE BUILT ONCE A VERSION, AND NO READER CHANGES THEM (owner, 13 Dec: 8 s to show a card;
   every paint built every record again). js/shell.js stuffTasksBuild_ keeps the records it built while the data's version (store.js
   STUFF_V_), the answers, the library rows, the kinds and the viewer are the same, so a reader that changed one would change what every later
   paint draws. On made-up pages (jsdom, tools/lib/site-browser.js): a guest at Task › Questions › Maths and a child at Task › Made by me,
   each painted, stepped through the Finder's first choices, then painted three times more: (1) those three paints build no record (nothing
   was written or tapped); (2) every record built is, field by field, what it was when built. Planted: a reader (learn.js tickListed_) that marks the records it reads; the
   records built anew on every paint. because: should.now+should.once */
'use strict';
const PLANTS = { mark: t => t.replace('const tickListed_ = x => !!(', 'const tickListed_ = x => (x && typeof x === "object" && (x.seenBy = 1), 0) || !!('),
  rebuild: t => t.replace('had = STUFF_BUILT_.get(k); if (had) { DETAIL_N_ = had.n; return had.out; }', 'had = null;') };
const SCENES = [['guest', 'none', '#type=Task&category=Questions&subject=Maths'], ['child', 'child', '#type=Task&whose=Made%20by%20me']];
async function page(plant) {
  const SB = require('../lib/site-browser.js'), out = {};
  for (const [n, as, at] of SCENES) {
    const pg = await SB.open({ as, at, js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff [data-do], #s-stuff .card'), timeout: 120000 });
    await SB.settled(pg);
    out[n] = await pg.evaluate(() => { paint(); stuffDirty_(); /* a fresh build, fresh records, no reader has seen yet */ const recs = stuffTasksBuild_(), was = recs.map(x => JSON.stringify(x));
      for (let i = 0; i < 3; i++) { const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]')][i]; if (b) b.click(); paint(); }
      const n0 = STUFF_BUILD_N_; paint(); paint(); paint(); /* nothing written, nothing tapped: built no more */
      const changed = recs.map((x, i) => (JSON.stringify(x) !== was[i] ? String(x.id || x.title || i) : '')).filter(Boolean);
      return { builds: STUFF_BUILD_N_ - n0, records: recs.length, changed: changed.slice(0, 5), nChanged: changed.length }; });
    await pg.close();
  }
  SB.closeAll && SB.closeAll(); return out;
}
const PAGE_PLANTS = ['', 'mark', 'rebuild'];
const got = plant => require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
function faults(plant) {
  const g = got(plant); if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  Object.keys(g).forEach(n => { const r = g[n];
    if (!r.records) out.push(n + ': no records built');
    if (r.builds > 0) out.push(n + ': three paints with nothing written or tapped built the records ' + r.builds + ' times (none)');
    if (r.nChanged) out.push(n + ': a reader changed ' + r.nChanged + ' built record(s), e.g. ' + r.changed.join(', ')); });
  return out;
}
module.exports = { fail: 'the records are built again on every paint, or a reader changes a built record', pass: 'the records built once a version, and no reader changes one',
  run: (read, tracked, plant) => faults(plant && plant.p), breaks: [{ what: 'a reader that marks the records it reads', p: 'mark' }, { what: 'the records built anew on every paint', p: 'rebuild' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = faults(); f.forEach(x => console.error('build-once: ' + x)); console.log('build-once: ' + (f.length ? 'FAIL' : module.exports.pass)); process.exit(f.length ? 1 : 0); }
