/* @family. — tools/lego-walk.js THE LEGO CARD WITH A REAL PHOTO, ON A PHONE (owner photos of 42218, 31 Dec: on the live card every photo was
   followed by "Photo 1 was left out: the pieces' size could not be told", though each was read). In a real headless chromium as an iPhone, a
   guest opens the LEGO card of the served build, types a made-up set and uploads one made-up photo: three red 2 x 4 bricks on cardboard and a
   blue lump no part fits. The LEGO data is made up here too (one colour pair, the set T-1 of three bricks, one reference measured from a brick
   painted alone by js/lego-recog.js itself). The card must say the photo's own share ("Photo 1 of 1"), the set complete at 100%, and never
   that the photo was left out. The screen is drawn again while the photo is read. Planted (--plants, each must fail): a photo with a lump said to be left out; each
   photo's share not shown; the check kept by the card's old form; the typed set forgotten when the card is drawn again.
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
  const f = { 'colors.json': K.colours, 'sets.json': [K.set], 'ref/index.json': [bin], 'ref/lit.json': [] };
  f['ref/' + bin + '.json'] = [R.pack('a', m)];
  f['set/' + LD.shardOf(set) + '.json'] = { [set]: { p: [['a', 4, K.set[3], 0]] }, _n: { a: 'Brick a' } };
  f['part/' + LD.shardOf('a') + '.json'] = { a: { s: [[set, K.set[3]]], c: { 4: 1 }, w: K.grams } };
  return f;
}
const PLANTS = {
  noset: t => t.replace('if (box && !String(box.value || \'\').trim() && st.set) box.value = st.set;', ''),
  oldform: t => t.replace("const stOf = f => { const k = keyOf(f);", "const stOf = f => { const k = f;").replace('function show(f, res) { f = now(f);', 'function show(f, res) {'),
  leftout: t => t.replace("show(f, res); return res; }); }", "(res.leftPhotos || []).forEach(n => { if (!st.said.some(t => t.vars && t.vars.n === n)) st.said.push({ w: 'lego-no-box', vars: { n } }); }); show(f, res); return res; }); }"),
  noshare: t => t.replace('.concat((res.perPhoto || []).map(', '.concat(([]).map('),
};
async function one(br, base, plant) {
  const { devices } = require('playwright'), F = data(), out = [];
  const ctx = await br.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route(u => u.pathname.indexOf('/data/rebrickable/') >= 0, r => { const k = new URL(r.request().url()).pathname.split('/data/rebrickable/')[1];
    return F[k] ? r.fulfill({ status: K.ok, contentType: 'application/json', body: JSON.stringify(F[k]) }) : r.fulfill({ status: K.missing, body: '' }); });
  if (plant) await pg.route(u => /\/js\/lego-check\.js/.test(u.pathname), async r => { const res = await r.fetch(); r.fulfill({ response: res, body: PLANTS[plant](await res.text()) }); });
  await pg.goto(base + '/?nobundle#type=Task&category=Use');
  try {
    const f = pg.locator('form:has(.lego-set)').first(); await f.waitFor({ timeout: K.cardWait }); await f.scrollIntoViewIfNeeded(); await f.locator('.lego-set').fill(K.set[0]); await pg.waitForFunction(() => typeof legoShow_ === 'function', null, { timeout: K.cardWait }); /* the recogniser in before the photo */
    const png = await pg.evaluate(([w, h, px]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), w, h), 0, 0); return c.toDataURL('image/png').split(',')[1]; }, [W, H, Array.from(paint(W, H, ITEMS))]);
    const before = await f.locator('.task-result').innerText().catch(() => ''); /* (read as shown: the photo strip's own hidden "Photo 1 of 1" sits in the text before any result, CI 31 Dec) */
    await f.locator('input[type=file]').first().setInputFiles({ name: 'pile.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await pg.waitForTimeout(K.tick); await pg.evaluate(() => { const at = document.querySelector('form .lego-set').closest('form'); at.outerHTML = at.outerHTML; }); /* the card drawn again while the photo is read: its form a new one, its set box empty (CI, 31 Dec and 1 Jan: a repaint mid-read) */
    /* the card answers in steps: "0% sure" as the photo is added, the reading seconds later (CI, 31 Dec: read too soon, off the photo
       strip's own hidden "Photo 1 of 1"); so its words as shown, once they say how complete the set is (or that the photo was left out) */
    let said = before, left = '', seen = [before]; for (let t0 = Date.now(); Date.now() - t0 < K.readWait && !/complete|Complete|left out/.test(said); ) { await pg.waitForTimeout(K.tick); said = await f.locator('.task-result').innerText().catch(() => ''); if (/left out/.test(said)) left = said; if (said !== seen[seen.length - 1]) seen.push(said); }
    await pg.waitForTimeout(K.settle); said = await f.locator('.task-result').innerText().catch(() => said);
    said = said.replace(/\s+/g, ' '); const await_box = await pg.evaluate(() => { const b = document.querySelector('form .lego-set'); return b ? b.value : null; });

    if (left || /left out/.test(said)) out.push('a photo that was read is said to be left out: "' + (left || said).replace(/\s+/g, ' ').slice(0, K.quote) + '"');
    const trail = () => ' (as it went: ' + seen.map(x => x.replace(/\s+/g, ' ').slice(0, K.quote / 4)).join(' | ') + '; set box "' + (await_box || '') + '")';
    if (!/Photo 1 of 1/.test(said)) out.push('the photo\'s own share is not shown ("Photo 1 of 1"): "' + said.slice(0, K.quote) + '"' + trail());
    if (!/100% complete|Complete/.test(said)) out.push('three bricks of the three-brick set are not read as complete: "' + said.slice(0, K.quote) + '"');
  } catch (e) { out.push('the LEGO card did not answer the photo (' + String(e.message).split('\n')[0] + ')'); }
  if (errs.length) out.push('page errors: ' + errs.slice(0, 2).join(' | '));
  await ctx.close(); return out;
}
async function main() {
  const { chromium } = require('playwright'), SB = require('./lib/site-browser.js'), plants = process.argv.includes('--plants') ? Object.keys(PLANTS) : [];
  const base = (await SB.serve()).replace(/\/$/, ''), br = await chromium.launch(), said = [];
  for (const p of [''].concat(plants)) { const g = await one(br, base, p);
    if (!p) { g.forEach(x => said.push(x)); console.log('lego-walk: ' + (g.length ? 'FAIL' : 'a photo uploaded on a phone: its own share shown, the set complete, never said left out')); }
    else if (g.length) console.log('lego-walk: planted "' + p + '" caught (' + g[0] + ')'); else said.push('planted "' + p + '" was not caught'); }
  said.forEach(x => console.error('lego-walk: ' + x)); await br.close(); SB.closeAll && SB.closeAll(); process.exit(said.length ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e && e.stack || e); process.exit(1); });
module.exports = { PLANTS, paint };
