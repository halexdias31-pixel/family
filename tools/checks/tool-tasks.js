/* @family. — tools/checks/tool-tasks.js TOOLS ARE TASKS (owner, 13 Dec; 25 Dec: the LEGO check and the room organiser are tasks, not tool
   screens). As a guest at Task › Tool, each drawn by the one card_ (its activity's `draw`): the Speed reader shows typed text one word at a time.
   The LEGO check card has a set number (42213 named from data/lego-sets.json), a photo tag whose photos become tags with a progress tag
   "Photo n of m", a weight box whose typed weight closes a batch at the resolution it was typed in (184 g: to 1 g; 0.18 kg: to 0.01 kg), and a
   result that says more photos are needed while not sure (no % and no missing pieces: never a made-up result; tools/checks/lego-check.js
   proves the sure case); no parts list, no checklist. The Room
   organiser card has the same photo tag, says recognition is not built yet, names a line not understood, and draws an isometric view
   (polygons) where the heavy books are on the lowest shelf and every thing is a picture, never words (owner, 25 Dec: "the text is covering
   everything; use pictures"): no text drawn in the view; each thing an OpenMoji picture, never a plain box (owner, 26 Dec: one its words name, else its group's, else the generic package); no two things' outlines
   overlapping; each picture one the source's own words name (Printer a picture annotated "printer", Computer "computer", the Portuguese
   "Impressora" the printer's picture through CLDR's label), its name on tap, and the pictures' licence said.
   Gmail sync (settings.json gmailSync.on, off) is not shown. Planted breaks: each of those undone. */
'use strict';
const NOT_YET = /not built yet/, MORE = /More photos needed/;
const PLANTS = {
  whole: t => t.replace('w[i % w.length]', "w.join(' ')"),
  progress: t => t.replace("if (at) at.textContent = sayRaw_({ w: 'photo-n-of', vars: { n, m } });", ''),
  res: t => t.replace("r = Math.pow(10, -((m[2] || '').length));", 'r = 1;'),
  fake: t => t.replace("text: { w: 'lego-more-photos' }", "text: '100%'"),
  heavy: t => t.replace('f: ({ L }) => L.reduce((n, l) => n + l.kg * l.top / 100, 0) }', 'f: () => 0 }'),
  bad: t => t.replace('bad.push(i + 1); });', '});'),
  overlap: t => t.replace('for (let n = 0, hit; n < I.tries && (hit = objs.slice(0, i)', 'for (let n = 0, hit; n < 0 && (hit = objs.slice(0, i)'),
  text: t => t.replace('keyed.sort((a, b) => a.key - b.key).forEach(o => parts.push(o.html));', "keyed.sort((a, b) => a.key - b.key).forEach(o => parts.push(o.html)); parts.push(pill_('svg-text', { attrs: { x: 0, y: 0 }, text: 'Printer' }));"),
  dropped: t => t.replace('objs.forEach(o => { const r = o.r, name', 'objs.slice(1).forEach(o => { const r = o.r, name'),
  cover: t => t.replace('else if (hit.length === forms.length && extra.every', 'else if (extra.every'),
  elsewhere: t => t.replace('extra.every(w => (uses[w] || 0) <= 1)', 'true'),
  tagsOnly: t => t.replace('if (!s) return; forms.forEach', 'forms.forEach'),
  wholeFirst: t => t.replace('s = Math.max(s, ROOM_ISO_.word + 1 / ts.length)', 's = Math.max(s, ROOM_ISO_.whole + 2)'),
  footprint: t => t.replace('(o.w + o.d) * I.c / 2) * k, LEAST)', '0) * k, LEAST)'),
  least: t => t.replace('(o.w + o.d) * I.c / 2) * k, LEAST)', '(o.w + o.d) * I.c / 2) * k, 0)'),
  boxed: t => t.replace("|| roomIconFind_(ROOM_ISO_.any, X);", ';'),
  keywords: t => t.replace('const h = roomIconFind_(n, X);', 'const h = X && X.icons[0] && X.icons[0][0];'),
};
const ROOM_LINES = 'shelves Bookcase: 3 x 70 x 30, 150 tall\nsurface Desk: 120 x 60 at 75\nnot a line\nBooks: 60 x 20 x 25 heavy weekly\nLamp: 15 x 15 x 40 light daily\nA very long name for a desk lamp: 15 x 15 x 40 light daily\nLaptop: 35 x 25 x 3 light daily\nPrinter: 45 x 35 x 25 heavy weekly\nComputer: 40 x 20 x 40 medium daily\nImpressora: 40 x 30 x 20 medium rarely\nXqzv: 20 x 20 x 20 light rarely';
const THINGS = ['Books', 'Lamp', 'A very long name for a desk lamp', 'Laptop', 'Printer', 'Computer', 'Impressora', 'Xqzv'];
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(async lines => {
    const xs = stuffTasksBuild_(), ids = xs.filter(x => categorySay_(x).say === 'Use').map(x => x.id);
    const sp = xs.find(x => x.activity === 'speedReader'), lg = xs.find(x => x.activity === 'legoVerifier'), rm = xs.find(x => x.activity === 'roomOrganiser');
    const at = document.querySelector('#s-stuff'); at.innerHTML = (sp ? card_(sp, null, false, xs, xs) : '') + (lg ? card_(lg, null, false, xs, xs) : '') + (rm ? card_(rm, null, false, xs, xs) : '');
    const html = at.innerHTML, q = s => at.querySelector(s), tx = s => ((q(s) || {}).textContent || '').trim(), wait = async ok => { for (let i = 0; i < 50 && !ok(); i++) await new Promise(r => setTimeout(r, 100)); };
    const fire = (b, v, ev) => { if (b) { b.value = v; b.dispatchEvent(new Event(ev || 'input', { bubbles: true })); } };
    fire(q('.speed-box'), 'north south east');
    const seen = new Set(); for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 100)); seen.add(tx('.speed-out')); }
    fire(q('.lego-set'), '42213'); await wait(() => /\S/.test(tx('.lego-name'))); const name = tx('.lego-name');
    const lf = q('.lego-set') && q('.lego-set').closest('form'), ph = lf && lf.querySelector('.task-photos');
    if (ph) photosTaken_(ph, ['a.jpg', 'b.jpg'].map(n => Object.assign(new Blob([new Uint8Array([255, 216, 255])], { type: 'image/jpeg' }), { name: n })));
    await wait(() => /2\D+2/.test(((lf && lf.querySelector('.photo-at')) || {}).textContent || ''));
    const progress = ((lf && lf.querySelector('.photo-at')) || {}).textContent || '', tags = lf ? lf.querySelectorAll('.photo-tags .pill').length : 0;
    fire(q('.lego-weight'), '184 g', 'change'); fire(q('.lego-weight'), '0.18 kg', 'change');
    const batches = [...((lf && lf.querySelectorAll('.lego-batches .pill')) || [])].map(b => b.textContent.trim()), tagsAfter = lf ? lf.querySelectorAll('.photo-tags .pill').length : -1, result = tx('.task-result');
    const rf = q('.room-text') && q('.room-text').closest('form');
    await wait(() => q('.room-text') && q('.room-text').value && q('.room-out polygon'));
    fire(q('.room-text'), lines); await wait(() => /Xqzv/.test((q('.room-fig') || {}).getAttribute ? q('.room-fig').getAttribute('aria-label') : ''));
    await new Promise(r => setTimeout(r, 400));
    await wait(() => q('.room-fig [data-room-pic]'));
    const fig = q('.room-fig'), vb = fig ? fig.getAttribute('viewBox').split(' ').map(Number) : [0, 0, 0, 0];
    const things = fig ? [...fig.querySelectorAll('[data-room-name]')].map(g => { const p = g.querySelector('svg.room-pic'); return { name: g.getAttribute('data-room-name'), aria: g.getAttribute('aria-label'), hex: g.getAttribute('data-room-pic'), by: g.getAttribute('data-room-by'),
      box: (g.getAttribute('data-room-box') || '').split(' ').map(Number), pic: p ? ['x', 'y', 'width', 'height'].map(a => +p.getAttribute(a)) : null, drawn: !!(p && p.querySelector('*')), faces: g.querySelectorAll('polygon').length }; }) : [];
    const texts = fig ? fig.querySelectorAll('text, foreignObject').length : -1, label = fig ? fig.getAttribute('aria-label') : '';
    const X = await get_('data/room-icons/index.json'), finds = {}; ['Chargers box', 'Gym kit', 'Mug', 'Monitor', 'Bed', 'Lamp', 'Computer', 'Plant'].forEach(n => { const h = roomIconFind_(n, X), e = h && X.icons.find(r => r[0] === h); finds[n] = e ? e[1] : null; });
    const one = (h, least) => { const d = document.createElement('div'); d.innerHTML = roomIso_({ room: { w: 300, d: 120, h: 150 }, places: [{ name: 'Desk', x: 0, z: 75, w: 120, d: 60, holds: [{ name: 'Laptop', w: 35, d: 25, h }] }] }, { Laptop: { hex: '1F4BB', svg: '<g></g>', box: '0 0 72 72' } }, least); return +((d.querySelector('[data-room-box]') || { getAttribute: () => '0 0 0' }).getAttribute('data-room-box').split(' ')[2]); };
    const sizes = { flat: one(2, 0), tall: one(30, 0), least: one(2, 44) };
    const pr = fig && fig.querySelector('[data-room-name="Printer"]'); if (pr) pr.dispatchEvent(new MouseEvent('click', { bubbles: true })); const tapped = tx('.room-tapped');
    const roomNote = rf ? rf.textContent : '', roomPhotos = !!(rf && rf.querySelector('.task-photos')), polys = fig ? fig.querySelectorAll('polygon').length : 0;
    return { ids, html: html.slice(0, 4000), seen: [...seen], name, progress, tags, batches, tagsAfter, result, roomNote: roomNote.slice(0, 3000), roomPhotos, polys, vb, things, texts, label, tapped, finds, sizes };
  }, ROOM_LINES);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'whole', 'progress', 'res', 'fake', 'heavy', 'bad', 'overlap', 'text', 'dropped', 'keywords', 'cover', 'elsewhere', 'tagsOnly', 'wholeFirst', 'footprint', 'least', 'boxed'];
function faults(read, plant) {
  const out = [];
  if (JSON.parse(read('data/settings/settings.json')).gmailSync.on !== false) out.push('Gmail sync is not switched off (settings.json gmailSync.on)');
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return out.concat(['the page did not open: ' + ((g && g.error) || '')]);
  ['speed-reader', 'lego-verifier', 'room-organiser'].forEach(id => { if (g.ids.indexOf(id) === -1) out.push('no ' + id + ' task under Task › Tool for a guest (' + g.ids.join() + ')'); });
  if (g.ids.indexOf('gmail-sync') !== -1) out.push('gmail-sync is shown to a guest');
  if (!/speed-box/.test(g.html) || !/task-photos/.test(g.html) || !/lego-weight/.test(g.html)) out.push('a task is not drawn through the one card_ with its photo tag and weight box');
  if (/lego-parts|lego-found|lego-list/.test(g.html)) out.push('the old LEGO tool screen (parts list or checklist) is still drawn');
  if (!['north', 'south', 'east'].every(w => g.seen.indexOf(w) !== -1) || g.seen.some(s => /\s/.test(s))) out.push('the speed reader does not show one word at a time: ' + JSON.stringify(g.seen));
  if (g.name !== 'LEGO Technic Ford Bronco SUV') out.push('set 42213 is not named: "' + g.name + '"');
  if (g.tags !== 2 || !/\b2\b.*\b2\b/.test(g.progress)) out.push('two photos are not two tags with the progress "Photo 2 of 2": ' + g.tags + ' tags, "' + g.progress + '"');
  const [b1, b2] = g.batches || [];
  if ((g.batches || []).length !== 2 || !/^Batch 1: 184 g, to within 1 g$/.test(b1 || '') || !/^Batch 2: 0[.,]18 kg, to within 0[.,]01 kg$/.test(b2 || '')) out.push('typed weights do not close batches at their resolution: ' + JSON.stringify(g.batches));
  if (g.tagsAfter !== 0) out.push('a closed batch keeps its photo tags (' + g.tagsAfter + ')');
  if (!MORE.test(g.result) || /%|\bmissing\b|\bcomplete\b/i.test(g.result)) out.push('the LEGO result does not say more photos are needed, or shows a result: "' + g.result + '"');
  if (!NOT_YET.test(g.roomNote) || !g.roomPhotos) out.push('the room card has no photo tag or does not say recognition is not built yet');
  if (!/not understood: 3(?!\d)/.test(g.roomNote)) out.push('a room line not understood is not named: ' + g.roomNote.slice(-300));
  if (!(g.polys > 10)) out.push('the room is not drawn as an isometric view (' + g.polys + ' faces)');
  const lowShelf = /(?:^|; )Bookcase 3: ([^;]*)/.exec(g.label || '');
  if (!lowShelf || !/\bBooks\b/.test(lowShelf[1])) out.push('the heavy books are not on the lowest shelf: ' + g.label);
  const T = g.things || [], [vx, vy, vw, vh] = g.vb || [0, 0, 0, 0];
  if (g.texts !== 0) out.push('text is drawn in the room view (' + g.texts + ' text elements): every thing is a picture, never words');
  const missing = THINGS.filter(n => !T.some(x => x.name === n && x.aria === n && x.drawn && x.pic));
  if (missing.length) out.push('a thing is not a picture (a plain box, or no name for a screen reader): ' + JSON.stringify(missing));
  const X = JSON.parse(read('data/room-icons/index.json')), row = {}; X.icons.forEach(e => { row[e[0]] = e; });
  const words = s => String(s || '').toLowerCase().split(/[\s,.:;()-]+/).filter(Boolean).map(w => w.replace(/s$/, ''));
  [['Printer', 'printer'], ['Computer', 'computer'], ['Impressora', 'printer'], ['Books', 'book']].forEach(([n, w]) => { const x = T.find(y => y.name === n), e = x && row[x.hex];
    if (!e || words(e[1]).indexOf(w) === -1) out.push(n + ' is not drawn as a picture the source annotates "' + w + '": ' + (e ? e[1] : x && x.hex)); });
  T.filter(x => x.hex && x.by === 'name').forEach(x => { const e = row[x.hex]; if (!e || !words(x.name).some(w => words(e[1]).concat(words(e[3])).indexOf(w) !== -1)) out.push('the picture for ' + x.name + ' is not one the source\'s words name: ' + (e ? e[1] : x.hex)); });
  const xq = T.find(x => x.name === 'Xqzv'); if (!xq || !xq.hex || xq.by !== 'kind' || !xq.drawn || !xq.pic) out.push('a thing whose words name no picture is not drawn as the generic picture: ' + JSON.stringify(xq && { hex: xq.hex, by: xq.by, faces: xq.faces }));
  T.filter(x => x.pic).forEach(x => { if (x.pic.some((v, i) => Math.abs(v - x.box[i]) > 0.2)) out.push('a picture is not drawn where its outline is: ' + x.name); });
  const hit = T.filter(a => T.some(b => b !== a && a.box[0] < b.box[0] + b.box[2] - 0.2 && b.box[0] < a.box[0] + a.box[2] - 0.2 && a.box[1] < b.box[1] + b.box[3] - 0.2 && b.box[1] < a.box[1] + a.box[3] - 0.2)).map(x => x.name);
  if (hit.length) out.push('things in the room view overlap: ' + JSON.stringify(hit));
  if (T.some(x => x.box[0] < vx - 0.2 || x.box[1] < vy - 0.2 || x.box[0] + x.box[2] > vx + vw + 0.2 || x.box[1] + x.box[3] > vy + vh + 0.2)) out.push('a thing is cut by the view');
  const F = g.finds || {};
  [['Chargers box', 'bento box'], ['Gym kit', 'first aid kit'], ['Mug', 'beer mug']].forEach(([n, bad]) => { if (F[n] === bad) out.push(n + ' is drawn as "' + bad + '": a longer name with a word the object does not have, or one the source uses for another thing'); });
  if (F.Monitor) out.push('Monitor has a picture by tags alone: "' + F.Monitor + '"');
  if (F.Bed !== 'bed') out.push('a name the object covers whole is not picked first: Bed -> "' + F.Bed + '"');
  if (F.Computer !== 'desktop computer' || F.Plant !== 'potted plant') out.push('a longer name holding every word of the object is not picked: Computer -> "' + F.Computer + '", Plant -> "' + F.Plant + '"');
  const Z = g.sizes || {};
  if (!(Z.flat > 0) || Z.flat < Z.tall * 0.5) out.push('a flat object is drawn by its height, not its footprint: ' + JSON.stringify(Z));
  if (!(Z.least >= 44 - 0.2)) out.push('a lone picture is drawn smaller than one fingertip: ' + JSON.stringify(Z));
  if (g.tapped !== 'Printer') out.push('a thing tapped does not say its name under the view: "' + g.tapped + '"');
  if (!/OpenMoji \(CC BY-SA 4\.0\)/.test(g.roomNote)) out.push('the pictures\' licence (OpenMoji, CC BY-SA 4.0) is not said under the view');
  if (!/CC BY-SA 4\.0/.test(read('data/room-icons/LICENSE.md'))) out.push('data/room-icons/LICENSE.md does not give the pictures\' licence');
  return out;
}
module.exports = {
  fail: 'a task under Task › Tool does not do its job end to end',
  pass: 'Speed reader one word at a time; the LEGO check task takes photos (tags, Photo 2 of 2), closes batches by typed weight at its resolution, and shows no result while not sure; the Room organiser task places the room heavy-low in an isometric view, every thing a picture the source\'s words name (or a plain box), no text, apart, uncut, its name on tap; Gmail sync not shown',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  MORE, /* the LEGO card's "more photos needed", read by tools/checks/lego-check.js too */
  breaks: [{ what: 'the whole text at once', p: 'whole' }, { what: 'no progress tag', p: 'progress' }, { what: 'resolution ignored', p: 'res' }, { what: 'a made-up result', p: 'fake' }, { what: 'the heavy-low rule gone', p: 'heavy' }, { what: 'bad room lines ignored', p: 'bad' }, { what: 'things left overlapping', p: 'overlap' }, { what: 'text drawn over the room', p: 'text' }, { what: 'a thing not drawn', p: 'dropped' }, { what: 'a picture not picked by the source\'s words', p: 'keywords' }, { what: 'Gym kit as first aid kit (not every word)', p: 'cover' }, { what: 'Mug as beer mug (a word naming another thing)', p: 'elsewhere' }, { what: 'a picture by tags alone', p: 'tagsOnly' }, { what: 'a longer name before the whole one', p: 'wholeFirst' }, { what: 'sized by height only', p: 'footprint' }, { what: 'no fingertip minimum', p: 'least' }, { what: 'a thing with no picture of its own left a plain box', p: 'boxed' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('tool-tasks: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(read, b.p).length > 0]); caught.filter(c => !c[1]).forEach(c => console.error('tool-tasks: not caught: ' + c[0]));
  const ok = !f.length && caught.every(c => c[1]); console.log('tool-tasks: ' + (ok ? 'PASS' : 'FAIL')); process.exit(ok ? 0 : 1);
}
