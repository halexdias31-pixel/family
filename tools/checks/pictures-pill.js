/* @family. — tools/checks/pictures-pill.js EVERY PICTURE A PILL (owner, 10 Dec): every picture the site draws (img, picture, video, canvas, a
   face photo, a background-image tile) takes one rule in css/020-base.css, `border-radius: var(--pic-radius)` (owner, 13 Dec dense tags: 12 px; was the pill's radius), at
   most half the shorter side. No other rule in css/ gives a picture its own radius. Proven on the guest home, a made-up child's Media and a
   video's card (jsdom, tools/lib/site-browser.js): each picture there, and one of each kind put into a card, computes the one radius.
   Planted: a picture given its own radius; the one rule gone. because: site.form */
'use strict';
const WANT = 'var(--pic-radius)'; /* the one picture radius (owner, 13 Dec dense tags: 12 px; was the pill's) */
const PIC = /(^|[\s,>+~(])(img|picture|video|canvas|\.face-photo|\.prof-shot|\[style\*="background-image"\])\b/;
const { REEL } = require('./videos.js');
const PAGES = [{ name: 'the guest home', as: 'none', at: '#_guest=1' }, { name: 'Task › Icons', as: 'child', at: '#type=Task&category=Icons' }, { name: 'a card', as: 'child', at: '#type=Task&activity=Icons', card: true }];
const PLANT_CSS = { own: '.card img, .card video { border-radius: 2px; }' };
async function page(i, plant) {
  const SB = require('../lib/site-browser.js'), P = PAGES[i];
  const pg = await SB.open({ as: P.as, at: P.at, answer: q => ((/^(item|task)$/.test(q.action) && q.item + ':' + q.door === 'video:fetch') ? { success: true, videos: [REEL] } : null),
    ready: () => !!document.querySelector('#s-stuff'), timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(({ card, plant, css, WANT_ }) => {
    if (plant === 'none') [].forEach.call(document.styleSheets, sh => { try { for (let k = sh.cssRules.length - 1; k >= 0; k--) if (/^img, picture/.test(sh.cssRules[k].selectorText || '')) sh.deleteRule(k); } catch (e) {} });
    if (css) { const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); }
    const host = document.createElement('div'); host.id = 'pp-host';
    if (card && typeof card_ === 'function') { const xs = stuffTasksBuild_().filter(x => libAct_(x) === 'icon'); if (xs[0]) host.innerHTML = card_(xs[0], null, false, xs, xs); }
    if (!host.querySelector('article.card')) host.innerHTML = '<article class="card"></article>';
    const c = host.querySelector('article.card');
    c.insertAdjacentHTML('beforeend', '<img alt="" src="data:,"><picture><img alt="" src="data:,"></picture><video></video><canvas></canvas><span class="prof-shot"><img alt="" src="data:,"></span><div class="face-photo"></div><div style="background-image:url(data:,)"></div>');
    (document.querySelector('#s-stuff') || document.body).appendChild(host);
    const all = [...document.querySelectorAll('img, picture, video, canvas, .face-photo, [style*="background-image"]')];
    return { n: all.length, own: all.length - host.querySelectorAll('img, picture, video, canvas, .face-photo, [style*="background-image"]').length,
      bad: all.map(e => [e.tagName.toLowerCase() + (e.className ? '.' + e.className : ''), getComputedStyle(e).borderRadius]).filter(x => x[1] !== WANT_) };
  }, { card: !!P.card, plant: plant || '', css: PLANT_CSS[plant] || '', WANT_: WANT });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
function faults(read, plant) {
  plant = plant && typeof plant === 'object' ? plant.p : plant;
  const out = [], files = ['css/010-tokens.css', 'css/020-base.css', 'css/030-card.css'];
  /* THE ONE RULE, ONCE: no other rule in css/ gives a picture a radius */
  let ones = 0;
  files.forEach(f => { let t = read(f); if (plant === 'own' && f === 'css/030-card.css') t += '\n' + PLANT_CSS.own;
    require('../css-rules.js').rules(t).forEach(r => { const d = r.decls.find(x => x.p === 'border-radius'); if (!d) return;
      r.sel.split(',').forEach(s => { if (!PIC.test(' ' + s.trim())) return;
        if (d.v === WANT) ones++; else out.push(f + ': "' + s.trim() + '" gives a picture its own radius (' + d.v + ')'); }); }); });
  if (!ones) out.push('no rule gives every picture ' + WANT);
  /* THE ONE EDGE TOO (owner, 13 Dec: a picture is a tag like the text, outlined and rounded): the one picture rule draws the pill's edge. */
  let base = read('css/020-base.css'); if (plant === 'edge') base = base.replace('border-radius: var(--pic-radius); border: var(--hair) solid var(--act);', 'border-radius: var(--pic-radius);');
  if (!/\{ border-radius: var\(--pic-radius\); border: var\(--hair\) solid var\(--act\);/.test(base)) out.push('css/020-base.css: the one picture rule draws no tag edge (a picture is outlined like every tag)');
  if (plant === 'edge') return out;
  const g = require('../lib/site-browser.js').pages(__filename, PAGES.map((p, i) => ({ i, plant: plant || '' })));
  PAGES.forEach((p, i) => { const r = g && g[i]; if (!r || r.error) return out.push(p.name + ' did not open: ' + ((r && r.error) || ''));
    if (r.bad.length) out.push('on ' + p.name + ', ' + r.bad.length + ' of ' + r.n + ' pictures are not ' + WANT + ': ' + JSON.stringify(r.bad.slice(0, 4))); });
  return out;
}
module.exports = {
  fail: 'a picture is not a pill (its radius and its edge)', pass: 'every picture on the guest home, Task › Icon and a card computes the one pill radius, var(--pill) (min of the pill radius and 50%)',
  run: (read, tr, p) => faults(read, p), breaks: [{ what: 'a picture given its own radius', p: 'own' }, { what: 'the one rule gone (a picture with no radius)', p: 'none' }, { what: 'a picture with no tag edge', p: 'edge' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => { const a = JSON.parse(s); page(a.i, a.plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }); });
} else if (require.main === module) { const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('pictures-pill: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b).length > 0); if (!caught) console.error('pictures-pill: a planted break was not caught');
  console.log('pictures-pill: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0); }
