// @lazy (loaded when a room organiser card is first drawn: tools/files-order.js, js/shell.js lazyJs_; js/shell.js card_ draws the card again once it is in)
/* THE ROOM ORGANISER IS A TOOL (owner, 21 Dec; Task › Tool, no AI when it runs): one room in plain numbers (data/room.json: stacks of
   shelves, surfaces, objects), every arrangement scored by ROOM_RULES_ (each one small pure function of a laid-out room, a penalty, times its
   weight in the json), the best found by greedy placing then moves and swaps, and drawn as each stack's shelves top down with what is on them
   and the suggested height of each adjustable shelf. A new principle is one more line in ROOM_RULES_. tools/checks/tool-tasks.js */
const roomPlaces_ = R => [].concat(...(R.units || []).map((u, ui) => (u.shelves || []).map((s, si) => Object.assign({ ui, si, stack: u.name }, s))),
  (R.surfaces || []).map((s, fi) => Object.assign({ stack: s.name, fixedTop: true, fi }, s)));
/* a room laid out: each place's objects, its gap (an adjustable shelf: its tallest object plus the headroom) and the height of its floor */
function roomLay_(R, P, at) {
  const kg = it => (R.kg || {})[it.weight] || 0, L = P.map(p => ({ p, objs: [], gap: p.gap, top: p.top || 0 }));
  (R.objects || []).forEach((it, i) => { if (at[i] != null) L[at[i]].objs.push(it); });
  /* A SLOT TALL ENOUGH TO BE SEEN (owner, 27 Dec: the dumbbells stood under the shelf above so close that none of them showed): seen from the
     front and above (roomIso_), the shelf above hides its own board and, of an object shallower than the shelf, as much height as the object
     stands back from the shelf's front; an adjustable shelf's gap adds that to the headroom. tools/checks/room-seen.js */
  L.forEach(l => { l.tall = Math.max(0, ...l.objs.map(it => it.h)); l.kg = l.objs.reduce((n, it) => n + kg(it), 0); l.wide = l.objs.reduce((n, it) => n + it.w, 0);
    l.hidden = l.objs.length ? ROOM_ISO_.slab + Math.max(...l.objs.map(it => Math.max(0, (l.p.d || ROOM_ISO_.depth) - it.d))) * ROOM_ISO_.s : 0;
    if (l.p.adjustable) l.gap = Math.max(R.minGap || 0, l.tall + (R.headroom || 0) + l.hidden); });
  (R.units || []).forEach((u, ui) => { let y = u.base || 0; L.filter(l => l.p.ui === ui).forEach(l => { l.top = y; y += l.gap; }); u.over = Math.max(0, y - (u.height || y)); });
  return { R, L, kg };
}
const ROOM_RULES_ = [
  { id: 'fits', f: ({ R, L }) => L.reduce((n, l) => n + Math.max(0, l.wide - l.p.w) + Math.max(0, l.tall - l.gap) + Math.max(0, l.kg - (l.p.maxKg || Infinity)) + l.objs.filter(it => it.d > l.p.d).length * 10, 0) + (R.units || []).reduce((n, u) => n + (u.over || 0), 0) },
  { id: 'heavyLow', f: ({ L }) => L.reduce((n, l) => n + l.kg * l.top / 100, 0) },
  { id: 'together', f: ({ L }) => { const g = {}; L.forEach(l => l.objs.forEach(it => { const x = g[it.group] || (g[it.group] = { at: new Set(), stack: new Set() }); x.at.add(l); x.stack.add(l.p.stack); }));
    return Object.values(g).reduce((n, x) => n + (x.at.size - 1) + 3 * (x.stack.size - 1), 0); } },
  { id: 'reach', f: ({ R, L }) => L.reduce((n, l) => n + l.objs.reduce((m, it) => { const y = l.top + it.h / 2, r = R.reach || {};
    return m + ((R.uses || {})[it.use] || 0) * Math.max(0, (r.low || 0) - y, y - (r.high || Infinity)) / 10; }, 0), 0) },
  { id: 'headroom', f: ({ R, L }) => L.reduce((n, l) => n + (l.objs.length && !l.p.adjustable ? Math.max(0, (R.headroom || 0) - (l.gap - l.tall)) : 0), 0) },
  /* FEWEST OBJECTS LEFT OUT (owner, 25 Dec: the last principle): each object not fixed there that stands on a surface (a desk, the floor) costs
     one, on a walkway (a floor patch to keep clear) R.walkway times as much */
  { id: 'clear', f: ({ R, L }) => L.reduce((n, l) => n + (l.p.fixedTop ? l.objs.filter(it => !it.on).length * (l.p.walkway ? (R.walkway || 1) : 1) : 0), 0) },
];
const roomScore_ = (R, P, at) => { const lay = roomLay_(R, P, at); return ROOM_RULES_.reduce((n, r) => n + ((R.weights || {})[r.id] || 0) * r.f(lay), 0); };
/* the best arrangement found: the heaviest first, each where it costs least, then every move and swap that lowers the score, till none */
function roomBest_(R) {
  const P = roomPlaces_(R), its = R.objects || [], pin = its.map(it => (it.on >= 1 && it.on <= P.length ? it.on - 1 : null)), at = pin.slice(), kg = it => (R.kg || {})[it.weight] || 0;
  its.map((it, i) => i).filter(i => pin[i] == null).sort((a, b) => kg(its[b]) - kg(its[a]) || its[b].w * its[b].h - its[a].w * its[a].h).forEach(i => {
    let best = Infinity, bp = 0; P.forEach((p, k) => { at[i] = k; const s = roomScore_(R, P, at); if (s < best) { best = s; bp = k; } }); at[i] = bp; });
  let now = roomScore_(R, P, at), better = true;
  for (let pass = 0; better && pass < (R.passes || 0); pass++) { better = false;
    its.forEach((it, i) => { if (pin[i] != null) return; P.forEach((p, k) => { const was = at[i]; if (was === k) return; at[i] = k; const s = roomScore_(R, P, at); if (s < now) { now = s; better = true; } else at[i] = was; });
      its.forEach((jt, j) => { if (j <= i || at[i] === at[j] || pin[i] != null || pin[j] != null) return; [at[i], at[j]] = [at[j], at[i]]; const s = roomScore_(R, P, at); if (s < now) { now = s; better = true; } else [at[i], at[j]] = [at[j], at[i]]; }); }); }
  return { at, score: now, lay: roomLay_(R, P, at) };
}
/* THE ROOM AS LINES (owner, 21 Dec: photos/measurements in, no AI): a person writes their own room, one object a line, in cm; data/room.json is
   the example it starts from (its rules, weights and words kept). "shelves NAME: N x W x D, H tall[, from B][, holds K kg]" is a stack of N
   adjustable shelves; "surface NAME: W x D at TOP[, C clear][, holds K kg]" a desk, a floor patch; "NAME: W x D x H WEIGHT USE [GROUP]" an object
   (WEIGHT one of R.kg, USE one of R.uses). A line not understood is said by its number, never guessed. Pure. tools/checks/room-organiser.js */
const ROOM_N_ = '(\\d+(?:\\.\\d+)?)', ROOM_X_ = '\\s*[x\u00d7*]\\s*', ROOM_HOLDS_ = '(?:\\s*,\\s*holds\\s*' + ROOM_N_ + '\\s*kg)?';
const ROOM_SHELVES_ = new RegExp('^shelves\\s+(.+?)\\s*:\\s*(\\d+)' + ROOM_X_ + ROOM_N_ + ROOM_X_ + ROOM_N_ + '\\s*,\\s*' + ROOM_N_ + '\\s*tall(?:\\s*,\\s*from\\s*' + ROOM_N_ + ')?' + ROOM_HOLDS_ + '$', 'i');
const ROOM_SURFACE_ = new RegExp('^surface\\s+(.+?)\\s*:\\s*' + ROOM_N_ + ROOM_X_ + ROOM_N_ + '\\s+at\\s+' + ROOM_N_ + '(?:\\s*,\\s*' + ROOM_N_ + '\\s*clear)?' + ROOM_HOLDS_ + '(\\s*,\\s*walkway)?$', 'i');
const ROOM_OBJECT_ = new RegExp('^(.+?)\\s*:\\s*' + ROOM_N_ + ROOM_X_ + ROOM_N_ + ROOM_X_ + ROOM_N_ + '\\s+(\\w+)\\s+(\\w+)(?:\\s+(.+))?$', 'i');
function roomParse_(text, R) {
  const out = Object.assign({}, R, { units: [], surfaces: [], objects: [], placeholder: false }), bad = [], D = R.defaults || {};
  String(text || '').split('\n').forEach((raw, i) => { let l = raw.trim(), m, q; if (!l || l[0] === '#') return;
    const at = {}; while ((q = /\s*,\s*(on|now)\s+(\d+)\s*$/i.exec(l))) { at[q[1].toLowerCase()] = +q[2]; l = l.slice(0, q.index); } /* ", on N" fixed there; ", now N" where it is now (moved freely) */
    if ((m = ROOM_SHELVES_.exec(l))) { const n = Math.min(Number(m[2]), MEASURE_.roomShelvesMax), base = m[6] != null ? +m[6] : (D.base || 0), h = +m[5];
      if (n < 1 || h <= base) { bad.push(i + 1); return; }
      out.units.push({ name: m[1], base, height: h, shelves: Array.from({ length: n }, () => ({ w: +m[3], d: +m[4], gap: (h - base) / n, adjustable: true, maxKg: m[7] != null ? +m[7] : D.shelfKg })) }); return; }
    if ((m = ROOM_SURFACE_.exec(l))) { out.surfaces.push({ name: m[1], w: +m[2], d: +m[3], top: +m[4], gap: m[5] != null ? +m[5] : D.clear, maxKg: m[6] != null ? +m[6] : D.surfaceKg, walkway: !!m[7] }); return; }
    if ((m = ROOM_OBJECT_.exec(l)) && (R.kg || {})[m[5].toLowerCase()] != null && (R.uses || {})[m[6].toLowerCase()] != null) {
      out.objects.push({ name: m[1], w: +m[2], d: +m[3], h: +m[4], weight: m[5].toLowerCase(), use: m[6].toLowerCase(), group: (m[7] || m[1]).trim().toLowerCase(), on: at.on || null, now: at.now || null }); return; }
    bad.push(i + 1); });
  return { R: out, bad };
}
/* the example room as those lines (the box's first words): roomParse_(roomText_(R)) arranges as R does */
const roomText_ = R => { const D = R.defaults || {}, kg = (k, d) => (k != null && k !== d ? ', holds ' + k + ' kg' : '');
  return [].concat((R.units || []).map(u => { const s = (u.shelves || [])[0] || {}; return 'shelves ' + u.name + ': ' + (u.shelves || []).length + ' x ' + s.w + ' x ' + s.d + ', ' + u.height + ' tall' + ((u.base || 0) !== (D.base || 0) ? ', from ' + u.base : '') + kg(s.maxKg, D.shelfKg); }),
    (R.surfaces || []).map(s => 'surface ' + s.name + ': ' + s.w + ' x ' + s.d + ' at ' + s.top + (s.gap !== D.clear ? ', ' + s.gap + ' clear' : '') + kg(s.maxKg, D.surfaceKg) + (s.walkway ? ', walkway' : '')),
    (R.objects || []).map(o => o.name + ': ' + o.w + ' x ' + o.d + ' x ' + o.h + ' ' + o.weight + ' ' + o.use + (o.group && o.group !== o.name.toLowerCase() ? ' ' + o.group : '') + (o.on ? ', on ' + o.on : '') + (o.now ? ', now ' + o.now : ''))).join('\n'); };
/* THE ROOM, ONE PLACEMENT (owner, 25 Dec: the result is a 3D view of the room, isometric, black and white): the arrangement laid out as places
   along the back wall (each stack's shelves, then each surface), every place's box and the holds on it, in cm. Pure; recognised photos will
   fill the same structure. */
const roomPlacement_ = (R, lay) => { const gapX = ROOM_ISO_.gapX; let x = 0; const stacks = [...new Set(lay.L.map(l => l.p.stack))], places = [];
  stacks.forEach(st => { const ls = lay.L.filter(l => l.p.stack === st), w = Math.max(...ls.map(l => Math.max(l.p.w, l.wide)));
    ls.forEach((l, i) => places.push({ name: ls.length > 1 ? st + ' ' + (ls.length - i) : st, k: lay.L.indexOf(l), ui: l.p.ui, fi: l.p.fi, x, z: l.top, w, d: l.p.d || ROOM_ISO_.depth, holds: l.objs.map(o => ({ name: o.name, group: o.group, i: (lay.R.objects || []).indexOf(o), w: o.w, d: o.d, h: o.h })) })); x += w + gapX; });
  const d = Math.max(0, ...places.map(p => Math.max(p.d, ...p.holds.map(t => t.d)))), h = Math.max(0, ...lay.L.map(l => l.top + l.gap));
  return { room: { w: Math.max(gapX, x - gapX), d, h }, places }; }; /* the floor as deep as the deepest place or object on it, no more (owner, 26 Dec: empty floor drew the objects too small to tap) */
/* ITS ISOMETRIC VIEW (owner, 25 Dec: a 3D view of the room, black and white; 26 Dec: every object in it drawn the same 3D way as the room,
   never a flat picture on top): x along the back wall, y out from it, z up; the room, every place and every object solid faces (top, front,
   side) in the page's own colour, drawn back to front. An object is its kind's shape (data/room.json `shapes`: its name's, else its group's,
   else `box`): a few primitives, each a box `b` or an upright cylinder `c` at [x, y, z, w, d, h] as parts of the object's own width x depth x
   height, so a printer is a printer's few boxes at the printer's own size. Of two objects whose outlines would fall on each other the larger
   (both, when alike) is made smaller about its foot till they fall on none. Each object says its name to a screen reader and, tapped, under
   the view. Pure. tools/checks/room-organiser.js */
const ROOM_ISO_ = { c: Math.cos(Math.PI / 6), s: 0.5, width: 360, slab: 2, margin: 6, tap: 26, tapSrc: 'a fingertip at iPhone 13 card width (tools/checks/room-organiser.js MIN_TAP, owner 26 Dec)', gapX: 20, depth: 30, tries: 60, shrink: 0.85, sides: 12 };
const roomShape_ = (R, t) => { const S = (R && R.shapes) || {}; return S[String(t.name || '').toLowerCase()] || S[String(t.group || '').toLowerCase()] || S.box || [['b', 0, 0, 0, 1, 1, 1]]; };
const roomIso_ = (Pl, R, bare) => { const I = ROOM_ISO_, k = I.width / Math.max(1, (Pl.room.w + Pl.room.d) * I.c), pt = (x, y, z) => [(x - y) * I.c * k, ((x + y) * I.s - z) * k];
  const n1 = v => v.toFixed(1), poly = f => pill_('poly', { attrs: { points: f.map(p => pt(...p).map(n1).join(',')).join(' ') } });
  const faces = (x0, y0, z0, w, d, h) => { const x1 = x0 + w, y1 = y0 + d, z1 = z0 + h; return [[[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]]; };
  const cyl = (x0, y0, z0, w, d, h) => { const cx = x0 + w / 2, cy = y0 + d / 2, ring = z => Array.from({ length: I.sides }, (_, i) => { const a = 2 * Math.PI * i / I.sides; return [cx + Math.cos(a) * w / 2, cy + Math.sin(a) * d / 2, z]; });
    const lo = ring(z0), hi = ring(z0 + h), side = lo.map((p, i) => { const j = (i + 1) % I.sides; return { f: [p, lo[j], hi[j], hi[i]], v: Math.cos(2 * Math.PI * (i + 0.5) / I.sides) + Math.sin(2 * Math.PI * (i + 0.5) / I.sides) }; });
    return side.filter(q => q.v > 0).map(q => q.f).concat([hi]); };
  const solid = (box, parts) => { const [x0, y0, z0, w, d, h] = box; return parts.map(p => ({ p, at: [x0 + p[1] * w, y0 + p[2] * d, z0 + p[3] * h, p[4] * w, p[5] * d, p[6] * h] }))
    .sort((a, b) => (a.at[0] + a.at[1] + a.at[2]) - (b.at[0] + b.at[1] + b.at[2])).map(q => (q.p[0] === 'c' ? cyl : faces)(...q.at).map(poly).join('')).join(''); };
  const { w: W, d: D, h: H } = Pl.room, objs = [], keyed = [], over = [], taps = [];
  const parts = bare ? [] : [[[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]], [[0, 0, 0], [0, D, 0], [0, D, H], [0, 0, H]], [[0, 0, 0], [W, 0, 0], [W, 0, H], [0, 0, H]]].map(poly);
  Pl.places.forEach(p => { if (!(bare && p.holds.length)) keyed.push({ key: [p.x, p.z, 0], html: pill_('obj', { attrs: { class: 'room-place', role: null, tabindex: null, 'data-room-place': p.k, 'data-room-u': p.ui, 'data-room-f': p.fi }, html: faces(p.x, 0, p.z - I.slab, p.w, p.d, I.slab).map(poly).join('') }) });
    const fit = Math.min(1, p.w / Math.max(1, p.holds.reduce((n, t) => n + t.w, 0))); let tx = p.x;
    p.holds.forEach(t => { const w = t.w * fit; objs.push({ t, key: [p.x, p.z, 1 + tx], x: tx, w, d: Math.min(t.d, p.d), z: p.z, g: 1 }); tx += w; }); });
  const boxOf = o => { const w = o.w * o.g, d = o.d * o.g; return [o.x + (o.w - w) / 2, (o.d - d) / 2, o.z, w, d, o.t.h * o.g]; };
  const rectOf = o => { const [x0, y0, z0, w, d, h] = boxOf(o), q = [].concat(...[z0, z0 + h].map(z => [[x0, y0], [x0 + w, y0], [x0 + w, y0 + d], [x0, y0 + d]].map(([x, y]) => pt(x, y, z))));
    const xs = q.map(v => v[0]), ys = q.map(v => v[1]); return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }; };
  const hits = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  objs.forEach((o, i) => { o.r = rectOf(o); for (let n = 0, hit; n < I.tries && (hit = objs.slice(0, i).filter(p => hits(o.r, p.r))).length; n++) hit.forEach(p => [p, o].filter(q => q.r.w >= Math.max(p.r.w, o.r.w) * I.shrink).forEach(q => { q.g *= I.shrink; q.r = rectOf(q); })); });
  const xs = [], ys = []; (bare ? [].concat(...Pl.places.filter(p => !p.holds.length).map(p => [].concat(...faces(p.x, 0, p.z - I.slab, p.w, p.d, I.slab)))) : [[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0], [0, 0, H], [W, 0, H], [0, D, H]]).forEach(p => { const q = pt(...p); xs.push(q[0]); ys.push(q[1]); });
  objs.forEach(o => { xs.push(o.r.x, o.r.x + o.r.w); ys.push(o.r.y, o.r.y + o.r.h); });
  const l = Math.min(...xs) - I.margin, r = Math.max(...xs) + I.margin, top = Math.min(...ys) - I.margin, bot = Math.max(...ys) + I.margin;
  /* a finger's worth round every object (owner, 26 Dec: small objects hard to tap on an iPhone): an unseen tap area at least I.tap of the drawing's I.width */
  const u = I.tap * (r - l) / I.width;
  objs.forEach(o => { const r = o.r, name = String(o.t.name), shape = roomShape_(R, o.t), hw = Math.max(r.w, u), hh = Math.max(r.h, u), hit = [r.x + (r.w - hw) / 2, r.y + (r.h - hh) / 2, hw, hh];
    over.push({ key: o.key, html: pill_('obj', { attrs: { 'aria-label': name, 'data-room-name': name, 'data-room-i': o.t.i, style: 'touch-action:none;cursor:grab', 'data-room-box': [r.x, r.y, r.w, r.h].map(n1).join(' '), 'data-room-size': boxOf(o).slice(3).map(n1).join(' '), 'data-room-shape': JSON.stringify(shape), 'data-room-hit': bare ? null : hit.map(n1).join(' ') },
      html: '' + solid(boxOf(o), shape) }) });
    if (!bare) taps.push({ key: o.key, html: '<rect class="room-hit" data-room-for="' + o.t.i + '" x="' + n1(hit[0]) + '" y="' + n1(hit[1]) + '" width="' + n1(hw) + '" height="' + n1(hh) + '" fill="transparent" stroke="none"></rect>' }); });
  /* TAP AREAS BENEATH EVERY DRAWING (owner, 27 Dec: the stationery pot's tap selected the desk lamp, the dumbbells' a shelf): an object's
     finger-sized area is drawn under the whole picture, so wherever a drawing shows, the tap is what is drawn (the drawing's own order
     decides), and an area only catches the empty margin round its object. roomTapOf_ reads it. tools/checks/room-tap-order.js */
  taps.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2]).forEach(o => parts.push(o.html));
  /* painter's order from the geometry (owner, 26 Dec: the shelf above covers what stands below it): each stack, low to high, a board then what stands on it */
  keyed.concat(over).sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.key[2] - b.key[2]).forEach(o => parts.push(o.html));
  return pill_('fig', { attrs: { viewBox: [l, top, r - l, bot - top].map(n1).join(' '), 'aria-label': Pl.places.filter(p => p.holds.length).map(p => p.name + ': ' + p.holds.map(t => t.name).join(', ')).join('; ') }, html: parts.join('') }); };
/* one object alone, as its own picture for the add tags: an object on nothing, a set of shelves, a surface; only the object itself, never the
   room's floor and walls round it nor a shelf under an object (owner, 26 Dec) */
const roomOne_ = (R, t) => roomIso_({ room: { w: t.w, d: t.d, h: t.h }, places: t.shelves ? Array.from({ length: t.shelves }, (_, i) => ({ name: '', k: null, x: 0, z: i * t.h / t.shelves + ROOM_ISO_.slab, w: t.w, d: t.d, holds: [] }))
  : [{ name: '', k: null, x: 0, z: t.at || 0, w: t.w, d: t.d, holds: t.name ? [Object.assign({ i: -1 }, t)] : [] }] }, R, true);
const roomHtml_ = (R, bad) => { const said = t => pill_('row', { html: pill_('said', { attrs: { class: ['pill', 'room-say'] }, text: t }) });
  const P = roomPlaces_(R), its = R.objects || [], to = n => (n >= 1 && n <= P.length ? n - 1 : null);
  /* AS IT IS, THEN THE BEST (owner, 28 Dec: his room as it is and a better arrangement): a room whose objects say where they stand
     now (", now N") is drawn as it is first, then as arranged; fixed objects stay put in both */
  const now = P.length && its.some(o => o.now) ? roomIso_(roomPlacement_(R, roomLay_(R, P, its.map(o => (to(o.on) != null ? to(o.on) : to(o.now))))), R) + said('\u2193') : ''; /* an arrow, no words: as it is, then as it could be */
  return (bad.length ? said({ w: 'room-bad', vars: { n: bad.join(', ') } }) : '') + now + (P.length ? roomIso_(roomPlacement_(R, roomBest_(R).lay), R) : ''); };
/* every kind one can add: the example's objects, then the kinds kept only to be added (data/room.json `kinds`) */
const roomKinds_ = R => (R.objects || []).concat(R.kinds || []);
let ROOM_ = null;
const roomRoom_ = () => ROOM_ || (ROOM_ = get_('data/room.json').then(R => { if (!R) ROOM_ = null; return R; }));
/* ONE'S OWN ROOM, BY PICTURES (owner, 26 Dec: done visually, no lines typed): the room stays plain numbers (roomText_, kept in one's own
   Docket cell `room` when signed in; a guest's stay on this page) and every tap changes those numbers: an add tag adds a set of shelves, a
   surface or one of the example's kinds of object; an object dragged onto a place stays there (", on N"); the one tapped is said, and its - and +
   tags make it smaller or bigger (a set of shelves: one shelf fewer or more), its remove tag takes it away. tools/checks/room-organiser.js */
let ROOM_TEXT_ = null, ROOM_SEL_ = null, ROOM_DRAG_ = null, ROOM_SAVE_T_ = 0;
const roomOwn_ = () => { if (ROOM_TEXT_ == null) { const D = KIND_ANSWER_['docket:fetch'] || {}, c = (USER && D.todo && cellOf_(D.todo)) || {}; if (typeof c.room === 'string' && c.room.trim()) ROOM_TEXT_ = c.room; } return ROOM_TEXT_; };
const roomNow_ = R => roomParse_(roomOwn_() != null ? roomOwn_() : roomText_(R), R);
const roomName_ = (R, s) => !s ? '' : s.k === 'o' ? ((R.objects || [])[s.i] || {}).name : s.k === 'u' ? ((R.units || [])[s.i] || {}).name : ((R.surfaces || [])[s.i] || {}).name;
const roomDraw_ = (f, R) => { const o = f.querySelector('.room-out'); if (!o) return; const p = roomNow_(R), name = roomName_(p.R, ROOM_SEL_);
  if (!name) ROOM_SEL_ = null;
  o.innerHTML = roomHtml_(p.R, p.bad).replace(/<svg /g, '<svg style="display:block;width:100%;height:auto;touch-action:none" '); /* the drawing fills its pill, the card's width; a finger on it drags, never scrolls the page */
  if (ROOM_SEL_) o.querySelectorAll(ROOM_SEL_.k === 'o' ? '[data-room-i="' + ROOM_SEL_.i + '"]' : '[data-room-' + ROOM_SEL_.k + '="' + ROOM_SEL_.i + '"]').forEach(g => { g.classList.add('room-sel'); g.setAttribute('stroke-width', MEASURE_.roomSelStroke); });
  const tools = f.querySelector('.room-tools'), at = f.querySelector('.room-tapped'); if (tools) tools.hidden = !ROOM_SEL_; if (at) at.textContent = name || '\u00a0';
  const adds = f.querySelector('.room-adds'); if (adds && !adds.firstChild) { const E = (R.units || [])[0], S = (R.surfaces || [])[0], add = (a, label, html) => pill_('choice', { attrs: { class: ['pill', 'room-add'], type: 'button', 'data-room-add': a, 'aria-label': label }, html: html.replace('<svg ', '<svg style="height:var(--target);width:auto" ') });
    adds.innerHTML = [E ? add('u', E.name, roomOne_(R, { w: E.shelves[0].w, d: E.shelves[0].d, h: E.height - (E.base || 0), shelves: E.shelves.length })) : '', S ? add('s', S.name, roomOne_(R, { w: S.w, d: S.d, h: S.top || S.gap, at: S.top })) : '']
      .concat(roomKinds_(R).map((t, i) => add('o' + i, t.name, roomOne_(R, t)))).join(''); } };
const roomSet_ = (f, text) => { ROOM_TEXT_ = text; roomRoom_().then(R => { if (R && f && f.isConnected) roomDraw_(f, R); });
  if (!USER) return; clearTimeout(ROOM_SAVE_T_); ROOM_SAVE_T_ = setTimeout(() => docketCellSave_(c => { c.room = text; return c; }), MEASURE_.legoSaveMs); };
const roomEdit_ = (f, change) => roomRoom_().then(R => { if (!R) return; const p = roomNow_(R); change(p.R, R); roomSet_(f, roomText_(p.R)); });
const roomCm_ = v => Math.max(1, Math.round(v));
const roomSize_ = (r, s, up) => { const x = s.k === 'o' ? r.objects[s.i] : s.k === 'u' ? r.units[s.i] : r.surfaces[s.i]; if (!x) return;
  if (s.k === 'o') Object.keys(x).filter(a => a !== 'on' && typeof x[a] === 'number').forEach(a => { x[a] = roomCm_(up ? x[a] * MEASURE_.roomStep : x[a] / MEASURE_.roomStep); });
  else if (s.k === 'u') { const n = x.shelves.length, g = (x.height - (x.base || 0)) / n; if (up ? n >= MEASURE_.roomShelvesMax : n <= 1) return; if (up) x.shelves.push(Object.assign({}, x.shelves[0])); else x.shelves.pop(); x.height = roomCm_((x.base || 0) + g * x.shelves.length); }
  else x.w = roomCm_(up ? x.w * MEASURE_.roomStep : x.w / MEASURE_.roomStep); };
document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target; if (!t) return; const f = t.closest('form'); if (!f || !f.querySelector('.room-out')) return;
  const add = t.closest('[data-room-add]'), act = t.closest('[data-room-act]'), g = roomTapOf_(t);
  if (add) { e.preventDefault(); const a = add.getAttribute('data-room-add'); roomEdit_(f, (r, R) => { const n = k => (r[k] || []).length + 1;
      if (a === 'u') { r.units.push(JSON.parse(JSON.stringify(Object.assign({}, R.units[0], { name: R.units[0].name + ' ' + n('units') })))); ROOM_SEL_ = { k: 'u', i: r.units.length - 1 }; }
      else if (a === 's') { r.surfaces.push(Object.assign({}, R.surfaces[0], { name: R.surfaces[0].name + ' ' + n('surfaces') })); ROOM_SEL_ = { k: 'f', i: r.surfaces.length - 1 }; }
      else { r.objects.push(Object.assign({}, roomKinds_(R)[+a.slice(1)], { on: null, now: null })); ROOM_SEL_ = { k: 'o', i: r.objects.length - 1 }; } }); return; }
  if (act && ROOM_SEL_) { e.preventDefault(); const s = ROOM_SEL_, a = act.getAttribute('data-room-act');
    roomEdit_(f, r => { if (a === 'remove') { (s.k === 'o' ? r.objects : s.k === 'u' ? r.units : r.surfaces).splice(s.i, 1); ROOM_SEL_ = null; if (s.k === 'o') return;
      const P = roomPlaces_(r); r.objects.forEach(o => { if (o.on > P.length) o.on = null; }); } else roomSize_(r, s, a === 'bigger'); }); return; }
  if (!g || ROOM_DRAG_ && ROOM_DRAG_.moved) { ROOM_DRAG_ = null; return; }
  ROOM_SEL_ = g.hasAttribute('data-room-i') ? { k: 'o', i: +g.getAttribute('data-room-i') } : g.getAttribute('data-room-u') ? { k: 'u', i: +g.getAttribute('data-room-u') } : { k: 'f', i: +g.getAttribute('data-room-f') };
  roomRoom_().then(R => { if (R) roomDraw_(f, R); }); });
/* an object dragged by finger or mouse: dropped on a place (or the nearest one), it stays there */
/* WHAT A TAP IS ON: the drawn object or place under the finger, else the object whose tap area (beneath every drawing) it fell in */
const roomTapOf_ = t => { if (!t || !t.closest) return null; const g = t.closest('.room-out [data-room-name], .room-out [data-room-place]'); if (g) return g;
  const h = t.closest('.room-out .room-hit'), o = h && h.closest('.room-out'); return o ? o.querySelector('[data-room-name][data-room-i="' + h.getAttribute('data-room-for') + '"]') : null; };
document.addEventListener('pointerdown', e => { const g0 = roomTapOf_(e.target), g = g0 && g0.hasAttribute('data-room-i') ? g0 : null; ROOM_DRAG_ = g ? { i: +g.getAttribute('data-room-i'), x: e.clientX, y: e.clientY, g, moved: false } : null;
  if (g && e.pointerId != null && g.setPointerCapture) try { g.setPointerCapture(e.pointerId); } catch (x) {} });
document.addEventListener('pointermove', e => { const d = ROOM_DRAG_; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; if (Math.hypot(dx, dy) > MEASURE_.roomDragPx) d.moved = true;
  if (d.moved) d.g.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; });
document.addEventListener('pointerup', e => { const d = ROOM_DRAG_; if (!d || !d.moved) return; const o = d.g.closest('.room-out'), f = o && o.closest('form'); if (!f) return;
  const ps = [...o.querySelectorAll('[data-room-place]')]; let best = null, near = Infinity;
  ps.forEach(p => { const b = p.getBoundingClientRect(), m = Math.hypot(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY); if (m < near) { near = m; best = p; } });
  const hit = document.elementFromPoint && document.elementFromPoint(e.clientX, e.clientY), at = (e.target && e.target.closest && e.target.closest('.room-out [data-room-place]')) || (hit && hit.closest && hit.closest('.room-out [data-room-place]')) || best;
  if (at) roomEdit_(f, r => { const x = r.objects[d.i]; if (x) { x.on = +at.getAttribute('data-room-place') + 1; ROOM_SEL_ = { k: 'o', i: d.i }; } });
  setTimeout(() => { ROOM_DRAG_ = null; }, 0); });
/* a drag the browser takes back puts the object back */
document.addEventListener('pointercancel', () => { if (ROOM_DRAG_) ROOM_DRAG_.g.style.transform = ''; ROOM_DRAG_ = null; });
/* THE ROOM ORGANISER IS A TASK (owner, 25 Dec; 26 Dec: done visually): its drawing first, the whole card wide, in a pill like every other
   object; the one tapped said with its -, + and remove tags; the add tags, each a picture; then walk-round photos, kept (js/room-photos.js), and the plain truth that
   recognising objects from them is not built (no AI, owner 28 Dec). No lines to type, no how-to words. */
const roomSaid_ = () => (typeof ROOM_BUILT_ === 'string' ? ROOM_BUILT_ : ''); /* the last build's answer (js/room-photos.js), once loaded */
function roomTask_(x) { /* a function, not a const: card_ finds an activity's `draw` on the page's global object */
  lazyJs_(); /* the photos' builder (js/room-photos.js, @lazy) asked for now: never in the first screen's bytes */
  roomRoom_().then(R => { if (R) document.querySelectorAll('form .room-out').forEach(o => { if (!o.firstChild) roomDraw_(o.closest('form'), R); }); });
  const act = (a, t, w) => pill_('choice', { attrs: { class: 'pill', type: 'button', 'data-room-act': a, 'aria-label': sayRaw_({ w }) }, text: t });
  return pill_('form', { html: [pill_('body', { attrs: { class: ['pill', 'room-out'], style: 'display:block' } }),
    pill_('row', { attrs: { class: 'room-tools', hidden: true }, html: [pill_('said', { attrs: { class: ['pill', 'room-tapped'], 'aria-live': 'polite' }, html: '&nbsp;' }), act('smaller', '\u2212', 'room-smaller'), act('bigger', '+', 'room-bigger'), act('remove', '\u00d7', 'remove')] }),
    pill_('row', { attrs: { class: 'room-adds' }, html: '' }), photoRow_(x),
    pill_('row', { html: [pill_('said', { attrs: { class: 'pill' }, text: sayRaw_({ w: 'room-from-photos' }) }), pill_('said', { attrs: { class: ['pill', 'room-built'], 'aria-live': 'polite', hidden: !roomSaid_() }, text: roomSaid_() })] })] });
}
