/* @family. — tools/checks/tool-tasks.js TOOLS ARE TASKS (owner, 13 Dec; 25 Dec: the LEGO check and the room organiser are tasks, not tool
   screens). As a guest at Task › Tool, each drawn by the one card_ (its activity's `draw`): the Speed reader shows typed text one word at a time.
   The LEGO check card has a set number (42213 named from data/lego-sets.json), a photo tag whose photos become tags with a progress tag
   "Photo n of m", a weight box whose typed weight closes a batch at the resolution it was typed in (184 g: to 1 g; 0.18 kg: to 0.01 kg), and a
   result that says its best guess is 0% sure while nothing is read yet (no % and no missing pieces: never a made-up result; tools/checks/lego-check.js
   proves the sure case); no empty set-name pill while no set is typed; no parts list, no checklist. The Room
   organiser card is proven by tools/checks/room-organiser.js.
   Gmail sync (settings.json gmailSync.on, off) is not shown. Planted breaks: each of those undone. */
'use strict';
const MORE = /Best guess, \d+% sure/;
const PLANTS = {
  whole: t => t.replace('S.w[S.i % S.w.length]', "S.w.join(' ')"),
  progress: t => t.replace("at.textContent = sayRaw_({ w: 'photo-n-of', vars: { n: k, m } });", ''),
  res: t => t.replace("r = Math.pow(10, -((m[2] || '').length));", 'r = 1;'),
  fake: t => t.replace("text: { w: 'lego-more-photos', vars: { c: '0' } }", "text: '100%'"),
  repaint: t => t.replace('if (lego) Promise.resolve().then(send).catch(() => null); else entry_(send);', 'entry_(send);'),
  pill: t => t.replace('nm.hidden = !t;', ''),
  unkept: t => t.replace(".then(d => keep(i, d, 'image/jpeg'))", ''),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Use', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(async () => {
    const xs = stuffTasksBuild_(), ids = xs.filter(x => categorySay_(x).say === 'Use').map(x => x.id);
    const sp = xs.find(x => x.activity === 'speedReader'), lg = xs.find(x => x.activity === 'legoVerifier'), rm = xs.find(x => x.activity === 'roomOrganiser');
    const at = document.querySelector('#s-stuff'); at.innerHTML = (sp ? card_(sp, null, false, xs, xs) : '') + (lg ? card_(lg, null, false, xs, xs) : '') + (rm ? card_(rm, null, false, xs, xs) : '');
    const html = at.innerHTML, q = s => at.querySelector(s), tx = s => ((q(s) || {}).textContent || '').trim(), wait = async ok => { for (let i = 0; i < 50 && !ok(); i++) await new Promise(r => setTimeout(r, 100)); };
    const fire = (b, v, ev) => { if (b) { b.value = v; b.dispatchEvent(new Event(ev || 'input', { bubbles: true })); } };
    fire(q('.speed-box'), 'north south east');
    const seen = new Set(); for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 100)); seen.add(tx('.speed-out')); }
    const nameHid0 = !!(q('.lego-name') || {}).hidden;
    fire(q('.lego-set'), '42213'); await wait(() => /\S/.test(tx('.lego-name'))); const name = tx('.lego-name'), nameShown = !(q('.lego-name') || {}).hidden;
    fire(q('.lego-set'), ''); await wait(() => (q('.lego-name') || {}).hidden); const nameHid1 = !!(q('.lego-name') || {}).hidden; fire(q('.lego-set'), '42213'); await wait(() => /\S/.test(tx('.lego-name')));
    const lf = q('.lego-set') && q('.lego-set').closest('form'), ph = lf && lf.querySelector('.task-photos');
    if (ph) photosTaken_(ph, ['a.jpg', 'b.jpg'].map(n => Object.assign(new Blob([new Uint8Array([255, 216, 255])], { type: 'image/jpeg' }), { name: n })));
    await wait(() => /2\D+2/.test(((lf && lf.querySelector('.photo-at')) || {}).textContent || ''));
    const progress = ((lf && lf.querySelector('.photo-at')) || {}).textContent || '', tags = lf ? lf.querySelectorAll('.photo-tags .pill').length : 0;
    fire(q('.lego-weight'), '184 g', 'change'); fire(q('.lego-weight'), '0.18 kg', 'change');
    const batches = [...((lf && lf.querySelectorAll('.lego-batches .pill')) || [])].map(b => b.textContent.trim()), tagsAfter = lf ? lf.querySelectorAll('.photo-tags .pill').length : -1, result = tx('.task-result');
    /* THE PHOTOS KEPT (27 Dec: none of the owner's reached the task files folder): signed in, each photo is sent once to the file door as a JPEG
       (made small first: js/room-photos.js roomShrink_; this page has no canvas, so the bytes go as they are) */
    const sent = []; USER = { personId: 'p-walk' }; const api0 = window.api; window.api = b => { if (!(b && b.what === 'file')) return api0(b); sent.push(b.mime); return Promise.resolve({}); };
    const Img = window.Image; window.Image = function () { const i = new Img(); let s = ''; Object.defineProperty(i, 'src', { set(v) { s = v; if (/^data:image\/jpeg/.test(v)) setTimeout(() => i.onload && i.onload()); }, get() { return s; } }); return i; };
    let painted = 0; const paint0 = window.paint; window.paint = (...a) => { painted++; return paint0(...a); };
    const lf2 = (() => { const d = document.createElement('div'); d.innerHTML = card_(lg, null, false, xs, xs); return d.querySelector('.lego-set').closest('form'); })();
    photosTaken_(lf2.querySelector('.task-photos'), ['c.jpg', 'd.jpg'].map(n => Object.assign(new Blob([new Uint8Array([255, 216, 255])], { type: 'image/jpeg' }), { name: n })));
    await wait(() => sent.length >= 2); await new Promise(r => setTimeout(r, 300)); USER = null; window.paint = paint0;
    return { ids, html: html.slice(0, 4000), seen: [...seen], sent, painted, name, nameHid0, nameShown, nameHid1, progress, tags, batches, tagsAfter, result };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'whole', 'progress', 'res', 'fake', 'unkept', 'repaint', 'pill'];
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
  if (!g.nameHid0 || !g.nameShown || !g.nameHid1) out.push('the set name pill is drawn empty with no set typed (an empty round button; a walk, 31 Dec): ' + [g.nameHid0, g.nameShown, g.nameHid1]);
  if (g.name !== 'LEGO Technic Ford Bronco SUV') out.push('set 42213 is not named: "' + g.name + '"');
  if (g.tags !== 2 || !/\b2\b.*\b2\b/.test(g.progress)) out.push('two photos are not two tags with the progress "Photo 2 of 2": ' + g.tags + ' tags, "' + g.progress + '"');
  const [b1, b2] = g.batches || [];
  if ((g.batches || []).length !== 2 || !/^Batch 1: 184 g, to within 1 g$/.test(b1 || '') || !/^Batch 2: 0[.,]18 kg, to within 0[.,]01 kg$/.test(b2 || '')) out.push('typed weights do not close batches at their resolution: ' + JSON.stringify(g.batches));
  if ((g.sent || []).length !== 2 || g.sent.some(m => m !== 'image/jpeg')) out.push('two LEGO photos are not each kept once as a JPEG (the file door): ' + JSON.stringify(g.sent));
  if (g.painted) out.push('keeping the LEGO photos repaints the screen (' + g.painted + '), so the card being checked is drawn again and its photos lost');
  if (g.tagsAfter !== 0) out.push('a closed batch keeps its photo tags (' + g.tagsAfter + ')');
  if (!MORE.test(g.result) || /\d% complete|\bmissing\b|\bcomplete\b/i.test(g.result)) out.push('the LEGO result does not say its best guess so far, or shows a made-up result: "' + g.result + '"');
  return out;
}
module.exports = {
  fail: 'a task under Task › Tool does not do its job end to end',
  pass: 'Speed reader one word at a time; the LEGO check task takes photos (tags, Photo 2 of 2), closes batches by typed weight at its resolution, and shows no result before anything is read; the Room organiser listed (proven by tools/checks/room-organiser.js); Gmail sync not shown',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  MORE, /* the LEGO card's "Best guess, N% sure", read by tools/checks/lego-check.js too */
  breaks: [{ what: 'the whole text at once', p: 'whole' }, { what: 'no progress tag', p: 'progress' }, { what: 'resolution ignored', p: 'res' }, { what: 'a made-up result', p: 'fake' }, { what: 'LEGO photos never kept', p: 'unkept' }, { what: 'keeping LEGO photos repaints the card', p: 'repaint' }, { what: 'an empty set-name pill', p: 'pill' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('tool-tasks: ' + x));
  const caught = module.exports.breaks.map(b => [b.what, faults(read, b.p).length > 0]); caught.filter(c => !c[1]).forEach(c => console.error('tool-tasks: not caught: ' + c[0]));
  const ok = !f.length && caught.every(c => c[1]); console.log('tool-tasks: ' + (ok ? 'PASS' : 'FAIL')); process.exit(ok ? 0 : 1);
}
