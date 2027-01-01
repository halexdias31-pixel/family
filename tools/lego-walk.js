/* @family. — tools/lego-walk.js THE LEGO CARD WITH A REAL PHOTO, ON A PHONE (owner photos of 42218, 31 Dec: on the live card every photo was
   followed by "Photo 1 was left out: the pieces' size could not be told", though each was read). In a real headless chromium as an iPhone, a
   guest opens the LEGO card of the served build, types a made-up set and uploads one made-up photo: three red 2 x 4 bricks on cardboard and a
   blue lump no part fits. The LEGO data is made up here too (one colour pair, the set T-1 of three bricks, one reference measured from a brick
   painted alone by js/lego-recog.js itself). The card must say the photo's own share ("Photo 1 of 1"), the set typed (three bricks and a plate) 75% complete, not the
   three-brick set a guess would pick, and never
   that the photo was left out. The screen is drawn again while the photo is read. Planted (--plants, each must fail): a photo with a lump said to be left out; each
   photo's share not shown; the check kept by the card's old form.; the typed set not put back when the card is drawn again; a set the person cleared put back.
   Run in the draw job (.github/workflows/checks.yml), which has the chromium. */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..');
const R = require(path.join(ROOT, 'js/lego-recog.js')), LD = require(path.join(ROOT, 'js/lego-data.js')), K = require('./lego-walk.json');
const MM = R.K.mmPerPx, BRICK = K.brickMm.map(v => Math.round(v / MM));
/* the picture, as RGBA: cardboard with a little grain, then each item a rectangle (an L when its sixth field is set), its top-left edge lit */
function paint(w, h, items) {
  const d = new Uint8ClampedArray(w * h * 4); let s = K.seed; const rnd = () => (s = (s * K.lcg[0]) % K.lcg[1]) / K.lcg[1];
  for (let i = 0; i < w * h; i++) { const n = rnd() * K.grain; d[i * 4] = K.card[0] + n; d[i * 4 + 1] = K.card[1] + n; d[i * 4 + 2] = K.card[2] + n; d[i * 4 + 3] = K.full; }
  for (const it of items) for (let y = it[1]; y < it[1] + it[3]; y++) for (let x = it[0]; x < it[0] + it[2]; x++) {
    if (it[5] && x - it[0] > it[2] / 2 && y - it[1] < it[3] / 2) continue; const i = (y * w + x) * 4, lit = x - it[0] < K.litPx || y - it[1] < K.litPx ? K.lit : 1;
    d[i] = it[4][0] * lit; d[i + 1] = it[4][1] * lit; d[i + 2] = it[4][2] * lit; }
  return d;
}
const W = BRICK[0] * K.picture[0], H = BRICK[0] * K.picture[1], G = BRICK[0] * K.gap, L = K.lump;
const ITEMS = [0, 1, 2].map(k => [G + k * (BRICK[0] + 2 * G), G, BRICK[0], BRICK[1], K.red]).concat([[Math.round(W * L[0]), Math.round(H * L[1]), Math.round(W * L[2]), Math.round(H * L[3]), K.blue, 1]]);
/* the made-up LEGO data, served in place of data/rebrickable/ */
function data() {
  const one = paint(W / 2, H / 2, [[G, G, BRICK[0], BRICK[1], K.red]]), seg = R.segment({ w: W / 2, h: H / 2, ch: 4, data: one }, { mmPerPx: MM });
  const m = R.measure(seg, seg.regions.slice().sort((a, b) => b.pix.length - a.pix.length)[0], MM), bin = R.binOf(m.len, m.wid), set = K.set[0];
  /* the set typed, T-1: three bricks and a plate (the plate never in the photo); another, U-1: the three bricks alone, which a guess would pick */
  const T = K.set[0], U = K.other[0], f = { 'colors.json': K.colours, 'sets.json': [K.set, K.other], 'ref/index.json': [bin], 'ref/lit.json': [] }, put = (file, key, v) => { f[file] = f[file] || {}; Object.assign(f[file], { [key]: v }); };
  f['ref/' + bin + '.json'] = [R.pack('a', m)];
  put('set/' + LD.shardOf(T) + '.json', T, { p: [['a', 4, K.other[3], 0], ['b', 1, 1, 0]] }); put('set/' + LD.shardOf(U) + '.json', U, { p: [['a', 4, K.other[3], 0]] });
  [T, U].forEach(s => put('set/' + LD.shardOf(s) + '.json', '_n', { a: 'Brick a', b: 'Plate b' }));
  put('part/' + LD.shardOf('a') + '.json', 'a', { s: [[T, K.other[3]], [U, K.other[3]]], c: { 4: 1 }, w: K.grams });
  put('part/' + LD.shardOf('b') + '.json', 'b', { s: [[T, 1]], c: { 1: 1 }, w: K.grams });
  return f;
}
const VIEW_PLANTS = ['cleared'];
const PLANTS = {
  cleared: t => t.replace("if (i) LEGO_TYPED_.set(i.getAttribute('data-k'), t); }", "if (i && t) LEGO_TYPED_.set(i.getAttribute('data-k'), t); }"),
  noset: t => t.replace("if (box && !String(box.value || '').trim() && typed) box.value = typed;", ''),
  oldform: t => t.replace("const stOf = f => { const k = keyOf(f);", "const stOf = f => { const k = f;").replace('function show(f, res) { f = now(f);', 'function show(f, res) {'),
  leftout: t => t.replace("show(f, res); return res; }); }", "(res.leftPhotos || []).forEach(n => { if (!st.said.some(t => t.vars && t.vars.n === n)) st.said.push({ w: 'lego-no-box', vars: { n } }); }); show(f, res); return res; }); }"),
  nopreload: t => t.replace('.then(() => env()).then(allRefs)', '.then(() => null)'),
  onpage: t => t.replace("W_ = new Worker('js/lego-worker.js');", 'W_ = false; return Promise.resolve().then(here);'),
  noshare: t => t.replace('.concat((res.perPhoto || []).map(', '.concat(([]).map('),
};
async function one(br, base, plant) {
  const { devices } = require('playwright'), F = data(), out = [];
  const ctx = await br.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), pg = await ctx.newPage(), errs = []; let workers = 0, uploaded = false, early = false; pg.on('worker', () => { workers++; });
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route(u => u.pathname.indexOf('/data/rebrickable/') >= 0, r => { const k = new URL(r.request().url()).pathname.split('/data/rebrickable/')[1];
    if (/^ref\/[^/]+\.json$/.test(k) && !/index|lit/.test(k) && !uploaded) early = true; return F[k] ? r.fulfill({ status: K.ok, contentType: 'application/json', body: JSON.stringify(F[k]) }) : r.fulfill({ status: K.missing, body: '' }); });
  const file = plant && (VIEW_PLANTS.indexOf(plant) >= 0 ? /\/js\/view\.js/ : /\/js\/lego-check\.js/);
  if (plant) await pg.route(u => file.test(u.pathname), async r => { const res = await r.fetch(); r.fulfill({ response: res, body: PLANTS[plant](await res.text()) }); });
  await pg.goto(base + '/?nobundle#type=Task&category=Use');
  try {
    const f = pg.locator('form:has(.lego-set)').first(); await f.waitFor({ timeout: K.cardWait }); await f.scrollIntoViewIfNeeded(); await f.locator('.lego-set').fill(K.set[0]); await pg.waitForFunction(() => typeof legoShow_ === 'function', null, { timeout: K.cardWait }); await f.locator('.lego-set').click(); /* a person's tap into the card: the references asked for then */ /* the recogniser in before the photo */
    /* the card drawn again once the photo's reading has started, before it ends: its form a new one, its set box empty, as a repaint
       mid-read does (CI, 31 Dec and 1 Jan) */
    await pg.evaluate(() => { const read = window.legoPhoto_; window.legoPhoto_ = (f, file) => { const p = read(f, file);
      const at = document.querySelector('form .lego-set').closest('form'); at.outerHTML = at.outerHTML;
      /* (each reading's end counted, so a wait stops when the reading has ended, not at K.readWait: 1 Jan, caught plants each waited it out) */
      const end = () => { window.__legoDone = (window.__legoDone || 0) + 1; }; p.then(end, end); return p; }; });
    const png = await pg.evaluate(([w, h, px]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), w, h), 0, 0); return c.toDataURL('image/png').split(',')[1]; }, [W, H, Array.from(paint(W, H, ITEMS))]);
    const before = await f.locator('.task-result').innerText().catch(() => ''); /* (read as shown: the photo strip's own hidden "Photo 1 of 1" sits in the text before any result, CI 31 Dec) */
    for (let t0 = Date.now(); !early && Date.now() - t0 < K.readWait; ) await pg.waitForTimeout(K.tick); uploaded = true; /* (the references asked for as the card is drawn: js/lego-check.js, live 1 Jan, the first photo waited 6 s for them) */
    await f.locator('input[type=file]').first().setInputFiles({ name: 'pile.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    /* the card answers in steps: "0% sure" as the photo is added, the reading seconds later (CI, 31 Dec: read too soon, off the photo
       strip's own hidden "Photo 1 of 1"); so its words as shown, once they say how complete the set is (or that the photo was left out) */
    const done = n => pg.evaluate(() => window.__legoDone || 0).then(d => d >= n).catch(() => false);
    let said = before, left = '', seen = [before]; for (let t0 = Date.now(); Date.now() - t0 < K.readWait && !/complete|Complete|left out/.test(said) && !(await done(1)); ) { await pg.waitForTimeout(K.tick); said = await f.locator('.task-result').innerText().catch(() => ''); if (/left out/.test(said)) left = said; if (said !== seen[seen.length - 1]) seen.push(said); }
    await pg.waitForTimeout(K.settle); said = await f.locator('.task-result').innerText().catch(() => said);
    said = said.replace(/\s+/g, ' '); const await_box = await pg.evaluate(() => { const b = document.querySelector('form .lego-set'); return b ? b.value : null; });

    if (left || /left out/.test(said)) out.push('a photo that was read is said to be left out: "' + (left || said).replace(/\s+/g, ' ').slice(0, K.quote) + '"');
    const trail = () => ' (as it went: ' + seen.map(x => x.replace(/\s+/g, ' ').slice(0, K.quote / 4)).join(' | ') + '; set box "' + (await_box || '') + '")';
    if (!/Photo 1 of 1/.test(said)) out.push('the photo\'s own share is not shown ("Photo 1 of 1"): "' + said.slice(0, K.quote) + '"' + trail());
    if (!new RegExp(K.percent + '% complete').test(said)) out.push('the three bricks of the set typed (three bricks and a plate) are not read as ' + K.percent + '% complete: "' + said.slice(0, K.quote) + '"');
    /* the set cleared by the person, the card drawn again as the next photo is read: no set is put back, the pile is guessed (U-1) */
    if (!out.length) { await f.locator('.lego-set').fill(''); await f.locator('input[type=file]').first().setInputFiles({ name: 'pile2.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
      let s2 = ''; for (let t0 = Date.now(); Date.now() - t0 < K.readWait && !/Photo 2 of 2/.test(s2) && !(await done(2)); ) { await pg.waitForTimeout(K.tick); s2 = await f.locator('.task-result').innerText().catch(() => ''); }
      await pg.waitForTimeout(K.settle); s2 = (await f.locator('.task-result').innerText().catch(() => s2)).replace(/\s+/g, ' ');
      if (!new RegExp(K.other[0]).test(s2)) out.push('a set the person cleared was put back when the card was drawn again: "' + s2.slice(0, K.quote) + '"'); }
  } catch (e) { out.push('the LEGO card did not answer the photo (' + String(e.message).split('\n')[0] + ')'); }
  /* (the photo read off the page's own thread, js/lego-worker.js: the page stays answering through a 10-27 s read, owner photos 1 Jan) */
  if (!early) out.push('the references were not fetched as the card was drawn (the first photo waits for them)');
  if (!workers) out.push('the photo was read on the page\'s own thread (no js/lego-worker.js started)');
  if (errs.length) out.push('page errors: ' + errs.slice(0, 2).join(' | '));
  await ctx.close(); return out;
}
async function main() {
  const { chromium } = require('playwright'), SB = require('./lib/site-browser.js'), plants = process.argv.includes('--plants') ? Object.keys(PLANTS) : [];
  const base = (await SB.serve()).replace(/\/$/, ''), br = await chromium.launch(), said = [];
  /* THE CLEAN WALK ALONE, THEN THE PLANTS A CPU AT A TIME (1 Jan, CI: all seven side by side on two CPUs slowed each reading past K.readWait,
     so the clean walk failed and the step passed its 3 minutes before saying why); each result said as it lands. tools/checks/lego-walk-pace.js */
  const say = ([p, g]) => {
    if (!p) { g.forEach(x => said.push(x)); console.log('lego-walk: ' + (g.length ? 'FAIL' : 'a photo uploaded on a phone: its own share shown, the set typed read through a redraw, a cleared set left clear, never said left out')); }
    else if (g.length) console.log('lego-walk: planted "' + p + '" caught (' + g[0] + ')'); else said.push('planted "' + p + '" was not caught'); };
  say(['', await one(br, base, '')]); if (said.length) said.forEach(x => console.error('lego-walk: ' + x));
  const queue = plants.slice(), lanes = Math.max(1, require('os').cpus().length);
  await Promise.all(Array.from({ length: lanes }, async () => { while (queue.length) { const p = queue.shift(); say([p, await one(br, base, p)]); } }));
  said.forEach(x => console.error('lego-walk: ' + x)); await br.close(); SB.closeAll && SB.closeAll(); process.exit(said.length ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e && e.stack || e); process.exit(1); });
module.exports = { PLANTS, paint };
