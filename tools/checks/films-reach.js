/* @family. — tools/checks/films-reach.js A FILM IS FOUND BY ITS OWN STEPS (live, 11 Dec: the owner's Drive films reached the page, ASKS_.rows.video,
   but no step led to them: Task offered exam first, and films carry no exam). With made-up films in the payload, on the owner's page (jsdom,
   tools/lib/site-browser.js), from Task every step is tapped by a value a film itself carries, never "Does not matter", until film cards show;
   it takes a few taps, and the card opens with its Drive player. Nothing is named: each step is whatever the page derives (js/view.js nextStepsNow_).
   Planted: a task's the generality rule dropped, as a kind is. because: should.now+persons */
'use strict';
const FILMS = ['Notflix kids', 'Notflix adults', 'Documentaries'].map((c, i) => ({ id: 'video-f' + i, kind: 'task', activity: 'video',
  title: 'Made Film ' + i, videoType: 'Movie', videoYear: String(2001 + i), videoCategory: c, length: 95, see: 'owner', play: 'https://drive.google.com/file/d/f' + i + 'abcdefghij/preview' }));
const KINDS = '|| gen(a[0], b[0]) ||';
const PLANTS = { flat: t => t.replace(KINDS, '||') };
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'admin', at: '#type=Task', js: PLANTS[plant], answer: q => ((q.action === 'task' && q.what + ':' + q.door === 'video:fetch') ? { success: true, videos: FILMS } : null),
    ready: () => !!document.querySelector('#s-stuff') && typeof ASKS_ === 'object' && !!ASKS_.rows.video, timeout: 90000 });
  await SB.settled(pg);
  const taps = [];
  for (let i = 0; i < 6; i++) {
    const t = await pg.evaluate(() => {
      if (document.querySelector('#s-stuff article.card a.play')) return { done: true };
      const film = stuffTasksBuild_().find(x => x.id === 'video-f0'), bs = [...document.querySelectorAll('#s-stuff button[data-do="filter"]:not([data-any])')];
      const b = film && bs.find(e => detailOwn_(detailDef_(e.dataset.f), film).some(v => spellKey_(v) === spellKey_(e.dataset.v)));
      const said = bs.map(e => e.dataset.f + '=' + e.dataset.v).slice(0, 12).join(', ');
      const any = !b && film && [...document.querySelectorAll('#s-stuff button[data-do="filter"][data-any]')].find(e => (detailDef_(e.dataset.f) || {}).some && !detailOwn_(detailDef_(e.dataset.f), film).length); /* a detail only some hold (`some`) the film carries nothing of (whose it is: Made by me): Any, as a person would */
      if (any) { any.click(); return { tap: any.dataset.f + '=Any' }; }
      if (!b) return { stuck: said || '(no step)' };
      b.click(); return { tap: b.dataset.f + '=' + b.dataset.v };
    });
    if (t.done || t.stuck) { taps.push(t); break; }
    taps.push(t); await SB.settled(pg);
  }
  const cards = await pg.evaluate(() => [...document.querySelectorAll('#s-stuff article.card')].map(c => ({ text: c.textContent.slice(0, 80), play: (c.querySelector('a.play') || {}).href || '' })));
  await pg.close(); SB.closeAll && SB.closeAll(); return { taps, cards };
}
const PAGE_PLANTS = ['', 'flat'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [], path = g.taps.filter(t => t.tap).map(t => t.tap).join(' › ');
  const last = g.taps[g.taps.length - 1] || {};
  if (last.stuck) out.push('from Task no step a film carries is offered after ' + (path || 'no tap') + ' (offered: ' + last.stuck + ')');
  else if (!last.done) out.push('six steps a film carries (' + path + ') never reach a film card');
  else if (g.taps.length > 4) out.push('a film takes ' + (g.taps.length - 1) + ' taps from Task (' + path + ')');
  if (last.done && !g.cards.some(c => /Made Film/.test(c.text) && /^https:\/\/drive\.google\.com\/file\/d\/f\dabcdefghij\/view$/.test(c.play))) out.push('a film card does not open with its player: ' + JSON.stringify(g.cards.slice(0, 2)));
  return out;
}
module.exports = {
  FILMS,
  fail: 'the owner\'s films are reached by no step from Task',
  pass: 'from Task, steps a film carries reach the film cards, each with its player',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the generality rule dropped', p: 'flat' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('films-reach: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('films-reach: a planted break was not caught');
  console.log('films-reach: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
