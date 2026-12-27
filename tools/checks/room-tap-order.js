/* @family. — tools/checks/room-tap-order.js A TAP IS ON WHAT IS DRAWN THERE (owner, 27 Dec: in the room organiser the stationery pot's tap
   selected the desk lamp, the dumbbells' a shelf): as a guest at Task › Tool, the room card's drawing (js/view.js roomIso_) puts every object's
   finger-sized tap area beneath every drawing, so for each object a point inside its own drawn faces is hit, in the drawing's order, by that
   object or by something drawn over it, never by another object's tap area; and a tap area tapped (roomTapOf_) is its own object. Planted:
   the tap areas drawn over the pictures again; a tap area read as nothing. */
'use strict';
const PLANTS = {
  over: t => t.replace("taps.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2]).forEach(o => parts.push(o.html));", "over.push(...taps.map(o => Object.assign({}, o, { key: [1e9, 0, 0] })));"),
  lost: t => t.replace("return o ? o.querySelector('[data-room-name][data-room-i=\"' + h.getAttribute('data-room-for') + '\"]') : null; };", "return null; };"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(async () => {
    const xs = stuffTasksBuild_(), rm = xs.find(x => x.activity === 'roomOrganiser'), at = document.querySelector('#s-stuff'); if (!rm) return { error: 'no room task' };
    at.innerHTML = card_(rm, null, false, xs, xs);
    for (let i = 0; i < 60 && !at.querySelector('.room-out polygon'); i++) await new Promise(r => setTimeout(r, 100));
    const fig = at.querySelector('.room-out .room-fig'); if (!fig) return { error: 'no drawing' };
    const pts = el => el.getAttribute('points').split(' ').map(s => s.split(',').map(Number));
    const inPoly = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > p[1]) !== (P[j][1] > p[1]) && p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
    const shapes = [...fig.querySelectorAll('polygon, rect')]; /* document order is drawing order: the last one under a point is what a finger hits */
    const owner = el => { const h = el.closest('.room-hit') || (el.classList.contains('room-hit') ? el : null); if (h) return { hit: h.getAttribute('data-room-for') };
      const g = el.closest('[data-room-name], [data-room-place]'); return g ? { obj: g.getAttribute('data-room-i'), place: g.getAttribute('data-room-place') } : {}; };
    const inside = (p, el) => el.tagName.toLowerCase() === 'rect' ? (x => p[0] >= x[0] && p[0] <= x[0] + x[2] && p[1] >= x[1] && p[1] <= x[1] + x[3])(['x', 'y', 'width', 'height'].map(a => +el.getAttribute(a))) : inPoly(p, pts(el));
    const wrong = [];
    [...fig.querySelectorAll('[data-room-name]')].forEach(g => { const i = g.getAttribute('data-room-i'), name = g.getAttribute('data-room-name');
      [...g.querySelectorAll('polygon')].forEach(pl => { const P = pts(pl), c = [P.reduce((a, v) => a + v[0], 0) / P.length, P.reduce((a, v) => a + v[1], 0) / P.length];
        const top = shapes.filter(el => inside(c, el)).pop(); if (!top) return; const o = owner(top); if (o.hit != null && o.hit !== i) wrong.push(name + ' tapped is another object\'s tap area (' + o.hit + ')'); }); });
    const hits = [...fig.querySelectorAll('.room-hit')], said = hits.filter(h => { const g = roomTapOf_(h); return g && g.getAttribute('data-room-i') === h.getAttribute('data-room-for'); }).length;
    return { wrong: [...new Set(wrong)], hits: hits.length, said, objs: fig.querySelectorAll('[data-room-name]').length };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = [''].concat(Object.keys(PLANTS));
function faults(read, plant) {
  const out = [], g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.objs) out.push('no object drawn in the room');
  if (g.hits !== g.objs) out.push('not every object has its tap area: ' + g.hits + ' for ' + g.objs);
  g.wrong.forEach(w => out.push(w));
  if (g.said !== g.hits) out.push('a tap area tapped is not its own object (roomTapOf_): ' + g.said + ' of ' + g.hits);
  return out;
}
module.exports = { page, faults, run: (read, tracked, plant) => faults(read, plant && plant.p), fail: 'a tap in the room organiser selects something other than what is drawn there', pass: 'every tap in the room is on what is drawn there',
  breaks: [{ what: 'tap areas over the pictures', p: 'over' }, { what: 'a tap area read as nothing', p: 'lost' }] };
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = faults(read); o.forEach(x => console.error('room-tap-order: ' + x)); const missed = module.exports.breaks.filter(b => !faults(read, b.p).length).map(b => b.what);
  if (missed.length) console.error('room-tap-order: planted break not caught: ' + missed.join(', '));
  console.log('room-tap-order: ' + (o.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(o.length || missed.length ? 1 : 0); }
