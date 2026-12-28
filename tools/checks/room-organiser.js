/* @family. — tools/checks/room-organiser.js THE ROOM ORGANISER, BY PICTURES AND IN 3D (owner, 21 Dec; 26 Dec: "done visually"; "each thing a
   3D thing, like the rest of the room, not a flat image on top"). As a guest at Task › Tool, the room card (js/view.js roomTask_): no long box
   and no how-to words; its drawing first, inside a pill (.pill.room-out); every object drawn by the 3D primitive code (roomIso_ solid: its
   kind's parts from data/room.json `shapes`, at its own size), never an <image>, <use>, inner <svg> or text; every kind of object in the example
   a shape of its own; an add tag tapped adds that object to the saved room's numbers (ROOM_TEXT_); an object dragged onto a place stays there
   (", on N" round-trips through roomParse_); an object tapped says its name and + makes it bigger; heavy books low; a saved line not understood
   named; objects apart. Planted breaks: each of those undone. */
'use strict';
const PLANTS = {
  longbox: t => t.replace("pill_('row', { attrs: { class: 'room-adds' }, html: '' }),", "pill_('long-box', { attrs: { class: 'room-text' } }), pill_('row', { attrs: { class: 'room-adds' }, html: '' }),"),
  nopill: t => t.replace("class: ['pill', 'room-out'], style", "class: 'room-out', style"),
  image: t => t.replace("+ solid(boxOf(o), shape) })", "+ '<image href=\"x.svg\" width=\"9\" height=\"9\"></image>' })"),
  flat: t => t.replace("+ solid(boxOf(o), shape) })", "+ faces(boxOf(o)[0], 0, boxOf(o)[2], 1, 1, 1).map(poly).join('') })"),
  same: t => t.replace("return S[String(t.name || '').toLowerCase()] || S[String(t.group || '').toLowerCase()] || S.box", 'return S.box'),
  noadd: t => t.replace("r.objects.push(Object.assign({}, roomKinds_(R)[+a.slice(1)], { on: null, now: null }));", ''),
  nopin: t => t.replace("pin = its.map(it => (it.on >= 1 && it.on <= P.length ? it.on - 1 : null))", 'pin = its.map(() => null)'),
  bigger: t => t.replace("else roomSize_(r, s, a === 'bigger');", ''),
  heavy: t => t.replace('f: ({ L }) => L.reduce((n, l) => n + l.kg * l.top / 100, 0) }', 'f: () => 0 }'),
  bad: t => t.replace('bad.push(i + 1); });', '});'),
  depth: t => t.replace('return { room: { w: Math.max(gapX, x - gapX), d, h }', 'return { room: { w: Math.max(gapX, x - gapX), d: d * 3, h }'),
  outline: t => t.replace('holds: t.name ? [Object.assign({ i: -1 }, t)] : [] }] }, R, true);', 'holds: t.name ? [Object.assign({ i: -1 }, t)] : [] }] }, R);'),
  above: t => t.replace('key: [p.x, p.z, 1 + tx]', 'key: [1e9, 0, 0]'),
  tiny: t => t.replace('tap: 26,', 'tap: 2,'),
  overlap: t => t.replace('for (let n = 0, hit; n < I.tries && (hit = objs.slice(0, i)', 'for (let n = 0, hit; n < 0 && (hit = objs.slice(0, i)'),
};
/* iPhone 13: 390 px wide, less the page's side margins, is the card the drawing fills; a finger needs at least MIN_TAP px of an object */
const PHONE_CARD = 390 - 2 * 16, MIN_TAP = 24;
const ROOM_LINES = 'shelves Bookcase: 3 x 70 x 30, 150 tall\nsurface Desk: 120 x 60 at 75\nnot a line\nBooks: 60 x 20 x 25 heavy weekly\nLamp: 15 x 15 x 40 light daily\nLaptop: 35 x 25 x 3 light daily\nPrinter: 45 x 35 x 25 heavy weekly';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(async lines => {
    const xs = stuffTasksBuild_(), rm = xs.find(x => x.activity === 'roomOrganiser'), at = document.querySelector('#s-stuff'); if (!rm) return { error: 'no room task' };
    at.innerHTML = card_(rm, null, false, xs, xs);
    const q = s => at.querySelector(s), wait = async ok => { for (let i = 0; i < 60 && !ok(); i++) await new Promise(r => setTimeout(r, 100)); }, sleep = ms => new Promise(r => setTimeout(r, ms));
    await wait(() => q('.room-out polygon') && q('.room-adds [data-room-add]'));
    const f = q('.room-out').closest('form'), R = await roomRoom_();
    const look = () => { const fig = q('.room-out .room-fig'); return { label: fig ? fig.getAttribute('aria-label') : '', flat: fig ? fig.querySelectorAll('image, use, svg svg, foreignObject, text').length : -1,
      things: fig ? [...fig.querySelectorAll('[data-room-name]')].map(g => ({ name: g.getAttribute('data-room-name'), i: +g.getAttribute('data-room-i'), polys: g.querySelectorAll('polygon').length, shape: g.getAttribute('data-room-shape'), size: (g.getAttribute('data-room-size') || '').split(' ').map(Number), box: (g.getAttribute('data-room-box') || '').split(' ').map(Number) })) : [] }; };
    const vb = (q('.room-out svg').getAttribute('viewBox') || '').split(' ').map(Number);
    const taps = [...q('.room-out svg').querySelectorAll('[data-room-name]')].map(g => { const h = (g.getAttribute('data-room-hit') || '0 0 0 0').split(' ').map(Number); return { name: g.getAttribute('data-room-name'), w: h[2] / vb[2], h: h[3] / vb[2] }; });
    const Pl = roomPlacement_(roomNow_(R).R, roomBest_(roomNow_(R).R).lay), deep = Math.max(0, ...Pl.places.map(p => Math.max(p.d, ...p.holds.map(t => t.d))));
    const outlines = [...f.querySelectorAll('.room-adds [data-room-add]')].map(b => ({ a: b.getAttribute('data-room-add'), loose: [...b.querySelectorAll('polygon')].filter(g => !g.closest('[data-room-name], .room-place')).length, slab: /^o/.test(b.getAttribute('data-room-add')) ? b.querySelectorAll('.room-place').length : 0 }));
    const first = look(), form = { longBox: f.querySelectorAll('textarea').length, how: /One line each|shelves Name/.test(f.textContent), firstIsPill: !!(f.firstElementChild && f.firstElementChild.matches('.pill.room-out') && f.firstElementChild.querySelector('.room-fig')), notYet: !f.querySelector('[data-room-photos]') && /isn't built/.test(f.textContent) /* no AI (owner, 28 Dec): photos kept, recognising them not built */, photos: !!f.querySelector('.task-photos') };
    const shapes = (R.objects || []).map(o => JSON.stringify(roomShape_(R, o))), want = (R.objects || []).map(o => JSON.stringify(roomShape_(R, o)));
    const n0 = roomNow_(R).R.objects.length, pi = R.objects.findIndex(o => o.name === 'Printer'), add = q('[data-room-add="o' + pi + '"]'); if (add) add.click(); await sleep(300);
    const afterAdd = roomNow_(R).R.objects, added = afterAdd.length === n0 + 1 && afterAdd[afterAdd.length - 1].name === 'Printer' && roomParse_(ROOM_TEXT_ || '', R).R.objects.length === n0 + 1;
    const obj = q('.room-out [data-room-i="0"]'), places = [...f.querySelectorAll('.room-out [data-room-place]')], target = places[places.length - 1];
    if (obj && target) { const b = target.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, ev = (t, el, cx, cy) => el.dispatchEvent(new MouseEvent(t, { bubbles: true, clientX: cx, clientY: cy }));
      ev('pointerdown', obj, 1, 1); ev('pointermove', document, 60, 60); ev('pointerup', target, x, y); obj.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    await sleep(300); const k = target ? +target.getAttribute('data-room-place') : -1, saved = ROOM_TEXT_ || '', back = roomParse_(saved, R).R.objects[0] || {};
    const placed = roomPlacement_(roomParse_(saved, R).R, roomBest_(roomParse_(saved, R).R).lay).places.find(p => p.k === k);
    const moved = back.on === k + 1 && new RegExp(', on ' + (k + 1) + '(\\n|$)').test(saved) && !!placed && placed.holds.some(h => h.i === 0);
    const pr = q('.room-out [data-room-name="Printer"]'); if (pr) pr.dispatchEvent(new MouseEvent('click', { bubbles: true })); await sleep(200);
    const tapped = ((q('.room-tapped') || {}).textContent || '').trim(), toolsShown = !!(q('.room-tools') && !q('.room-tools').hidden), pw = roomNow_(R).R.objects.find(o => o.name === 'Printer').w;
    const big = q('[data-room-act="bigger"]'); if (big) big.click(); await sleep(300); const pw2 = (roomNow_(R).R.objects[ROOM_SEL_ ? ROOM_SEL_.i : 0] || {}).w;
    roomSet_(f, lines); await sleep(400); const typed = look();
    const TP = roomNow_(R).R, TPl = roomPlacement_(TP, roomBest_(TP).lay), kids = [...q('.room-out .room-fig').children], bb = g => { const v = [].concat(...[...g.querySelectorAll('polygon')].map(p => p.getAttribute('points').split(' ').map(s => s.split(',').map(Number)))); const xs = v.map(a => a[0]), ys = v.map(a => a[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    const under = []; kids.forEach((g, io) => { if (!g.hasAttribute('data-room-i')) return; const i = +g.getAttribute('data-room-i'), on = TPl.places.find(p => p.holds.some(h => h.i === i)); if (!on) return; const a = bb(g);
      kids.forEach((b, ip) => { if (ip >= io || !b.classList.contains('room-place')) return; const pl = TPl.places.find(p => p.k === +b.getAttribute('data-room-place')); if (!pl || pl.x !== on.x || pl.z <= on.z) return; const c = bb(b);
        if (a[0] < c[2] && c[0] < a[2] && a[1] < c[3] && c[1] < a[3]) under.push(g.getAttribute('data-room-name') + ' over ' + pl.name); }); });
    return { under, taps, roomD: Pl.room.d, deep, outlines, form, first, shapes, want, added, moved, saved: saved.slice(0, 2000), tapped, toolsShown, pw, pw2, typed, bad: ((q('.room-say') || {}).textContent || '') };
  }, ROOM_LINES);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = [''].concat(Object.keys(PLANTS));
function faults(read, plant) {
  const out = [], g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const F = g.form || {};
  if (F.longBox || F.how) out.push('the room card still has a lines box or how-to words');
  if (!F.firstIsPill) out.push('the room drawing is not first on the card inside a pill (.pill.room-out)');
  if (!F.notYet || !F.photos) out.push('the room card has no photo tag, or does not say plainly that recognising objects from photos is not built (no AI, owner 28 Dec)');
  const T = g.first.things || [];
  if (g.first.flat !== 0) out.push('the room drawing holds a flat picture or text (image, use, inner svg, text): ' + g.first.flat);
  if (!T.length) out.push('no object drawn in the room');
  T.forEach(t => { const parts = JSON.parse(t.shape || '[]'); if (t.polys < parts.length * 2) out.push(t.name + ' is not drawn by the 3D parts of its shape (' + t.polys + ' faces for ' + parts.length + ' parts)'); });
  const S = JSON.parse(read('data/room.json')), dup = g.shapes.filter((s, i) => g.shapes.indexOf(s) !== i);
  if (dup.length) out.push('kinds of object in data/room.json share one shape: ' + S.objects.filter((o, i) => g.shapes.indexOf(g.shapes[i]) !== i).map(o => o.name).join(', '));
  T.forEach(t => { const o = S.objects[t.i]; if (o && t.size[2] > o.h + 0.2) out.push(t.name + ' is drawn taller than its own height'); });
  if (!(g.roomD <= g.deep + 0.01)) out.push('the room is drawn deeper than the places and objects it holds: ' + g.roomD + ' cm for ' + g.deep);
  (g.outlines || []).filter(o => o.loose || o.slab).forEach(o => out.push('the add picture ' + o.a + ' draws more than the thing itself (room or shelf outline)'));
  (g.taps || []).map(t => ({ name: t.name, w: t.w * PHONE_CARD, h: t.h * PHONE_CARD })).filter(t => Math.max(t.w, t.h) < MIN_TAP || Math.min(t.w, t.h) < MIN_TAP / 2).forEach(t => out.push(t.name + ' is drawn under a finger\'s size at iPhone 13 width: ' + t.w.toFixed(0) + ' x ' + t.h.toFixed(0) + ' px'));
  if ((g.under || []).length) out.push('an object is drawn over the shelf above it: ' + g.under.join(', '));
  if (!g.added) out.push('an add tag tapped does not add the object to the saved room');
  if (!g.moved) out.push('an object dragged onto a place does not stay there in the saved room: ' + g.saved.split('\n').filter(l => /Laptop|, on/.test(l)).join(' | '));
  if (g.tapped !== 'Printer' || !g.toolsShown) out.push('an object tapped does not say its name with its tags: "' + g.tapped + '"');
  if (!(g.pw2 > g.pw)) out.push('the + tag does not make the object tapped bigger: ' + g.pw + ' -> ' + g.pw2);
  const low = /(?:^|; )Bookcase 3: ([^;]*)/.exec(g.typed.label || ''); if (!low || !/\bBooks\b/.test(low[1])) out.push('the heavy books are not on the lowest shelf: ' + g.typed.label);
  if (!/not understood: 3(?!\d)/.test(g.bad)) out.push('a saved line not understood is not named: ' + g.bad);
  const U = g.typed.things || [], hit = U.filter(a => U.some(b => b !== a && a.box[0] < b.box[0] + b.box[2] - 0.2 && b.box[0] < a.box[0] + a.box[2] - 0.2 && a.box[1] < b.box[1] + b.box[3] - 0.2 && b.box[1] < a.box[1] + a.box[3] - 0.2)).map(x => x.name);
  if (hit.length) out.push('objects in the room view overlap: ' + JSON.stringify(hit));
  return out;
}
module.exports = {
  fail: 'the room organiser is not done by pictures in 3D',
  pass: 'Room organiser: no lines box, drawing first in a pill, every object a 3D shape of its own kind at its size, add and drag saved, tap names, + grows, heavy low, apart',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: Object.keys(PLANTS).map(p => ({ what: p, p })),
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('room-organiser: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(read, b.p).length > 0]); caught.filter(c => !c[1]).forEach(c => console.error('room-organiser: not caught: ' + c[0]));
  const ok = !f.length && caught.every(c => c[1]); console.log('room-organiser: ' + (ok ? 'PASS' : 'FAIL')); process.exit(ok ? 0 : 1);
}
