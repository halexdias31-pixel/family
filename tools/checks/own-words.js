/* @family. — tools/checks/own-words.js A BOOK THAT CAME WITH ITS OWN WORDS IS NEVER ASKED FOR THEM (audit walk, 29 Dec: Read › Science › Level 4
   waited 3.5 s a tap on the backend for the words of web topic cards that textbooks.json already holds). js/learn.js learnHolds_: a row
   holding every detail its lib_has names is never asked for its words (learnWords_). On the guest's page: Read › Science, then a level, sends no word ask
   for a WEB card, and its card shows its words. Planted: every row asked. because: should.now */
'use strict';
const OWN = "String(x.lib_has || '').trim() && !learnHolds_(x) &&";
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Read&subject=Science', ready: () => typeof LEARN === 'object' && !!LEARN.index, timeout: 90000, js: plant ? (t => t.replace(OWN, "String(x.lib_has || '').trim() &&")) : undefined });
  try {
    await SB.settled(pg);
    await pg.evaluate(() => { window.__asked = []; const f = window.fetch; window.fetch = function (u, o) { const b = String((o && o.body) || '') + String(u); if (/WEB-/.test(b)) window.__asked.push(b.slice(0, 200)); return f.apply(this, arguments); };
      const b = [...document.querySelectorAll('#s-stuff [data-do="filter"]:not([data-any])')].find(x => /level/i.test(x.dataset.f || '')) || document.querySelector('#s-stuff [data-do="filter"]:not([data-any])'); if (b) b.click(); });
    await new Promise(r => setTimeout(r, 500)); await SB.settled(pg, { timeout: 30000 }).catch(() => {});
    return await pg.evaluate(() => ({ asked: window.__asked.length, web: [...document.querySelectorAll('#s-stuff article.card')].filter(a => /Rests on|What it is/.test(a.textContent)).length, hash: location.hash }));
  } finally { await pg.close(); SB.closeAll && SB.closeAll(); }
}
function run(read, tracked, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, [{ plant: '' }, { plant: 'off' }])[plant ? 1 : 0];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (g.asked) out.push(g.asked + ' word ask(s) for web topic cards whose words came in textbooks.json (' + g.hash + ')');
  if (!plant && !g.web) out.push('no web topic card showed its words at ' + g.hash);
  return out;
}
module.exports = { run, fail: 'a book that came with its words is asked for them', pass: 'a book that came with its words is never asked for them', breaks: [{ what: 'every row asked' }] };
if (process.argv.includes('--page')) {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e); process.exit(1); }));
} else if (require.main === module) { const f = require('fs'), path = require('path'), read = x => f.readFileSync(path.join(__dirname, '../..', x), 'utf8');
  const o = run(read); o.forEach(x => console.error('own-words: ' + x)); const caught = module.exports.breaks.every(b => run(read, null, b).length);
  console.log('own-words: ' + (o.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(o.length || !caught ? 1 : 0); }
