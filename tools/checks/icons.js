/* @family. — tools/checks/icons.js ICONS ARE JUST THINGS (owner, 8 Dec; kinds.json `media`, data/icons.json). On a guest's page (jsdom,
   tools/lib/site-browser.js): every icon is an item in the Finder under Religious Studies; one draws through the one card_ with its master
   image and its identifying marks, with the one task pill, done like any task (owner, 9 Dec: an icon is a task that holds images); Religious Studies › Feast keeps the feast icons alone (shell.js kept_, the
   Finder's one narrowing), as many as data/icons.json holds. Planted: the picture dropped from card_, the Finder's chosen value not narrowing. because: persons+should.once */
'use strict';
const PLANTS = {
  nopic: t => t.replace("const cardPics_ = x => Object.keys(x).filter(p => p !== 'html' && cardMarkup_(x[p])", "const cardPics_ = x => Object.keys(x).filter(p => p !== 'html' && !/^icon-/.test(x.id) && cardMarkup_(x[p])"),
  nonarrow: t => t.replace(".forEach(f => { if (f.detail !== but && f.value !== ANY_)", ".forEach(f => { if (f.detail !== but && f.detail !== 'topic' && f.value !== ANY_)"),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#subject=Religious%20Studies&topic=Feast', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff') && typeof card_ === 'function', timeout: 90000 });
  await SB.settled(pg);
  const r = await pg.evaluate(() => {
    const xs = stuffTasksBuild_().filter(x => libAct_(x) === 'icon' && /^icon-/.test(x.id)), x = xs.find(y => y.id === 'icon-christ_pantokrator');
    const html = x ? card_(x, null, false, xs, [x]) /* the icon alone: on a list the pill shows only when due today (owner, 13 Dec card spec) */ : '';
    const kept = kept_(stuffTasksBuild_()).map(y => y.kind + ':' + y.id);
    return { n: xs.length, rs: xs.filter(y => y.subject === 'Religious Studies').length, html, kept };
  });
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'nopic', 'nonarrow'];
function faults(read, plant) {
  const rows = JSON.parse(read('data/icons.json')), feasts = rows.filter(r => r.subject === 'Feast');
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (g.n !== rows.length || g.rs !== rows.length) out.push('the Finder holds ' + g.n + ' icons (' + g.rs + ' under Religious Studies), not ' + rows.length);
  if (!require('../lib/patterns.js').CARD_START.test(g.html) || g.html.indexOf('src="data/icons/master/christ_pantokrator.jpg"') === -1) out.push('Christ Pantokrator does not draw its master image through the one card_: ' + g.html.slice(0, 300));
  if (g.html.indexOf('right hand blessing') === -1) out.push('Christ Pantokrator\'s card does not show its identifying marks');
  if (!/data-task=/.test(g.html)) out.push('an icon has no task pill: it is a task that holds images, done like any');
  const want = feasts.map(f => 'task:icon-' + f.id).sort().join();
  if (g.kept.slice().sort().join() !== want) out.push('Religious Studies › Feast keeps ' + g.kept.length + ' items (' + g.kept.slice(0, 3).join(', ') + ' ...), not the ' + feasts.length + ' feast icons alone');
  return out;
}
module.exports = {
  fail: 'the icons are not ordinary items under Religious Studies drawn by the one card',
  pass: 'every icon is an item under Religious Studies, drawn by card_ with its image and marks and no Submit, and Religious Studies › Feast shows the feast icons alone',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'the picture dropped from the card', p: 'nopic' }, { what: 'the Feast choice not narrowing', p: 'nonarrow' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('icons: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('icons: a planted break was not caught');
  console.log('icons: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
