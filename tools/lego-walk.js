/* @family. — tools/lego-walk.js THE LEGO CARD WITH A REAL PHOTO, ON A PHONE (owner photos of 42218, 31 Dec: on the live card every photo was
   followed by "Photo 1 was left out: the pieces' size could not be told", though each was read). In a real headless chromium as an iPhone, a
   guest opens the LEGO card of the served build, types a made-up set and uploads one made-up photo: three red 2 x 4 bricks on cardboard and a
   blue lump no part fits. The LEGO data is made up here too (one colour pair, the set T-1 of three bricks, one reference measured from a brick
   painted alone by js/lego-recog.js itself). The card must say the photo's own share ("Photo 1 of 1"), the set complete at 100%, and never
   that the photo was left out. Planted (--plants, each must fail): a photo with a lump said to be left out; each photo's share not shown.
   Run in the draw job (.github/workflows/checks.yml), which has the chromium. */
'use strict';
const path = require('path'), ROOT = path.join(__dirname, '..');
const R = require(path.join(ROOT, 'js/lego-recog.js')), LD = require(path.join(ROOT, 'js/lego-data.js'));
const FULL = 255, MM = R.K.mmPerPx, PX = 1 / MM, BRICK = [16, 32].map(v => Math.round(v * PX)); /* a 2 x 4 brick: 16 x 32 mm */
const RED = [200, 25, 20], BLUE = [20, 60, 190], CARD = [188, 158, 118];
/* the picture, as RGBA: cardboard with a little grain, then each item a rectangle (an L when its sixth field is set), its top-left edge lit */
function paint(w, h, items) {
  const d = new Uint8ClampedArray(w * h * 4); let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < w * h; i++) { const n = rnd() * 8; d[i * 4] = CARD[0] + n; d[i * 4 + 1] = CARD[1] + n; d[i * 4 + 2] = CARD[2] + n; d[i * 4 + 3] = FULL; }
  for (const it of items) for (let y = it[1]; y < it[1] + it[3]; y++) for (let x = it[0]; x < it[0] + it[2]; x++) {
    if (it[5] && x - it[0] > it[2] / 2 && y - it[1] < it[3] / 2) continue; const i = (y * w + x) * 4, lit = x - it[0] < 4 || y - it[1] < 4 ? 1.15 : 1;
    d[i] = it[4][0] * lit; d[i + 1] = it[4][1] * lit; d[i + 2] = it[4][2] * lit; }
  return d;
}
const W = BRICK[0] * 10, H = BRICK[0] * 7.5, G = BRICK[0] * 0.75;
const ITEMS = [0, 1, 2].map(k => [G + k * (BRICK[0] + 2 * G), G, BRICK[0], BRICK[1], RED]).concat([[Math.round(W * 0.4), Math.round(H * 0.55), Math.round(W * 0.45), Math.round(H * 0.35), BLUE, 1]]);
/* the made-up LEGO data, served in place of data/rebrickable/ */
function data() {
  const one = paint(W / 2, H / 2, [[G, G, BRICK[0], BRICK[1], RED]]), seg = R.segment({ w: W / 2, h: H / 2, ch: 4, data: one }, { mmPerPx: MM });
  const m = R.measure(seg, seg.regions.slice().sort((a, b) => b.pix.length - a.pix.length)[0], MM), bin = R.binOf(m.len, m.wid);
  const f = { 'colors.json': { 4: ['Red', 'C91A09', 0, 100], 1: ['Blue', '0055BF', 0, 100] }, 'sets.json': [['T-1', 'Three bricks', 2024, 3]],
    'ref/index.json': [bin], 'ref/lit.json': [] };
  f['ref/' + bin + '.json'] = [R.pack('a', m)];
  f['set/' + LD.shardOf('T-1') + '.json'] = { 'T-1': { p: [['a', 4, 3, 0]] }, _n: { a: 'Brick a' } };
  f['part/' + LD.shardOf('a') + '.json'] = { a: { s: [['T-1', 3]], c: { 4: 1 }, w: 2.3 } };
  return f;
}
const PLANTS = {
  leftout: t => t.replace("show(f, res); return res; }); }", "(res.leftPhotos || []).forEach(n => { if (!st.said.some(t => t.vars && t.vars.n === n)) st.said.push({ w: 'lego-no-box', vars: { n } }); }); show(f, res); return res; }); }"),
  noshare: t => t.replace('.concat((res.perPhoto || []).map(', '.concat(([]).map('),
};
async function one(br, base, plant) {
  const { devices } = require('playwright'), F = data(), out = [];
  const ctx = await br.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.route(u => u.pathname.indexOf('/data/rebrickable/') >= 0, r => { const k = new URL(r.request().url()).pathname.split('/data/rebrickable/')[1];
    return F[k] ? r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(F[k]) }) : r.fulfill({ status: 404, body: '' }); });
  if (plant) await pg.route(u => /\/js\/lego-check\.js/.test(u.pathname), async r => { const res = await r.fetch(); r.fulfill({ response: res, body: PLANTS[plant](await res.text()) }); });
  await pg.goto(base + '/?nobundle#type=Task&category=Use');
  try {
    const f = pg.locator('form:has(.lego-set)').first(); await f.waitFor({ timeout: 60000 }); await f.scrollIntoViewIfNeeded(); await f.locator('.lego-set').fill('T-1');
    const png = await pg.evaluate(([w, h, px]) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px), w, h), 0, 0); return c.toDataURL('image/png').split(',')[1]; }, [W, H, Array.from(paint(W, H, ITEMS))]);
    const before = await f.locator('.task-result').innerText().catch(() => '');
    await f.locator('input[type=file]').first().setInputFiles({ name: 'pile.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await pg.waitForFunction(b => { const t = document.querySelector('form .lego-set') && document.querySelector('form .lego-set').closest('form').querySelector('.task-result'); return t && t.textContent !== b && /complete|Complete|left out/.test(t.textContent); }, before, { timeout: 90000 });
    await pg.waitForTimeout(1000); const said = (await f.locator('.task-result').innerText()).replace(/\s+/g, ' ');
    if (/left out/.test(said)) out.push('a photo that was read is said to be left out: "' + said.slice(0, 200) + '"');
    if (!/Photo 1 of 1/.test(said)) out.push('the photo\'s own share is not shown ("Photo 1 of 1"): "' + said.slice(0, 200) + '"');
    if (!/100% complete|Complete/.test(said)) out.push('three bricks of the three-brick set are not read as complete: "' + said.slice(0, 200) + '"');
  } catch (e) { out.push('the LEGO card did not answer the photo (' + String(e.message).split('\n')[0] + ')'); }
  if (errs.length) out.push('page errors: ' + errs.slice(0, 2).join(' | '));
  await ctx.close(); return out;
}
async function main() {
  const { chromium } = require('playwright'), SB = require('./lib/site-browser.js');
  const base = (await SB.serve()).replace(/\/$/, ''), br = await chromium.launch(); let bad = 0;
  const f = await one(br, base, ''); f.forEach(x => console.error('lego-walk: ' + x)); if (f.length) bad++;
  console.log('lego-walk: ' + (f.length ? 'FAIL' : 'a photo uploaded on a phone: its own share shown, the set complete, never said left out'));
  if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) { const g = await one(br, base, p);
    if (!g.length) { bad++; console.error('lego-walk: planted "' + p + '" was not caught'); } else console.log('lego-walk: planted "' + p + '" caught (' + g[0] + ')'); }
  await br.close(); SB.closeAll && SB.closeAll(); process.exit(bad ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e && e.stack || e); process.exit(1); });
module.exports = { PLANTS, paint };
