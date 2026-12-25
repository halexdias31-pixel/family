/* @family. — tools/checks/imposter.js IMPOSTER PLAYED TO ITS END (owner, 21 Dec; owner, 24 Dec: every tool works end to end when first opened,
   walked as a person on a phone would). As a guest at Task › Game, a whole round is played by real taps on the card's own buttons
   (js/games.js imposterBoard_): 3 players typed, Start; each player taps to see and to hide in turn; exactly one is told they are the imposter,
   every other sees the same secret word and everyone the category; then Reveal names the imposter by number and the word; New round starts again.
   Fewer than 3 players starts nothing. Planted: no one is ever the imposter; Hide does not pass on; Reveal does nothing; two players allowed. because: owner+should.once */
'use strict';
const PLANTS = {
  noimp: t => t.replace("say(G.at === G.imp ? { w: 'imp-you' }", "say(false ? { w: 'imp-you' }"),
  nopass: t => t.replace('IMP_.shown = false; IMP_.at++;', 'IMP_.shown = false;'),
  noreveal: t => t.replace("'imp-reveal': () => { if (IMP_) { IMP_.reveal = true; paint(); } },", "'imp-reveal': () => {},"),
  two: t => t.replace('if (n < 3) return;', 'if (n < 2) return;'),
};
async function page(plant) {
  const SB = require('../lib/site-browser.js');
  const pg = await SB.open({ as: 'none', at: '#type=Task&category=Games', js: PLANTS[plant], ready: () => !!document.querySelector('#s-stuff .imp-n'), timeout: 90000 });
  await SB.settled(pg);
  const say = () => pg.evaluate(() => [...document.querySelectorAll('#s-stuff .imp-say')].map(e => e.textContent.trim()));
  const tap = async a => { const b = pg.locator('#s-stuff [data-do="' + a + '"]').first(); if (!(await b.count())) return false; await b.click(); await pg.waitForTimeout(150); return true; };
  const wait = async ok => { for (let i = 0; i < 40; i++) { if (await ok()) return true; await pg.waitForTimeout(100); } return false; };
  const fill = v => pg.evaluate(v => { const b = document.querySelector('#s-stuff .imp-n'); b.value = v; b.dispatchEvent(new Event('input', { bubbles: true })); }, v);
  const r = { seen: [], start: false };
  await fill('2'); await tap('imp-start'); await pg.waitForTimeout(600); r.two = (await say()).length;
  await fill('3'); await tap('imp-start'); r.start = await wait(async () => (await say()).length > 0);
  for (let i = 0; i < 4 && r.start; i++) { if (!(await tap('imp-see'))) break; r.seen.push(await say()); if (!(await tap('imp-hide'))) break; }
  r.talk = await say(); r.revealTap = await tap('imp-reveal'); r.end = await say(); r.again = await tap('imp-start'); r.after = await say();
  await pg.close(); SB.closeAll && SB.closeAll(); return r;
}
const PAGE_PLANTS = ['', 'noimp', 'nopass', 'noreveal', 'two'];
function faults(read, plant) {
  const g = require('../lib/site-browser.js').pages(__filename, PAGE_PLANTS.map(p => ({ plant: p })))[PAGE_PLANTS.indexOf(plant || '')];
  if (!g || g.error) return ['the page did not open: ' + ((g && g.error) || '')];
  const out = [];
  if (g.two) out.push('a round started with 2 players (3 or more)');
  if (!g.start) return out.concat('Start with 3 players began no round');
  if (g.seen.length !== 3) out.push('the round did not pass round all 3 players (' + g.seen.length + ' saw)');
  const imps = g.seen.filter(s => s.some(t => /imposter/i.test(t))), words = g.seen.filter(s => s.some(t => /^Word:/.test(t))).map(s => s.find(t => /^Word:/.test(t)));
  if (imps.length !== 1) out.push('not exactly one player was told they are the imposter (' + imps.length + ')');
  if (words.length !== 2 || words[0] !== words[1]) out.push('the other players did not all see the same secret word: ' + JSON.stringify(words));
  if (g.seen.some(s => !s.some(t => /^Category:/.test(t)))) out.push('a player was not shown the category');
  const n = g.seen.findIndex(s => s.some(t => /imposter/i.test(t))) + 1, w = words[0] ? words[0].replace(/^Word:\s*/, '') : '?';
  if (!g.end.some(t => new RegExp('Player ' + n + '\\b').test(t)) || !g.end.some(t => t.indexOf(w) !== -1)) out.push('Reveal did not name the imposter and the word: ' + JSON.stringify(g.end));
  if (!g.again || !g.after.some(t => /Pass to Player 1/.test(t))) out.push('New round did not start again at player 1: ' + JSON.stringify(g.after));
  const L = JSON.parse(read('data/imposter.json')); if (!Array.isArray(L) || !L.length || L.some(c => !c.category || !(c.words || []).length)) out.push('data/imposter.json has a category with no words');
  return out;
}
module.exports = {
  fail: 'a round of Imposter cannot be played to its end',
  pass: 'a round of Imposter is played by taps: one imposter, the same word for the rest, Reveal names both, New round starts again',
  run: (read, tracked, plant) => faults(read, plant && plant.p),
  breaks: [{ what: 'no one is ever the imposter', p: 'noimp' }, { what: 'Hide does not pass on', p: 'nopass' }, { what: 'Reveal does nothing', p: 'noreveal' }, { what: 'two players allowed', p: 'two' }],
};
if (require.main === module && process.argv[2] === '--page') {
  let s = ''; process.stdin.on('data', c => { s += c; }).on('end', () => page(JSON.parse(s).plant).then(o => { process.stdout.write(JSON.stringify(o), () => process.exit(0)); }, e => { console.error(e && e.stack || e); process.exit(1); }));
} else if (require.main === module) {
  const fs = require('fs'), path = require('path'), read = f => fs.readFileSync(path.join(__dirname, '../..', f), 'utf8');
  const f = faults(read); f.forEach(x => console.error('imposter: ' + x));
  const caught = module.exports.breaks.every(b => faults(read, b.p).length > 0); if (!caught) console.error('imposter: a planted break was not caught');
  console.log('imposter: ' + (f.length || !caught ? 'FAIL' : module.exports.pass)); process.exit(f.length || !caught ? 1 : 0);
}
