/* @family. — tools/checks/tool-tasks.js TOOLS ARE TASKS (owner, 13 Dec; 25 Dec: the LEGO check and the room organiser are tasks, not tool
   screens). As a guest at Task › Tool, each drawn by the one card_ (its activity's `draw`): the Speed reader shows typed text one word at a time.
   The LEGO check card has a set number (42213 named from data/lego-sets.json), a photo tag whose photos become tags with a progress tag
   "Photo n of m", a weight box whose typed weight closes a batch at the resolution it was typed in (184 g: to 1 g; 0.18 kg: to 0.01 kg), and a
   result that says more photos are needed while not sure (no % and no missing pieces: never a made-up result; tools/checks/lego-check.js
   proves the sure case); no parts list, no checklist. The Room
   organiser card has the same photo tag, says recognition is not built yet, names a line not understood, and draws an isometric view
   (polygons) where the heavy books are on the lowest shelf and every label sits on its own ground, inside the view, overlapping no other.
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
  overlap: t => t.replace('for (let n = 0; n < I.tries && boxes.some(', 'for (let n = 0; n < 0 && boxes.some('),
  ground: t => t.replace("boxes.forEach(b => parts.push(pill_('rect', { attrs: { class: 'room-label',", "boxes.forEach(b => parts.push(pill_('rect', { attrs: { class: 'room-none',"),
};
const ROOM_LINES = 'shelves Bookcase: 3 x 70 x 30, 150 tall\nnot a line\nBooks: 60 x 20 x 25 heavy weekly\nLamp: 15 x 15 x 40 light daily\nA very long name for a desk lamp: 15 x 15 x 40 light daily\nLaptop: 35 x 25 x 3 light daily';
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Tools', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(async lines => {
    const xs = stuffTasksBuild_(), ids = xs.filter(x => categorySay_(x).say === 'Tools').map(x => x.id);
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
    fire(q('.room-text'), lines); await wait(() => /Laptop/.test((q('.room-fig') || {}).getAttribute ? q('.room-fig').getAttribute('aria-label') : ''));
    await new Promise(r => setTimeout(r, 400));
    /* the view itself, also on a placement whose two places stand at one spot (their labels would fall on each other) */
    const same = typeof roomIso_ === 'function' ? roomIso_({ room: { w: 100, d: 90, h: 150 }, places: [{ name: 'Shelf A', x: 0, z: 50, w: 60, d: 30, holds: [{ name: 'Mug', w: 10, d: 10, h: 10 }] }, { name: 'Shelf B', x: 0, z: 50, w: 60, d: 30, holds: [{ name: 'Cup', w: 10, d: 10, h: 10 }] }] }) : '';
    const read = fig => { const vb = fig ? fig.getAttribute('viewBox').split(' ').map(Number) : [0, 0, 0, 0];
    const labels = fig ? [...fig.querySelectorAll('text')].map(t => { const s = parseFloat((/font-size:([\d.]+)/.exec(t.getAttribute('style') || '') || [])[1]) || 0, w = t.textContent.length * 0.6 * s, cx = +t.getAttribute('x'), cy = +t.getAttribute('y'), g = t.previousElementSibling;
      const G = g && g.tagName === 'rect' && g.classList.contains('room-label') ? { x: +g.getAttribute('x'), y: +g.getAttribute('y'), w: +g.getAttribute('width'), h: +g.getAttribute('height') } : null;
      return { text: t.textContent, ground: !!G && G.x <= cx - w / 2 + 0.2 && cx + w / 2 <= G.x + G.w + 0.2 && G.y <= cy - s / 2 + 0.2 && cy + s / 2 <= G.y + G.h + 0.2, G }; }) : [];
    return { vb, labels }; };
    const fig = q('.room-fig'), { vb, labels } = read(fig), d = document.createElement('div'); d.innerHTML = same; const two = read(d.firstElementChild);
    const roomNote = rf ? rf.textContent : '', roomPhotos = !!(rf && rf.querySelector('.task-photos')), polys = fig ? fig.querySelectorAll('polygon').length : 0;
    return { ids, html: html.slice(0, 4000), seen: [...seen], name, progress, tags, batches, tagsAfter, result, roomNote: roomNote.slice(0, 600), roomPhotos, polys, vb, labels, two };
  }, ROOM_LINES);
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'whole', 'progress', 'res', 'fake', 'heavy', 'bad', 'overlap', 'ground'];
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
  if (!/not understood: 2(?!\d)/.test(g.roomNote)) out.push('a room line not understood is not named: ' + g.roomNote.slice(0, 200));
  if (!(g.polys > 10)) out.push('the room is not drawn as an isometric view (' + g.polys + ' faces)');
  const low = (g.labels || []).find(l => /^Bookcase 3:/.test(l.text));
  if (!low || !/Books/.test(low.text)) out.push('the heavy books are not on the lowest shelf: ' + JSON.stringify((g.labels || []).map(l => l.text)));
  [{ vb: g.vb, labels: g.labels }, g.two || { vb: [0, 0, 0, 0], labels: [] }].forEach(V => {
  const L = V.labels || [], [vx, vy, vw, vh] = V.vb;
  if (!L.length || L.some(l => !l.ground)) out.push('a room label is not on its own ground (a line can cross it): ' + JSON.stringify(L.filter(l => !l.ground).map(l => l.text)));
  if (L.some(l => l.G && (l.G.x < vx - 0.2 || l.G.y < vy - 0.2 || l.G.x + l.G.w > vx + vw + 0.2 || l.G.y + l.G.h > vy + vh + 0.2))) out.push('a room label is cut by the view');
  const hit = L.filter(a => a.G && L.some(b => b !== a && b.G && a.G.x < b.G.x + b.G.w - 0.2 && b.G.x < a.G.x + a.G.w - 0.2 && a.G.y < b.G.y + b.G.h - 0.2 && b.G.y < a.G.y + a.G.h - 0.2)).map(l => l.text);
  if (hit.length) out.push('room labels overlap: ' + JSON.stringify(hit));
  });
  return out;
}
module.exports = {
  fail: 'a task under Task › Tool does not do its job end to end',
  pass: 'Speed reader one word at a time; the LEGO check task takes photos (tags, Photo 2 of 2), closes batches by typed weight at its resolution, and shows no result while not sure; the Room organiser task places the room heavy-low in an isometric view, every label on its own ground, uncut and apart; Gmail sync not shown',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  MORE, /* the LEGO card's "more photos needed", read by tools/checks/lego-check.js too */
  breaks: [{ what: 'the whole text at once', p: 'whole' }, { what: 'no progress tag', p: 'progress' }, { what: 'resolution ignored', p: 'res' }, { what: 'a made-up result', p: 'fake' }, { what: 'the heavy-low rule gone', p: 'heavy' }, { what: 'bad room lines ignored', p: 'bad' }, { what: 'labels left overlapping', p: 'overlap' }, { what: 'labels without ground', p: 'ground' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('tool-tasks: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(read, b.p).length > 0]); caught.filter(c => !c[1]).forEach(c => console.error('tool-tasks: not caught: ' + c[0]));
  const ok = !f.length && caught.every(c => c[1]); console.log('tool-tasks: ' + (ok ? 'PASS' : 'FAIL')); process.exit(ok ? 0 : 1);
}
