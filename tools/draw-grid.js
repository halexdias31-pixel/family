/* @family. — tools/draw-grid.js A GRID QUESTION IS ANSWERED BY DRAWING ON ITS GRID, ON A PHONE (owner, 24 Dec, owner.json "One shape for every
   question": the grid is the answering space; you draw with a finger and it snaps to the grid when you lift it; the drawing is an attempt like
   a typed answer, marked by code). In a real headless chromium as an iPhone (390 px, touch), a guest opens one @family question of each grid
   kind (a reflection, a translation, a point plotted; found in the built library by its template, nothing listed by hand) and draws on its
   card with a finger (real touch events, a hand's wobble):
   1. the drawing surface is inside its card, over the question's own grid, and says it snaps (derived from the answer, js/mark-draw.js padSnapGrid_);
   2. while the finger draws, nothing else on the screen moves and the page does not scroll (motion rules: it opens inside its card, nothing else moves);
   3. lifted, every stroke's corners sit on grid points (a tap is a cross);
   4. once the finger rests the drawing is sent as an attempt (LEARN.tried, the one answer save) and marked by code: the right drawing full
      marks, the card's marks tag saying so; the near miss less.
   Planted (--plants, each must fail): the stroke never snapped; something below the card moves while drawing; the page scrolls under the
   finger; the marker gives full marks to anything; a curve's surface snaps. A curve question (compass arcs) is drawn too: its surface does
   not snap, its lifted ink keeps its curve, it is marked by code. Run in the sweep job (.github/workflows/checks.yml), which has the chromium. because: owner */
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
const KINDS = require('./checks/draw-snap.js').MUST; /* reflections, translations, plotting: the templates the snap check holds */
/* A CURVE IS DRAWN AS IT IS (owner, 24 Dec: curves and sketches drawn with a finger, marked by what can be checked exactly): one question whose
   answer is curves (compass arcs; the snap check's NEVER list) -- its surface does not snap, the lifted ink keeps its curve, it is marked by code */
const CURVES = require('./checks/draw-snap.js').NEVER.slice(0, 1);
const PLANTS = {
  raw: { js: [/\/js\/mark-draw\.js/, t => t.replace('if (!S || !s || !s.length) return s ? [s] : [];', 'return [s];')] },
  move: { css: '\nbody:has(.ans-pad polyline) #s-stuff > :first-child { transform: translateY(12px); }' },
  scroll: { css: '\n.ans-pad { touch-action: auto !important; }', js: [/\/js\/learn\.js/, t => t.replace("document.addEventListener('pointerdown', e => { const pad = e.target.closest && e.target.closest('.ans-pad[data-k]'); if (!pad) return;\n  e.preventDefault();", "document.addEventListener('pointerdown', e => { const pad = e.target.closest && e.target.closest('.ans-pad[data-k]'); if (!pad) return;\n  void 0;").replace("document.addEventListener('pointermove', e => { if (learnPen_) { e.preventDefault(); learnPenAt_(e); } }, { passive: false });", "document.addEventListener('pointermove', e => { if (learnPen_) { learnPenAt_(e); } }, { passive: false });")] },
  /* the grid a drawing snaps to is the server's (js/shared-mark-one.js markAsks_ `snap`): every surface given one, curves too */
  snapall: { js: [/\/js\/learn\.js/, t => t.replace('const learnSnapOf_ = x => {', 'const learnSnapOf_ = x => { if (learnForm_(x).drawn) return { x0: 0, y0: 0, sx: 100, sy: 100, nx: 10, ny: 10 };')] },
  full: { js: [/\/js\/mark-draw\.js/, t => t.replace('const r = DRAW_MARK.mark(strokes, one, drawFig_(svg), marks); return r &&', 'const r0 = DRAW_MARK.mark(strokes, one, drawFig_(svg), marks), r = r0 && Object.assign({}, r0, { got: r0.of }); return r &&')] }
};
/* ONE QUESTION OF EACH KIND, from the built library: its address (key stage, level, topic, number) and its numbers, so the drawing is made
   from its own geometry (tools/lib/qgen.js make: the right drawing `eg`, the near miss). */
function questions() {
  const KEY_STAGES = require('./lib/library-schema.js').KEY_STAGES, G = require('./lib/qgen.js'), T = G.table().templates, out = [], dir = path.join(ROOT, 'data/q/maths');
  for (const ks of fs.readdirSync(dir)) { const f = path.join(dir, ks, 'family.json'); if (!fs.existsSync(f)) continue;
    for (const r of JSON.parse(fs.readFileSync(f, 'utf8')).rows || []) {
      const m = /^Q-GEN-(.+)-[0-9a-f]{8}-((?:m?\d+-?)+)$/.exec(r.row_id || ''), id = m && m[1];
      if (!id || (KINDS.indexOf(id) === -1 && CURVES.indexOf(id) === -1) || out.some(o => o.id === id)) continue;
      const t = T.find(x => x.id === id); if (!t) continue;
      const q = G.make(Object.assign({ _node: 'x' }, t), m[2].split('-').map(n => (n[0] === 'm' ? -n.slice(1) : +n)));
      const at = '#type=Task&category=Answer&subject=Maths&madeBy=%40family' + (KEY_STAGES.indexOf(ks.toUpperCase()) !== -1 ? '&keyStage=' + encodeURIComponent(ks.toUpperCase()) : '') + '&webLevel=' + encodeURIComponent(r.web_level) + '&topic=' + encodeURIComponent(r.topic) + (r.sub_topic ? '&subTopic=' + encodeURIComponent(r.sub_topic) : '') + '&question=' + encodeURIComponent(r.question) + (CURVES.indexOf(id) !== -1 && (r.topics || [])[0] ? '&set=' + encodeURIComponent(r.topics[0]) : '');
      out.push({ id, at, eg: q.draw.eg, miss: q.miss, h: t.draw.grid[1], curve: CURVES.indexOf(id) !== -1 });
    } }
  return out;
}
async function draw(ctx, pg, Q, polys, plant) {
  const out = [], where = Q.id + (polys === Q.miss ? ' (near miss)' : '');
  const look = await pg.evaluate(() => { const p = document.querySelector('.ans-pad[data-k]'); if (!p) return null; const c = p.closest('.card'), r = p.getBoundingClientRect(), cr = c ? c.getBoundingClientRect() : null;
    /* the grid the card draws on, read as the snap reads it (js/mark-draw.js padGrid_): for a curve, which does not snap, where to draw */
    const x = stuffTasksBuild_().find(r => learnWire_(r) === p.dataset.k), g = x && padGrid_(learnFigOf_(x)), X = g && g.xs.map(v => (v - g.vb[0]) / g.vb[2] * 1000), Y = g && g.ys.map(v => (v - g.vb[1]) / g.vb[3] * 1000);
    const S0 = g && { x0: X[0], y0: Y[0], sx: (X[X.length - 1] - X[0]) / (X.length - 1), sy: (Y[Y.length - 1] - Y[0]) / (Y.length - 1), nx: X.length - 1, ny: Y.length - 1 };
    const S = LEARN.snaps[p.dataset.k] || null, others = [...document.querySelectorAll('#s-stuff *')].filter(e => !c || !c.contains(e)).slice(0, 400);
    window.__rects = () => others.map(e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(Math.round).join(','); });
    window.__was = window.__rects();
    return { k: p.dataset.k, snap: !!p.dataset.snap, S, S0, r: [r.left, r.top, r.width, r.height], inCard: !!cr && r.left >= cr.left - 1 && r.right <= cr.right + 1 && r.top >= cr.top - 1 && r.bottom <= cr.bottom + 1,
      overFig: !!p.parentElement.querySelector('svg:not(.ans-pad) line'), sy: scrollY, w: innerWidth }; });
  if (!look) return [where + ': no drawing surface on the card'];
  if (look.w !== 390) out.push(where + ': the page is ' + look.w + ' px wide, not 390');
  if (!look.inCard) out.push(where + ': the drawing surface is not inside its card');
  if (!look.overFig) out.push(where + ': the drawing surface is not over the question\'s own grid');
  if (Q.curve ? look.snap : !look.snap || !look.S) return out.concat(where + (Q.curve ? ': a curve\'s surface snaps (its arcs would be made straight)' : ': the grid is not the answering space (the surface does not snap)'));
  const S = look.S || look.S0; if (!S) return out.concat(where + ': no grid read from the figure');
  const px = p => [look.r[0] + (S.x0 + p[0] * S.sx) / 1000 * look.r[2], look.r[1] + (S.y0 + (S.ny - p[1]) * S.sy) / 1000 * look.r[3]];
  let seed = 7; const wob = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed / 0x7fffffff - 0.5) * 0.24; };
  const cdp = await ctx.newCDPSession(pg), touch = (type, p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [{ x: p[0], y: p[1], id: 1, radiusX: 6, radiusY: 6, force: 1 }] : [] });
  const tapped = new Set(); /* a cross is one tap on its point: a second tap there would be a double tap, which takes back the last line (owner, 26 Dec; js/mark-draw.js padTapUndo_) */
  for (const pl of polys) {
    const cross = pl.length === 2 && Math.hypot(pl[0][0] - pl[1][0], pl[0][1] - pl[1][1]) < 1, at = cross && pl[0].map((v, i) => Math.round((v + pl[1][i]) / 2)).join(',');
    if (cross && tapped.has(at)) continue; if (cross) tapped.add(at);
    const pts = cross ? [[(pl[0][0] + pl[1][0]) / 2 + wob(), (pl[0][1] + pl[1][1]) / 2 + wob()]] : [].concat(...pl.slice(0, -1).map((a, i) => { const b = pl[i + 1], n = Math.max(6, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 6));
      return Array.from({ length: n }, (_, k) => [a[0] + (b[0] - a[0]) * k / n + wob(), a[1] + (b[1] - a[1]) * k / n + wob()]); }), [pl[pl.length - 1]]);
    await touch('touchStart', px(pts[0])); for (const p of pts.slice(1)) await touch('touchMove', px(p));
    const mid = await pg.evaluate(() => { const now = window.__rects(); return { moved: now.filter((r, i) => r !== window.__was[i]).length, sy: scrollY }; });
    if (mid.moved) out.push(where + ': while drawing, ' + mid.moved + ' things outside the card moved');
    if (Math.abs(mid.sy - look.sy) > 1) out.push(where + ': the page scrolled under the finger');
    await touch('touchEnd');
    await pg.waitForTimeout(60);
  }
  const lifted = await pg.evaluate(k => (LEARN.strokes[k] || []).map(s => s.slice()), look.k);
  if (!lifted.length) out.push(where + ': the finger left no stroke');
  const off = lifted.filter(s => s.length > 2 || polys.every(pl => pl.length > 2)).some(s => s.some(p => { const u = (p[0] - S.x0) / S.sx, v = (p[1] - S.y0) / S.sy; return Math.abs(u - Math.round(u)) > 0.03 || Math.abs(v - Math.round(v)) > 0.03; }));
  if (off && !Q.curve) out.push(where + ': a lifted stroke has a corner off the grid\'s points (it did not snap)');
  if (Q.curve && !lifted.some(s => s.length > 6)) out.push(where + ': a curve, lifted, lost its curve (' + lifted.map(s => s.length).join(',') + ' points a stroke)');
  if (polys.every(pl => pl.length === 2) && lifted.length !== 2 * new Set(polys.map(pl => pl[0].map((v, i) => Math.round((v + pl[1][i]) / 2)).join(','))).size) out.push(where + ': a tap did not become a cross on its grid point');
  const lines = await pg.evaluate(k => document.querySelectorAll('.ans-pad[data-k="' + CSS.escape(k) + '"] polyline').length, look.k);
  if (lines !== lifted.length) out.push(where + ': the surface shows ' + lines + ' strokes but ' + lifted.length + ' are kept');
  /* sent by itself once the finger rests (js/learn.js inkRestMs), as an attempt, and marked by code */
  try { await pg.waitForFunction(k => !!LEARN.tried[k] && !!LEARN.tried[k].ink && LEARN.tried[k].ink.split(';').filter(Boolean).length === (LEARN.strokes[k] || []).length, look.k, { timeout: 8000 }); } /* every stroke in it, the last too */ catch (e) { return out.concat(where + ': the drawing was never sent as an attempt'); }
  /* the mark comes back from the server (owner, 24 Dec: marked in one place; js/learn.js learnMark_): read once it has */
  await pg.waitForFunction(k => { const x = stuffTasksBuild_().find(r => learnWire_(r) === k), tr = LEARN.tried[k]; return !!x && !!tr && !learnWait_(x, tr); }, look.k, { timeout: 8000 }).catch(() => {});
  const got = await pg.evaluate(k => { const x = stuffTasksBuild_().find(r => learnWire_(r) === k), tr = LEARN.tried[k], s = x && learnScore_(x, tr); return { full: !!(s && s.full), g: s && s.G, ink: tr.ink }; }, look.k);
  if (polys === Q.miss ? got.full : !got.full) out.push(where + ': marked ' + JSON.stringify(got.g) + (polys === Q.miss ? ', full marks for a near miss' : ', not full marks for the right drawing'));
  /* the card's marks tag says the score (shell.js cardScore_), drawn again in place */
  try { await pg.waitForFunction(k => { const x = stuffTasksBuild_().find(r => learnWire_(r) === k), s = x && learnScore_(x, LEARN.tried[k]), c = document.querySelector('.ans-pad[data-k="' + CSS.escape(k) + '"]');
    const card = c && c.closest('.card'); return !!(s && s.G && card && card.textContent.replace(/\s+/g, '').indexOf(sayRaw_({ w: 'got-of', vars: s.G }).replace(/\s+/g, '')) !== -1); }, look.k, { timeout: 5000 }); }
  catch (e) { out.push(where + ': the card\'s marks tag does not say the score' + (process.env.DG_DEBUG ? ' ' + await pg.evaluate(k => { const x = stuffTasksBuild_().find(r => learnWire_(r) === k), s = x && learnScore_(x, LEARN.tried[k]); const c = document.querySelector('.ans-pad[data-k="' + CSS.escape(k) + '"]'); return JSON.stringify(s) + ' | ' + sayRaw_({ w: 'got-of', vars: s.G }) + ' | ' + (c && c.closest('.card') ? c.closest('.card').textContent.slice(0, 300) : 'no card'); }, look.k) : '')); }
  await cdp.detach();
  return out;
}
async function one(br, base, Qs, plant) {
  const { devices } = require('playwright'), SB = require('./lib/site-browser.js'), P = PLANTS[plant] || {}, out = [];
  SB.serverJs(P.js ? t => P.js[1](t) : null); /* a marker's break is the server's too: it marks (owner, 24 Dec) */
  for (const Q of Qs) for (const polys of [Q.eg, Q.miss]) {
    const ctx = await br.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' }), pg = await ctx.newPage(), errs = [];
    pg.on('pageerror', e => errs.push(e.message));
    await pg.addInitScript(() => { try { localStorage.clear(); } catch (e) { /* storage blocked */ } });
    const body = SB.shaped(SB.PAYLOAD(), null);
    await pg.route('**://script.google.com/**', async r => { let q = {}; try { q = JSON.parse(r.request().postData() || '{}'); } catch (e) { /* a GET */ }
      const a = SB.fixtureAnswer ? SB.fixtureAnswer(q, null) : null; r.fulfill({ status: 200, contentType: 'application/json', body: a ? JSON.stringify(a) : body }); });
    if (P.js) await pg.route(P.js[0], async r => { const res = await r.fetch(); r.fulfill({ response: res, body: P.js[1](await res.text()) }); });
    if (P.css) await pg.route(u => u.pathname.endsWith('/style.css'), async r => { const res = await r.fetch(); r.fulfill({ response: res, body: (await res.text()) + P.css }); });
    await pg.goto(base + '/?nobundle' + Q.at);
    try { await pg.waitForFunction(() => !!document.querySelector('.ans-pad[data-k]') && !document.getElementById('s-stuff').hasAttribute('aria-busy'), null, { timeout: 60000 }); await pg.waitForTimeout(500);
      await pg.evaluate(() => { const s = document.createElement('div'); s.style.height = '2000px'; document.body.appendChild(s); }); /* room below, so a page that scrolled under the finger could */
      out.push(...await draw(ctx, pg, Q, polys, plant)); } catch (e) { out.push(Q.id + ': the card never came (' + String(e.message).split('\n')[0] + ')'); }
    if (errs.length) out.push(Q.id + ': page errors: ' + errs.slice(0, 2).join(' | '));
    await ctx.close();
    if (plant && out.length) return out; /* a plant needs only its first fault */
  }
  return out;
}
async function main() {
  const { chromium } = require('playwright'), SB = require('./lib/site-browser.js');
  const Qs = questions(), base = (await SB.serve()).replace(/\/$/, ''), br = await chromium.launch();
  let bad = 0;
  const miss = KINDS.concat(CURVES).filter(k => !Qs.some(q => q.id === k));
  const f = (miss.length ? ['no built question of ' + miss.join(', ')] : []).concat(await one(br, base, Qs, ''));
  f.forEach(x => console.error('draw-grid: ' + x)); if (f.length) bad++;
  console.log('draw-grid: ' + (f.length ? 'FAIL' : 'grid questions answered by drawing on their grid at 390 px by touch: snapped on lift, nothing else moves, sent as an attempt, marked by code'));
  if (process.argv.includes('--plants')) for (const p of Object.keys(PLANTS)) {
    const g = await one(br, base, Qs.filter(q => q.id === (p === 'snapall' ? CURVES[0] : 'draw-reflect')), p);
    if (!g.length) { bad++; console.error('draw-grid: planted "' + p + '" was not caught'); } else console.log('draw-grid: planted "' + p + '" caught (' + g[0] + ')');
  }
  await br.close(); SB.closeAll && SB.closeAll();
  process.exit(bad ? 1 : 0);
}
if (require.main === module) main().catch(e => { console.error(e && e.stack || e); process.exit(1); });
module.exports = { PLANTS, questions };
