/* @family. — tools/checks/reels.js REELS (owner, 26 Dec: "they navigate to reels, click one and swipe up and down"): a reel is a video task
   whose derived type is the tall one (settings.json videos.tall, backend/videos-drive.gs), reached through the Finder like any detail
   (Task › Videos › Reel), drawn a screen high (js/shell.js playPill_ data-tall), and a list of nothing but reels snaps one to a screen as the
   page scrolls (css/030-card.css), so the next and previous reel are the Finder's own selection; no reels page, no list, no touch listener.
   Proven on a made-up child's page (jsdom): at Task › Videos › Reel both reels and nothing else are cards, each marked tall, and the snap rule
   holds, and with a film's card beside them it does not. Planted: a hard-coded reels list, the snap leaving the Finder's
   selection (snapping with a film in view), a reel not reachable through the Finder (a tall file not typed a reel). because: should.once */
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '../..');
/* TWO TALL FILES IN A SHARED FOLDER, typed by the backend's own rule (backend/videos-drive.gs videoRowOf_, settings.json videos), as the
   owner adds them: a portrait video dropped into Drive */
const rowsOf_ = plant => { const vm = require('vm'), box = { S: x => (x == null ? '' : String(x)) }, V = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/settings/settings.json'), 'utf8')).videos;
  vm.runInNewContext((PLANTS[plant] || (t => t))(fs.readFileSync(path.join(ROOT, 'backend/videos-drive.gs'), 'utf8')) + '\nthis.row = videoRowOf_;', box);
  return [['raabcdefghij', 'Sunset walk.mp4'], ['rbabcdefghij', 'Harbour at dusk.mp4']].map(([id, name]) => box.row({ id, name, videoMediaMetadata: { width: 1080, height: 1920, durationMillis: 3e4 } }, ['shared'], V)); };
const REELS = [{ title: 'Sunset walk', id: 'video-raabcdefghij' }, { title: 'Harbour at dusk' }];
const MOVIE = { id: 'video-m1', kind: 'task', activity: 'video', title: 'Home movie', videoType: 'Movie', videoYear: '2019', videoCategory: 'shared', length: 52, see: 'signedIn', play: 'https://drive.google.com/file/d/m1abcdefghij/preview' };
const PLANTS = {
  list: t => t.replace("!!x.videoType && x.videoType === ((SHARED_SETTINGS.videos || {}).tall)", "['video-raabcdefghij'].indexOf(x.id) !== -1"),
  hidden: t => t.replace('w && h > w ? V.tall :', 'w && h > w ? V.other :'),
};
/* THE SNAP RULE'S SELECTOR, read from the css itself (the planted one snaps with any reel in view) */
const snapSel = plant => { const css = fs.readFileSync(path.join(ROOT, 'css/030-card.css'), 'utf8'), m = /^(html:has\([^{]*\))\s*\{\s*scroll-snap-type:/m.exec(css);
  return m ? (plant === 'leave' ? m[1].replace(/:not\(.*$/, '') : m[1]) : ''; };
async function page(plant) {
  const SB = require('../lib/site-browser.js'), sel = snapSel(plant), rows = rowsOf_(plant);
  const at = async h => { const pg = await SB.open({ as: 'child', at: h, js: plant === 'list' ? PLANTS.list : undefined, answer: q => ((q.action === 'task' && q.what + ':' + q.door === 'video:fetch') ? { success: true, videos: rows.concat([MOVIE]) } : null),
    ready: () => !!document.querySelector('#s-stuff') && typeof ASKS_ === 'object' && !!ASKS_.rows.video, timeout: 90000 });
    await SB.settled(pg);
    const r = await pg.evaluate(s => { const cards = [...document.querySelectorAll('#s-stuff article.card')];
      const snap = () => { try { return !!s && !!document.querySelector(s); } catch (e) { return 'bad selector: ' + e.message; } }, snaps = snap();
      /* A FILM IN VIEW BESIDE THE REELS (the Finder at a step whose cards are not all reels): the page must not snap */
      const film = document.createElement('article'); film.className = 'card'; film.textContent = 'a film'; const box = cards[0] && cards[0].parentNode; if (box) box.appendChild(film);
      const mixed = box ? snap() : null; film.remove();
      return { mixed, titles: cards.map(c => c.textContent.slice(0, 80)), tall: cards.map(c => !!c.querySelector('a.play[data-tall]')), snaps }; }, sel);
    await pg.close(); return r; };
  const reels = await at('#type=Task&category=Videos&videoType=Reel');
  SB.closeAll && SB.closeAll(); return { sel: !!sel, reels };
}
const PAGE_PLANTS = ['', 'list', 'leave', 'hidden'];
function faults(plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')], out = [];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  if (!g.sel) out.push('css/030-card.css has no snap rule for a list of reels');
  const t = g.reels.titles;
  if (t.length !== 2 || !REELS.every(r => t.some(c => c.indexOf(r.title) !== -1))) out.push('the Finder at Task › Videos › Reel does not hold the two reels alone: ' + JSON.stringify(t));
  if (!g.reels.tall.length || !g.reels.tall.every(Boolean)) out.push('a reel is not drawn tall from its own type: ' + JSON.stringify(g.reels.tall));
  if (g.reels.snaps !== true) out.push('a list of only reels does not snap one to a screen: ' + g.reels.snaps);
  if (g.reels.mixed !== false) out.push('the page snaps with a film in view (a swipe would leave the reels): ' + g.reels.mixed);
  return out;
}
module.exports = {
  fail: 'a reel is not a Finder selection of tall video cards that snaps one to a screen',
  pass: 'reels are reached through the Finder, each drawn tall from its own type, and only a list of reels snaps',
  run: (read, tracked, plant) => faults(plant && plant.p),
  breaks: [{ what: 'a hard-coded reels list', p: 'list' }, { what: 'the snap leaving the Finder selection', p: 'leave' }, { what: 'a reel not reachable through the Finder', p: 'hidden' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const f = faults(); f.forEach(x => console.error('reels: ' + x));
  const missed = module.exports.breaks.filter(b => !faults(b.p).length); missed.forEach(b => console.error('reels: planted break not caught: ' + b.what));
  console.log('reels: ' + (f.length || missed.length ? 'FAIL' : module.exports.pass)); process.exit(f.length || missed.length ? 1 : 0);
}
