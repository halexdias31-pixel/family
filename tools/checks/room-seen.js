/* @family. — tools/checks/room-seen.js EVERY OBJECT IN THE ROOM CAN BE SEEN (owner, 27 Dec: the example room's dumbbells were drawn under the
   shelf above so close that none of them showed; the cables tub and board games only partly): as a guest at Task › Tool, in the room card's
   drawing (js/view.js roomIso_, laid out by roomLay_) each object's own faces are sampled on a grid, and of the points inside them at least
   MIN_SEEN are still that object on top, in the drawing's order (nothing drawn over them). Planted: a shelf's gap no taller than what stands
   on it (the headroom that lets it be seen above the shelf in front dropped). */
'use strict';
const MIN_SEEN = 0.7, GRID = 24;
const PLANTS = {
  close: t => t.replace('if (l.p.adjustable) l.gap = Math.max(R.minGap || 0, l.tall + (R.headroom || 0) + l.hidden);', 'if (l.p.adjustable) l.gap = Math.max(R.minGap || 0, l.tall);'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(async N => {
    const xs = stuffTasksBuild_(), rm = xs.find(x => x.activity === 'roomOrganiser'), at = document.querySelector('#s-stuff'); if (!rm) return { error: 'no room task' };
    at.innerHTML = card_(rm, null, false, xs, xs);
    for (let i = 0; i < 60 && !at.querySelector('.room-out [data-room-name] polygon'); i++) await new Promise(r => setTimeout(r, 100));
    await new Promise(r => setTimeout(r, 500));
    const fig = at.querySelector('.room-out .room-fig'); if (!fig) return { error: 'no drawing' };
    const pts = el => el.getAttribute('points').split(' ').map(s => s.split(',').map(Number));
    const inPoly = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    const all = [...fig.querySelectorAll('polygon')].map(el => ({ el, P: pts(el) })); /* document order is drawing order */
    return [...fig.querySelectorAll('[data-room-name]')].map(g => { const own = all.filter(a => g.contains(a.el)), v = [].concat(...own.map(a => a.P));
      const x0 = Math.min(...v.map(p => p[0])), x1 = Math.max(...v.map(p => p[0])), y0 = Math.min(...v.map(p => p[1])), y1 = Math.max(...v.map(p => p[1]));
      let inside = 0, seen = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const p = [x0 + (i + 0.5) * (x1 - x0) / N, y0 + (j + 0.5) * (y1 - y0) / N]; if (!own.some(a => inPoly(p, a.P))) continue; inside++;
        const top = all.filter(a => inPoly(p, a.P)).pop(); if (top && g.contains(top.el)) seen++; }
      return { name: g.getAttribute('data-room-name'), seen: inside ? seen / inside : 0, inside }; });
  }, GRID);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = [''].concat(Object.keys(PLANTS));
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error || !Array.isArray(g)) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.length) return ['no object drawn in the room'];
  return g.filter(o => !(o.seen >= MIN_SEEN)).map(o => o.name + ' is hidden under what is drawn over it: ' + Math.round(o.seen * 100) + '% of it seen (at least ' + MIN_SEEN * 100 + '%)');
}
module.exports = { page, faults, run: (read, tracked, plant) => faults(read, plant && plant.p), fail: 'an object in the room organiser is hidden by the shelf above it', pass: 'every object in the room can be seen',
  breaks: [{ what: 'a shelf no taller than what stands on it', p: 'close' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = faults(read); o.forEach(x => console.error('room-seen: ' + x)); const missed = module.exports.breaks.filter(b => !faults(read, b.p).length).map(b => b.what);
  if (missed.length) console.error('room-seen: planted break not caught: ' + missed.join(', '));
  console.log('room-seen: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
